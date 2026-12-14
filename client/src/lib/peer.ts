export type PeerSignal =
  | { kind: "offer"; sdp: RTCSessionDescriptionInit }
  | { kind: "answer"; sdp: RTCSessionDescriptionInit }
  | { kind: "candidate"; candidate: RTCIceCandidateInit };

const RTC_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"] },
  ],
  bundlePolicy: "max-bundle",
};

export type VideoQuality = "high" | "medium" | "low";

export function chooseVideoQuality(input: {
  availableOutgoingBitrate?: number;
  roundTripTime?: number;
  packetLoss?: number;
}): VideoQuality {
  const bitrate = input.availableOutgoingBitrate;
  const rtt = input.roundTripTime ?? 0;
  const loss = input.packetLoss ?? 0;
  if ((bitrate !== undefined && bitrate < 300_000) || rtt > 0.8 || loss > 0.12) return "low";
  if ((bitrate !== undefined && bitrate < 900_000) || rtt > 0.35 || loss > 0.04) return "medium";
  return "high";
}

const VIDEO_ENCODING: Record<VideoQuality, { maxBitrate: number; maxFramerate: number; scaleResolutionDownBy: number }> = {
  high: { maxBitrate: 1_800_000, maxFramerate: 30, scaleResolutionDownBy: 1 },
  medium: { maxBitrate: 800_000, maxFramerate: 24, scaleResolutionDownBy: 1.5 },
  low: { maxBitrate: 300_000, maxFramerate: 15, scaleResolutionDownBy: 2.5 },
};

/**
 * One peer connection per matched stranger. The server decides which side
 * sends the offer; the other side answers. ICE candidates that arrive before
 * the remote description are buffered until it is safe to add them.
 */
export class PeerSession {
  readonly pc: RTCPeerConnection;
  /** Kept so the camera can be swapped mid-call without renegotiating. */
  videoSender: RTCRtpSender | null = null;
  onStream: ((stream: MediaStream) => void) | null = null;
  onState: ((state: RTCPeerConnectionState) => void) | null = null;

  private pending: RTCIceCandidateInit[] = [];
  private remoteReady = false;
  private closed = false;
  private qualityTimer: number | null = null;
  private currentQuality: VideoQuality | null = null;

  constructor(
    local: MediaStream | null,
    private initiator: boolean,
    private send: (data: PeerSignal) => void
  ) {
    this.pc = new RTCPeerConnection(RTC_CONFIG);

    if (local) {
      for (const track of local.getTracks()) {
        const sender = this.pc.addTrack(track, local);
        if (track.kind === "video") this.videoSender = sender;
      }
    }

    this.pc.onicecandidate = event => {
      if (event.candidate && !this.closed) {
        this.send({ kind: "candidate", candidate: event.candidate.toJSON() });
      }
    };

    this.pc.ontrack = event => {
      const stream = event.streams[0] ?? new MediaStream([event.track]);
      this.onStream?.(stream);
    };

    this.pc.onconnectionstatechange = () => {
      this.onState?.(this.pc.connectionState);
      if (this.pc.connectionState === "connected") this.startQualityAdaptation();
      else if (this.pc.connectionState === "closed") this.stopQualityAdaptation();
      if (
        this.pc.connectionState === "failed" &&
        this.initiator &&
        !this.closed
      ) {
        try {
          this.pc.restartIce();
          void this.makeOffer();
        } catch {
          /* ignore */
        }
      }
    };

    if (initiator) void this.makeOffer();
  }

  private startQualityAdaptation() {
    if (this.qualityTimer !== null) return;
    void this.updateVideoQuality();
    this.qualityTimer = window.setInterval(() => void this.updateVideoQuality(), 4000);
  }

  private stopQualityAdaptation() {
    if (this.qualityTimer !== null) window.clearInterval(this.qualityTimer);
    this.qualityTimer = null;
  }

  private async updateVideoQuality() {
    const sender = this.videoSender;
    if (this.closed || this.pc.connectionState !== "connected" || !sender) return;
    try {
      const stats = await this.pc.getStats();
      let availableOutgoingBitrate: number | undefined;
      let roundTripTime: number | undefined;
      let packetLoss = 0;
      for (const report of stats.values()) {
        if (report.type === "candidate-pair" && report.state === "succeeded" && report.nominated) {
          if (typeof report.availableOutgoingBitrate === "number") availableOutgoingBitrate = report.availableOutgoingBitrate;
          if (typeof report.currentRoundTripTime === "number") roundTripTime = report.currentRoundTripTime;
        }
        if (report.type === "outbound-rtp" && report.kind === "video" && report.remoteId) {
          const remote = stats.get(report.remoteId);
          if (remote && typeof remote.packetsLost === "number" && typeof remote.packetsReceived === "number") {
            packetLoss = Math.max(packetLoss, remote.packetsLost / Math.max(1, remote.packetsLost + remote.packetsReceived));
          }
        }
      }
      const quality = chooseVideoQuality({ availableOutgoingBitrate, roundTripTime, packetLoss });
      if (quality === this.currentQuality) return;
      const parameters = sender.getParameters();
      if (!parameters.encodings?.length) parameters.encodings = [{}];
      Object.assign(parameters.encodings[0], VIDEO_ENCODING[quality]);
      await sender.setParameters(parameters);
      this.currentQuality = quality;
    } catch {
      // Browser stats/encoding support varies; adaptation failure must not end a call.
    }
  }

  private async makeOffer() {
    try {
      const offer = await this.pc.createOffer();
      await this.pc.setLocalDescription(offer);
      if (this.pc.localDescription) {
        this.send({ kind: "offer", sdp: this.pc.localDescription.toJSON() });
      }
    } catch (err) {
      console.warn("[webrtc] offer failed", err);
    }
  }

  private async flushCandidates() {
    const queued = this.pending;
    this.pending = [];
    for (const candidate of queued) {
      try {
        await this.pc.addIceCandidate(candidate);
      } catch {
        /* stale candidate */
      }
    }
  }

  async handleSignal(data: unknown) {
    const signal = data as PeerSignal;
    if (!signal || this.closed) return;
    try {
      if (signal.kind === "offer") {
        await this.pc.setRemoteDescription(signal.sdp);
        this.remoteReady = true;
        await this.flushCandidates();
        const answer = await this.pc.createAnswer();
        await this.pc.setLocalDescription(answer);
        if (this.pc.localDescription) {
          this.send({ kind: "answer", sdp: this.pc.localDescription.toJSON() });
        }
      } else if (signal.kind === "answer") {
        if (this.pc.signalingState === "have-local-offer") {
          await this.pc.setRemoteDescription(signal.sdp);
          this.remoteReady = true;
          await this.flushCandidates();
        }
      } else if (signal.kind === "candidate") {
        if (!this.remoteReady) this.pending.push(signal.candidate);
        else await this.pc.addIceCandidate(signal.candidate);
      }
    } catch (err) {
      console.warn("[webrtc] signal failed", err);
    }
  }

  close() {
    this.closed = true;
    this.stopQualityAdaptation();
    this.pending = [];
    this.onStream = null;
    this.onState = null;
    try {
      this.pc.close();
    } catch {
      /* ignore */
    }
  }
}
