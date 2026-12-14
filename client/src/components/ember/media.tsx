import { useEffect, useRef } from "react";
import { Mic, MicOff, Video, VideoOff } from "lucide-react";
import { cn } from "@/lib/utils";

export function StreamVideo({
  stream,
  muted = false,
  mirrored = false,
  className,
}: {
  stream: MediaStream | null;
  muted?: boolean;
  mirrored?: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.srcObject = stream;
    if (stream) {
      const attempt = el.play();
      if (attempt) attempt.catch(() => undefined);
    }
    return () => {
      if (el) el.srcObject = null;
    };
  }, [stream]);

  return (
    <video
      ref={ref}
      autoPlay
      playsInline
      muted={muted}
      className={cn(
        "size-full object-cover",
        mirrored && "-scale-x-100",
        className
      )}
    />
  );
}

export function MediaButton({
  kind,
  on,
  onClick,
  className,
  light = false,
  size = "md",
}: {
  kind: "mic" | "camera";
  on: boolean;
  onClick: () => void;
  className?: string;
  light?: boolean;
  size?: "md" | "lg";
}) {
  const Icon = kind === "mic" ? (on ? Mic : MicOff) : on ? Video : VideoOff;
  const label =
    kind === "mic"
      ? on
        ? "Mute microphone"
        : "Unmute microphone"
      : on
        ? "Turn camera off"
        : "Turn camera on";
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={on}
      title={label}
      className={cn(
        "grid place-items-center rounded-full border transition-all duration-200 active:translate-y-px",
        size === "md" ? "size-11" : "size-12",
        on
          ? light
            ? "border-cream/25 bg-cream/15 text-cream backdrop-blur hover:bg-cream/25"
            : "border-line bg-paper text-ink shadow-soft hover:border-peach"
          : "border-transparent bg-ember text-[#FFF8F3] hover:bg-[#A91D41]",
        className
      )}
    >
      <Icon className="size-[1.15rem]" />
    </button>
  );
}
