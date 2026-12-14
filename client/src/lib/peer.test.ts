import { afterEach, describe, expect, it, vi } from "vitest";
import { chooseVideoQuality, PeerSession } from "./peer";

describe("adaptive video quality selection", () => {
  it("selects high quality for strong connections", () => {
    expect(chooseVideoQuality({ availableOutgoingBitrate: 2_000_000, roundTripTime: 0.08, packetLoss: 0 })).toBe("high");
  });

  it("selects medium quality for moderate network conditions", () => {
    expect(chooseVideoQuality({ availableOutgoingBitrate: 600_000, roundTripTime: 0.2, packetLoss: 0.01 })).toBe("medium");
  });

  it("selects low quality rather than ending on very poor conditions", () => {
    expect(chooseVideoQuality({ availableOutgoingBitrate: 150_000, roundTripTime: 1.1, packetLoss: 0.2 })).toBe("low");
  });

  it("defaults high when the browser does not expose network stats", () => {
    expect(chooseVideoQuality({})).toBe("high");
  });

  it("adapts the live sender down under poor conditions and back up after recovery", async () => {
    let availableOutgoingBitrate = 180_000;
    let roundTripTime = 1;
    let packetsLost = 30;
    let packetsReceived = 70;
    const timerCallbacks: Array<() => void> = [];
    const currentEncoding: RTCRtpEncodingParameters = {};
    const sender = {
      getParameters: vi.fn(() => ({ encodings: [{ ...currentEncoding }] })),
      setParameters: vi.fn(async (parameters: RTCRtpSendParameters) => {
        Object.assign(currentEncoding, parameters.encodings?.[0]);
      }),
    };
    const pc: Record<string, unknown> = {
      connectionState: "new" as RTCPeerConnectionState,
      addTrack: vi.fn(() => sender),
      getStats: vi.fn(async () => new Map([
        ["pair", { id: "pair", type: "candidate-pair", state: "succeeded", nominated: true, availableOutgoingBitrate, currentRoundTripTime: roundTripTime }],
        ["outbound", { id: "outbound", type: "outbound-rtp", kind: "video", remoteId: "remote" }],
        ["remote", { id: "remote", type: "remote-inbound-rtp", packetsLost, packetsReceived }],
      ])),
      close: vi.fn(),
      restartIce: vi.fn(),
    };
    vi.stubGlobal("RTCPeerConnection", vi.fn(() => pc));
    vi.stubGlobal("window", {
      setInterval: vi.fn((callback: () => void) => {
        timerCallbacks.push(callback);
        return timerCallbacks.length;
      }),
      clearInterval: vi.fn(),
    });
    const local = { getTracks: () => [{ kind: "video" }] } as unknown as MediaStream;

    const session = new PeerSession(local, false, vi.fn());
    pc.connectionState = "connected";
    // Dispatch the same connection-state handler that a browser fires.
    (session.pc as unknown as { onconnectionstatechange: (() => void) | null }).onconnectionstatechange?.();
    await vi.waitFor(() => expect(sender.setParameters).toHaveBeenCalledTimes(1));
    expect(currentEncoding).toMatchObject({ maxBitrate: 300_000, maxFramerate: 15, scaleResolutionDownBy: 2.5 });

    availableOutgoingBitrate = 2_000_000;
    roundTripTime = 0.08;
    packetsLost = 0;
    packetsReceived = 100;
    timerCallbacks[0]?.();
    await vi.waitFor(() => expect(sender.setParameters).toHaveBeenCalledTimes(2));
    expect(currentEncoding).toMatchObject({ maxBitrate: 1_800_000, maxFramerate: 30, scaleResolutionDownBy: 1 });

    session.close();
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
