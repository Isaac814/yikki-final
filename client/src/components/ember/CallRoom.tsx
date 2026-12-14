import { useEffect, useRef, useState } from "react";
import {
  Flag,
  Heart,
  MessageCircle,
  PhoneOff,
  SkipForward,
  Video,
  WifiOff,
  X,
} from "lucide-react";
import type { PeerLeftReason, Profile } from "@shared/realtime";
import type { EmberState } from "@/hooks/useEmber";
import { useElapsed } from "@/hooks/useElapsed";
import { cn } from "@/lib/utils";
import { ChatPanel, ChatThread, Composer } from "./ChatPanel";
import MatchOverlay from "./MatchOverlay";
import ReportDialog from "./ReportDialog";
import { Avatar, EmberButton, TypingDots } from "./primitives";
import { MediaButton, StreamVideo } from "./media";
import TopBar from "./TopBar";

function peerLeftCopy(reason: PeerLeftReason | null, name: string) {
  switch (reason) {
    case "skip":
      return {
        title: `${name} moved on`,
        body: "They tapped skip. No hard feelings — there's someone else waiting.",
      };
    case "disconnect":
      return {
        title: `Connection lost with ${name}`,
        body: "Their connection dropped mid-chat. It happens.",
      };
    case "blocked":
      return {
        title: "This chat has ended",
        body: "The conversation was closed. We'll find you someone new.",
      };
    default:
      return {
        title: `${name} left the chat`,
        body: "They ended the conversation. You can meet someone new whenever you're ready.",
      };
  }
}

function PeerBadge({
  peer,
  shared,
  className,
}: {
  peer: Profile | null;
  shared: string[];
  className?: string;
}) {
  if (!peer) return null;
  return (
    <div
      className={cn(
        "flex items-center gap-2.5 rounded-2xl bg-espresso/45 py-2 pl-2 pr-3.5 text-cream backdrop-blur-md",
        className
      )}
    >
      <Avatar name={peer.name} size="sm" />
      <div className="min-w-0">
        <p className="truncate text-[0.88rem] font-bold leading-tight">
          {peer.name}, {peer.age}
        </p>
        <p className="mt-0.5 truncate text-[0.66rem] text-cream/60">
          {shared.length > 0
            ? `Loves ${shared.slice(0, 2).join(" · ")}${shared.length > 2 ? ` +${shared.length - 2}` : ""}`
            : "No shared tags — go find one"}
        </p>
      </div>
    </div>
  );
}

function PeerLeftOverlay({
  ember,
  className,
}: {
  ember: EmberState;
  className?: string;
}) {
  const { peerLeft, peer, findSomeone, backToLobby, roomMode } = ember;
  if (!peerLeft) return null;
  const copy = peerLeftCopy(peerLeft, peer?.name ?? "They");
  return (
    <div
      className={cn(
        "absolute inset-0 z-30 grid place-items-center bg-espresso/75 p-5 backdrop-blur-sm",
        className
      )}
    >
      <div className="w-full max-w-xs animate-in fade-in-0 zoom-in-95 rounded-[1.75rem] border border-line bg-paper p-6 text-center shadow-lift duration-300">
        <Avatar
          name={peer?.name ?? "?"}
          size="lg"
          className="mx-auto opacity-80"
        />
        <h3 className="mt-4 text-[1.3rem] font-extrabold leading-tight">
          {copy.title}
        </h3>
        <p className="mt-1.5 text-[0.82rem] leading-relaxed text-ink-soft">
          {copy.body}
        </p>
        <div className="mt-5 grid gap-2">
          <EmberButton
            size="md"
            onClick={() => void findSomeone(roomMode)}
            className="w-full"
          >
            Find someone new
          </EmberButton>
          <EmberButton
            size="sm"
            variant="ghost"
            onClick={backToLobby}
            className="w-full"
          >
            Back to lobby
          </EmberButton>
        </div>
      </div>
    </div>
  );
}

