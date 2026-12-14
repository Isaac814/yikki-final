import { useMemo } from "react";
import { Heart } from "lucide-react";
import type { Profile } from "@shared/realtime";
import { Avatar, EmberButton, Modal } from "./primitives";

export default function MatchOverlay({
  mutual,
  myName,
  onKeep,
  onNext,
}: {
  mutual: { peer: Profile; sharedInterests: string[] } | null;
  myName: string;
  onKeep: () => void;
  onNext: () => void;
}) {
  const hearts = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => ({
        left: 4 + ((i * 37) % 92),
        delay: (i % 7) * 0.55,
        duration: 5.5 + ((i * 3) % 5),
        size: 10 + ((i * 7) % 16),
        opacity: 0.18 + ((i * 13) % 30) / 100,
      })),
    []
  );

  return (
    <Modal
      open={!!mutual}
      onClose={onKeep}
      className="max-w-md overflow-hidden text-center"
      labelledBy="match-title"
    >
      <div
        className="pointer-events-none absolute inset-0 overflow-hidden"
        aria-hidden="true"
      >
        {hearts.map((heart, i) => (
          <Heart
            key={i}
            className="float-heart absolute bottom-0 text-ember"
            style={{
              left: `${heart.left}%`,
              width: heart.size,
              height: heart.size,
              animationDelay: `${heart.delay}s`,
              animationDuration: `${heart.duration}s`,
              opacity: heart.opacity,
            }}
            fill="currentColor"
          />
        ))}
      </div>

      <div className="relative">
        <div className="flex items-center justify-center">
          <Avatar name={myName} size="lg" ring className="z-10 translate-x-2" />
          <Avatar
            name={mutual?.peer.name ?? "?"}
            size="lg"
            ring
            className="-translate-x-2"
          />
        </div>

        <p className="mt-6 inline-flex items-center gap-1.5 text-[0.66rem] font-bold uppercase tracking-[0.24em] text-ember-deep">
          <Heart className="size-3.5 fill-current" />
          It's a match
        </p>
        <h2
          id="match-title"
          className="mt-1.5 text-[clamp(1.9rem,6vw,2.5rem)] font-extrabold leading-[1.05]"
        >
          {myName} <span className="text-ember">&</span> {mutual?.peer.name}
        </h2>
        <p className="mx-auto mt-2 max-w-xs text-[0.9rem] leading-relaxed text-ink-soft">
          You both want to keep talking. That doesn't happen every tap.
        </p>

        {mutual && mutual.sharedInterests.length > 0 ? (
          <div className="mt-5">
            <p className="text-[0.62rem] font-bold uppercase tracking-[0.18em] text-ink-soft">
              You both love
            </p>
            <div className="mt-2 flex flex-wrap justify-center gap-1.5">
              {mutual.sharedInterests.map(interest => (
                <span
                  key={interest}
                  className="rounded-full bg-ember-soft px-3 py-1.5 text-[0.76rem] font-semibold text-ember-deep"
                >
                  {interest}
                </span>
              ))}
            </div>
          </div>
        ) : null}

        <div className="mt-7 grid gap-2.5">
          <EmberButton size="lg" onClick={onKeep} className="w-full">
            Keep chatting
          </EmberButton>
          <EmberButton
            size="md"
            variant="ghost"
            onClick={onNext}
            className="w-full"
          >
            Meet someone new
          </EmberButton>
        </div>
      </div>
    </Modal>
  );
}