function VideoStage({ ember }: { ember: EmberState }) {
  const {
    peer,
    shared,
    remoteStream,
    localStream,
    camOn,
    connection,
    profile,
    roomMode,
  } = ember;

  return (
    <div className="relative flex min-h-[16rem] flex-1 overflow-hidden rounded-[2rem] border border-espresso/10 bg-espresso shadow-lift">
      {remoteStream ? (
        <StreamVideo stream={remoteStream} className="absolute inset-0" />
      ) : (
        <div className="absolute inset-0 bg-[radial-gradient(120%_100%_at_25%_0%,#5A3A2E_0%,#2A1D19_58%,#160F0D_100%)]">
          <div className="absolute inset-0 opacity-[0.1] [background-image:radial-gradient(circle_at_1px_1px,#F8F0E5_1px,transparent_0)] [background-size:24px_24px]" />
          <div className="absolute inset-0 grid place-items-center p-6">
            {connection === "unstable" ? (
              <div className="max-w-[17rem] text-center text-cream">
                <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-ember/20 text-peach">
                  <WifiOff className="size-6" />
                </span>
                <p className="mt-4 text-[1.05rem] font-bold">
                  The connection is struggling
                </p>
                <p className="mt-1 text-[0.8rem] leading-relaxed text-cream/55">
                  We're trying to recover the video. You can keep chatting in
                  the meantime.
                </p>
              </div>
            ) : (
              <div className="text-center text-cream">
                <span className="relative mx-auto grid size-28 place-items-center">
                  <span className="ring-out absolute inset-0 rounded-full border border-cream/25" />
                  <span className="ring-out delay-1 absolute inset-0 rounded-full border border-cream/15" />
                  <Avatar
                    name={peer?.name ?? "?"}
                    size="lg"
                    className="shadow-[0_20px_50px_-18px_rgba(0,0,0,0.7)]"
                  />
                </span>
                <p className="mt-5 text-[1.02rem] font-bold">
                  {peer?.name ?? "Someone"} is connecting…
                </p>
                <p className="mt-1 inline-flex items-center gap-2 text-[0.78rem] text-cream/55">
                  <TypingDots /> camera handshake in progress
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      <PeerBadge
        peer={peer}
        shared={shared}
        className="absolute left-3 top-3 max-w-[calc(100%-1.5rem)] sm:left-4 sm:top-4"
      />

      {remoteStream && connection === "unstable" && (
        <div className="absolute left-1/2 top-3 flex -translate-x-1/2 items-center gap-2 rounded-full bg-espresso/70 px-3 py-1.5 text-[0.7rem] font-semibold text-cream backdrop-blur sm:top-4">
          <WifiOff className="size-3.5 text-peach" /> Reconnecting video…
        </div>
      )}

      <div className="absolute bottom-3 right-3 w-[6.5rem] overflow-hidden rounded-2xl border border-cream/25 bg-espresso/80 shadow-lg sm:bottom-4 sm:right-4 sm:w-40">
        <div className="relative aspect-[4/3]">
          {camOn && localStream ? (
            <StreamVideo
              stream={localStream}
              muted
              mirrored
              className="absolute inset-0"
            />
          ) : (
            <div className="absolute inset-0 grid place-items-center bg-[#2A1D19]">
              <Avatar name={profile?.name ?? "You"} size="sm" />
            </div>
          )}
        </div>
        <p className="flex items-center justify-between gap-1 whitespace-nowrap bg-espresso/85 px-2 py-1 text-[0.58rem] font-semibold uppercase tracking-[0.1em] text-cream/65">
          <span>You</span>
          {!camOn && <span className="text-peach/80">off</span>}
        </p>
      </div>

      <span className="absolute right-3 top-3 hidden rounded-full bg-espresso/45 px-2.5 py-1 text-[0.6rem] font-bold uppercase tracking-[0.16em] text-cream/70 backdrop-blur sm:right-4 sm:top-4 sm:inline-flex">
        {roomMode}
      </span>

      <PeerLeftOverlay ember={ember} className="rounded-[2rem]" />
    </div>
  );
}

function TextRoom({ ember }: { ember: EmberState }) {
  const {
    peer,
    shared,
    messages,
    peerTyping,
    sendChat,
    sendTyping,
    skip,
    leave,
    like,
    likedSelf,
    peerLiked,
    peerLeft,
  } = ember;
  if (!peer) return null;
  const otherInterests = peer.interests.filter(
    interest => !shared.includes(interest)
  );

  return (
    <div className="mx-auto flex min-h-0 w-full max-w-5xl flex-1 gap-4">
      <aside className="hidden w-72 shrink-0 flex-col gap-5 overflow-y-auto rounded-[2rem] border border-line bg-paper p-6 shadow-soft lg:flex">
        <div className="text-center">
          <Avatar name={peer.name} size="xl" className="mx-auto" />
          <h2 className="mt-4 text-[1.5rem] font-extrabold leading-tight">
            {peer.name}, {peer.age}
          </h2>
          <p className="mt-1 text-[0.64rem] font-bold uppercase tracking-[0.16em] text-ink-soft">
            A stranger, right now
          </p>
        </div>

        {peer.bio ? (
          <p className="rounded-2xl bg-cream/70 p-4 text-[0.86rem] leading-relaxed text-ink-soft">
            "{peer.bio}"
          </p>
        ) : (
          <p className="rounded-2xl bg-cream/70 p-4 text-[0.8rem] leading-relaxed text-ink-soft">
            No bio yet. Ask them something instead.
          </p>
        )}

        <div>
          <p className="text-[0.62rem] font-bold uppercase tracking-[0.16em] text-ink-soft">
            You both love
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {shared.length > 0 ? (
              shared.map(interest => (
                <span
                  key={interest}
                  className="rounded-full bg-ember-soft px-2.5 py-1 text-[0.72rem] font-semibold text-ember-deep"
                >
                  {interest}
                </span>
              ))
            ) : (
              <span className="text-[0.76rem] text-ink-soft">
                Nothing yet — find something.
              </span>
            )}
          </div>
        </div>

        <div>
          <p className="text-[0.62rem] font-bold uppercase tracking-[0.16em] text-ink-soft">
            Into
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {otherInterests.length > 0 ? (
              otherInterests.map(interest => (
                <span
                  key={interest}
                  className="rounded-full border border-line px-2.5 py-1 text-[0.7rem] font-medium text-ink-soft"
                >
                  {interest}
                </span>
              ))
            ) : (
              <span className="text-[0.76rem] text-ink-soft">
                Same list as you. Suspicious.
              </span>
            )}
          </div>
        </div>

        <p className="mt-auto text-[0.66rem] leading-relaxed text-ink-soft/80">
          Profiles are live-only and never saved. Trust your gut, and leave
          whenever you want.
        </p>
      </aside>

      <div className="relative flex min-h-[20rem] flex-1 flex-col overflow-hidden rounded-[2rem] border border-line bg-paper shadow-lift">
        <header className="flex items-center gap-3 border-b border-line-soft px-4 py-3.5 sm:px-5">
          <Avatar name={peer.name} size="md" />
          <div className="min-w-0">
            <p className="truncate text-[1rem] font-bold leading-tight">
              {peer.name}, {peer.age}
            </p>
            <div className="mt-1 flex items-center gap-1.5 text-[0.7rem] text-ink-soft">
              {peerTyping ? (
                <span className="inline-flex items-center gap-1.5 text-ember-deep">
                  <TypingDots className="scale-90" /> typing
                </span>
              ) : shared.length > 0 ? (
                <span className="truncate">
                  Loves {shared.slice(0, 3).join(" · ")}
                </span>
              ) : (
                <span>Text chat</span>
              )}
            </div>
          </div>
          <div className="ml-auto flex items-center gap-1.5">
            {peerLiked && !likedSelf && (
              <span className="mr-1 hidden items-center gap-1 rounded-full bg-ember-soft px-2.5 py-1 text-[0.66rem] font-bold text-ember-deep sm:inline-flex">
                <Heart className="size-3 fill-current" /> wants to keep you
              </span>
            )}
            <EmberButton
              variant="secondary"
              size="sm"
              onClick={skip}
              disabled={!!peerLeft}
              className="px-3"
            >
              <SkipForward className="size-3.5" />
              <span className="hidden sm:inline">Skip</span>
            </EmberButton>
            <EmberButton
              size="sm"
              onClick={like}
              disabled={likedSelf || !!peerLeft}
              className={cn(
                "px-3",
                likedSelf &&
                  "bg-ember-soft text-ember-deep shadow-none disabled:opacity-100"
              )}
            >
              <Heart className={cn("size-3.5", likedSelf && "fill-current")} />
              <span className="hidden sm:inline">
                {likedSelf ? "Kept" : "Keep"}
              </span>
            </EmberButton>
            <EmberButton
              variant="ghost"
              size="icon"
              onClick={leave}
              aria-label="Leave chat"
              className="size-9"
            >
              <PhoneOff className="size-4" />
            </EmberButton>
          </div>
        </header>

        <ChatThread
          messages={messages}
          peerTyping={peerTyping}
          peerName={peer.name}
          onIcebreaker={sendChat}
        />

        {peerLeft ? (
          <PeerLeftOverlay ember={ember} className="rounded-[2rem]" />
        ) : (
          <Composer
            onSend={sendChat}
            onTyping={sendTyping}
            placeholder={`Message ${peer.name}…`}
          />
        )}
      </div>
    </div>
  );
}

function ControlBar({
  ember,
  onOpenChat,
  unread,
}: {
  ember: EmberState;
  onOpenChat: () => void;
  unread: number;
}) {
  const {
    roomMode,
    micOn,
    camOn,
    toggleMic,
    toggleCamera,
    skip,
    like,
    likedSelf,
    leave,
    peerLiked,
    peer,
    mutual,
    peerLeft,
  } = ember;

  return (
    <div className="flex shrink-0 flex-col gap-2">
      {peerLiked && !mutual && (
        <p className="mx-auto inline-flex animate-in fade-in-0 items-center gap-1.5 rounded-full bg-ember-soft px-3 py-1.5 text-[0.72rem] font-bold text-ember-deep">
          <Heart className="size-3 fill-current" /> {peer?.name} wants to keep
          you
        </p>
      )}
      <div className="flex items-center gap-1.5 rounded-full border border-line bg-paper p-2 shadow-soft sm:gap-2">
        {roomMode === "video" && (
          <>
            <MediaButton kind="mic" on={micOn} onClick={toggleMic} />
            <MediaButton
              kind="camera"
              on={camOn}
              onClick={() => void toggleCamera()}
            />
          </>
        )}

        <div className="flex flex-1 items-center justify-center gap-1.5 sm:gap-2">
          <EmberButton
            variant="secondary"
            size="md"
            onClick={skip}
            disabled={!!peerLeft}
            className="px-3.5 sm:px-5"
            aria-label="Skip to next person"
          >
            <SkipForward className="size-4" />
            <span className="hidden sm:inline">Skip</span>
          </EmberButton>
          <EmberButton
            size="md"
            onClick={like}
            disabled={likedSelf || !!peerLeft}
            className={cn(
              "px-3.5 sm:px-5",
              likedSelf &&
                "bg-ember-soft text-ember-deep shadow-none disabled:opacity-100"
            )}
            aria-label={
              likedSelf ? "You want to keep them" : "Keep this person"
            }
          >
            <Heart className={cn("size-4", likedSelf && "fill-current")} />
            <span className="hidden sm:inline">
              {likedSelf ? "Kept" : "Keep"}
            </span>
          </EmberButton>
        </div>

        {roomMode === "video" && (
          <button
            type="button"
            onClick={onOpenChat}
            aria-label="Open chat"
            className="relative grid size-11 place-items-center rounded-full border border-line bg-paper text-ink shadow-soft transition-colors hover:border-peach lg:hidden"
          >
            <MessageCircle className="size-[1.1rem]" />
            {unread > 0 && (
              <span className="absolute -right-0.5 -top-0.5 grid min-w-[1.1rem] place-items-center rounded-full bg-ember px-1 text-[0.6rem] font-bold text-[#FFF8F3]">
                {unread > 9 ? "9+" : unread}
              </span>
            )}
          </button>
        )}

        <EmberButton
          variant="danger"
          size="icon"
          onClick={leave}
          aria-label="Leave the chat"
          className="size-11"
        >
          <PhoneOff className="size-4" />
        </EmberButton>
      </div>
    </div>
  );
}

export default function CallRoom({ ember }: { ember: EmberState }) {
  const {
    peer,
    profile,
    roomMode,
    messages,
    mutual,
    presence,
    socketStatus,
    setPhase,
    setEditing,
    sendChat,
    sendTyping,
    skip,
    report,
    dismissMutual,
  } = ember;

  const [chatOpen, setChatOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const [reportOpen, setReportOpen] = useState(false);
  const [startedAt, setStartedAt] = useState(() => Date.now());

  const peerKey = peer ? `${peer.name}:${peer.age}` : "";
  useEffect(() => {
    setStartedAt(Date.now());
  }, [peerKey]);

  const elapsed = useElapsed(startedAt);
  const previousCount = useRef(0);

  useEffect(() => {
    if (messages.length > previousCount.current) {
      const last = messages[messages.length - 1];
      if (last?.from === "peer" && !chatOpen) setUnread(n => n + 1);
    }
    previousCount.current = messages.length;
  }, [messages, chatOpen]);

  useEffect(() => {
    if (chatOpen) setUnread(0);
  }, [chatOpen]);

  return (
    <div
      className="relative isolate flex h-[100dvh] flex-col overflow-hidden bg-[#070708] bg-cover bg-center bg-no-repeat"
      style={{
        backgroundImage:
          "linear-gradient(rgba(0,0,0,0.36), rgba(0,0,0,0.48)), url('/manus-storage/public/pasted_file_Yqozw1_image_3ccc30b8.png')",
      }}
    >
      <TopBar
        presence={presence}
        profile={profile}
        onLogo={() => setPhase("landing")}
        onEditProfile={() => setEditing(true)}
        right={
          <>
            <span className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-paper px-3 text-[0.78rem] font-semibold tabular-nums">
              <span
                className={cn(
                  "size-1.5 rounded-full",
                  socketStatus === "open" ? "bg-sage" : "bg-ember"
                )}
              />
              {elapsed}
            </span>
            <span className="hidden h-9 items-center gap-1.5 rounded-full border border-line bg-paper px-3 text-[0.68rem] font-bold uppercase tracking-[0.12em] text-ink-soft sm:inline-flex">
              {roomMode === "video" ? (
                <Video className="size-3.5" />
              ) : (
                <MessageCircle className="size-3.5" />
              )}
              {roomMode}
            </span>
            <EmberButton
              variant="ghost"
              size="icon"
              aria-label="Report this person"
              onClick={() => setReportOpen(true)}
              className="size-9"
            >
              <Flag className="size-4" />
            </EmberButton>
          </>
        }
      />

      <main className="container flex min-h-0 flex-1 gap-4 pb-4">
        <section className="flex min-h-0 flex-1 flex-col gap-3">
          {roomMode === "video" ? (
            <VideoStage ember={ember} />
          ) : (
            <TextRoom ember={ember} />
          )}
          {roomMode === "video" && (
            <ControlBar
              ember={ember}
              onOpenChat={() => setChatOpen(true)}
              unread={unread}
            />
          )}
        </section>

        {roomMode === "video" && (
          <ChatPanel
            peer={peer}
            messages={messages}
            peerTyping={false}
            onSend={sendChat}
            onTyping={sendTyping}
            className="hidden lg:flex lg:w-[22rem]"
          />
        )}
      </main>

      {roomMode === "video" && chatOpen && (
        <div className="fixed inset-x-0 bottom-0 z-40 flex h-[74dvh] animate-in slide-in-from-bottom-4 flex-col rounded-t-[1.75rem] border-t border-line bg-paper shadow-lift duration-300 lg:hidden">
          <div className="relative flex items-center justify-center pt-3">
            <span className="h-1 w-10 rounded-full bg-line" />
            <button
              type="button"
              onClick={() => setChatOpen(false)}
              aria-label="Close chat"
              className="absolute right-3 top-2 grid size-8 place-items-center rounded-full bg-sand text-ink-soft"
            >
              <X className="size-4" />
            </button>
          </div>
          <ChatPanel
            peer={peer}
            messages={messages}
            peerTyping={false}
            onSend={sendChat}
            onTyping={sendTyping}
            className="h-full rounded-none border-0 pt-1 shadow-none [&>header]:pr-14"
          />
        </div>
      )}

      <MatchOverlay
        mutual={mutual}
        myName={profile?.name ?? "You"}
        onKeep={dismissMutual}
        onNext={() => {
          dismissMutual();
          skip();
        }}
      />

      <ReportDialog
        open={reportOpen}
        peerName={peer?.name}
        onClose={() => setReportOpen(false)}
        onConfirm={reason => {
          setReportOpen(false);
          report(reason);
        }}
      />
    </div>
  );
}
