import * as React from "react";
import { avatarTone, initialsOf } from "@shared/realtime";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ Logo */

export function FlameMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M12 21c-4.4 0-7.5-2.9-7.5-6.9 0-3.1 2-5.7 3.9-7.6.9-.9 2.1-2.1 2.9-3.5.2-.4.7-.5 1-.1 1.1 1.5 1.5 3.2 1.4 4.8 1.1-.5 1.9-1.3 2.4-2.3.2-.4.8-.4 1 .1.6 1.3.9 2.6.9 3.8 0 1.1-.2 2-.6 2.9.7.9 1.1 2.1 1.1 3.4C19.5 18.1 16.4 21 12 21Z"
        fill="currentColor"
      />
      <path
        d="M12 21c-2.2 0-3.7-1.4-3.7-3.3 0-1.6 1.1-2.9 2.3-4 .8-.8 1.7-1.7 2.2-2.7.1-.2.4-.2.5 0 .8 1.2 1.1 2.3 1 3.4.5-.2.9-.5 1.2-.9.2-.2.5-.1.6.1.3.8.4 1.5.4 2.3 0 2.4-1.8 5.1-4.5 5.1Z"
        fill="var(--ember-glow)"
        opacity="0.9"
      />
    </svg>
  );
}

export function HeartMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M12 20.4c-1.6-1.3-8.4-5.9-8.4-10.9 0-2.9 2.1-5.2 4.9-5.2 1.5 0 2.8.8 3.5 2 .7-1.2 2-2 3.5-2 2.8 0 4.9 2.3 4.9 5.2 0 5-6.8 9.6-8.4 10.9Z"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Logo({
  onClick,
  className,
  tone = "ink",
}: {
  onClick?: () => void;
  className?: string;
  tone?: "ink" | "light";
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "group flex items-center gap-2.5 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B6B]/50",
        className
      )}
      aria-label="Yikki home"
    >
      <HeartMark className="size-11 shrink-0 text-[#FF3B6B] transition-transform duration-300 group-hover:scale-105" />
      <span
        className={cn(
          "text-[1.8rem] font-extrabold leading-none tracking-[-0.045em]",
          tone === "light" ? "text-white" : "text-ink"
        )}
      >
        Yikki
      </span>
    </button>
  );
}

/* -------------------------------------------------------------- Live pill */

export function LivePill({
  count,
  className,
  label = "online",
}: {
  count: number;
  className?: string;
  label?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-full border border-line/80 bg-paper/80 px-3 py-1.5 text-[0.72rem] font-semibold text-ink-soft backdrop-blur",
        className
      )}
    >
      <span className="relative flex size-2">
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-sage opacity-60" />
        <span className="relative inline-flex size-2 rounded-full bg-sage" />
      </span>
      <span className="tabular-nums text-ink">{count.toLocaleString()}</span>
      {label}
    </span>
  );
}

/* ---------------------------------------------------------------- Avatar */

const AVATAR_SIZES = {
  xs: "size-7 text-[0.62rem]",
  sm: "size-9 text-[0.7rem]",
  md: "size-11 text-[0.8rem]",
  lg: "size-16 text-xl",
  xl: "size-24 text-3xl",
};

export function Avatar({
  name,
  size = "md",
  className,
  ring,
}: {
  name: string;
  size?: keyof typeof AVATAR_SIZES;
  className?: string;
  ring?: boolean;
}) {
  const tone = avatarTone(name);
  return (
    <span
      className={cn(
        "grid shrink-0 place-items-center rounded-full font-bold tracking-wide text-[#FFF8F3]",
        AVATAR_SIZES[size],
        ring && "ring-2 ring-paper/90 ring-offset-2 ring-offset-transparent",
        className
      )}
      style={{
        background: `linear-gradient(145deg, ${tone}, color-mix(in oklab, ${tone} 72%, #2A211C))`,
      }}
      aria-hidden="true"
    >
      {initialsOf(name)}
    </span>
  );
}

/* --------------------------------------------------------------- Buttons */

type ButtonVariant =
  | "primary"
  | "secondary"
  | "ghost"
  | "dark"
  | "danger"
  | "soft";
type ButtonSize = "sm" | "md" | "lg" | "icon" | "icon-lg";

const BUTTON_BASE =
  "relative inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-full font-semibold transition-[transform,background-color,box-shadow,color] duration-200 outline-none focus-visible:ring-2 focus-visible:ring-ember/50 focus-visible:ring-offset-2 focus-visible:ring-offset-cream disabled:pointer-events-none disabled:opacity-45 active:translate-y-px";

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary: "bg-ember text-[#FFF8F3] shadow-glow hover:bg-[#A91D41]",
  secondary:
    "border border-line bg-paper text-ink shadow-soft hover:border-peach hover:bg-paper",
  ghost: "text-ink-soft hover:bg-sand/70 hover:text-ink",
  dark: "bg-espresso text-cream hover:bg-[#25252B]",
  danger: "bg-[#C5224C] text-white hover:bg-[#A91D41]",
  soft: "bg-ember-soft text-ember-deep hover:bg-[#49202C]",
};

const BUTTON_SIZES: Record<ButtonSize, string> = {
  sm: "h-9 px-4 text-[0.82rem]",
  md: "h-11 px-5 text-[0.9rem]",
  lg: "h-14 px-7 text-[1.02rem]",
  icon: "size-11",
  "icon-lg": "size-14",
};

export function EmberButton({
  variant = "primary",
  size = "md",
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
}) {
  return (
    <button
      type="button"
      className={cn(
        BUTTON_BASE,
        BUTTON_VARIANTS[variant],
        BUTTON_SIZES[size],
        className
      )}
      {...props}
    />
  );
}

/* ---------------------------------------------------------------- Inputs */

export function Field({
  label,
  hint,
  children,
  className,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-2 flex items-baseline justify-between gap-3">
        <span className="text-[0.78rem] font-semibold uppercase tracking-[0.14em] text-ink-soft">
          {label}
        </span>
        {hint ? (
          <span className="text-[0.72rem] text-ink-soft/80">{hint}</span>
        ) : null}
      </span>
      {children}
    </label>
  );
}

export const inputClass =
  "w-full rounded-2xl border border-line bg-paper px-4 py-3.5 text-[1rem] text-ink placeholder:text-ink-soft/50 outline-none transition focus:border-ember/70 focus:ring-4 focus:ring-ember/12";

/* ------------------------------------------------------------------ Chip */

export function Chip({
  selected,
  children,
  onClick,
  className,
  as = "button",
  title,
}: {
  selected?: boolean;
  children: React.ReactNode;
  onClick?: () => void;
  className?: string;
  as?: "button" | "span";
  title?: string;
}) {
  const classes = cn(
    "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-[0.84rem] font-medium transition-all duration-200",
    selected
      ? "border-ember bg-ember text-[#FFF8F3] shadow-[0_6px_18px_-10px_rgba(232,112,90,0.9)]"
      : "border-line bg-paper text-ink-soft hover:border-peach hover:text-ink",
    as === "button" && "active:translate-y-px",
    className
  );
  if (as === "span") {
    return (
      <span className={classes} title={title}>
        {children}
      </span>
    );
  }
  return (
    <button
      type="button"
      onClick={onClick}
      className={classes}
      title={title}
      aria-pressed={!!selected}
    >
      {children}
    </button>
  );
}

/* ---------------------------------------------------------------- Switch */

export function Switch({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  description?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <p className="text-[0.92rem] font-semibold">{label}</p>
        {description ? (
          <p className="mt-0.5 text-[0.78rem] leading-snug text-ink-soft">
            {description}
          </p>
        ) : null}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative h-7 w-12 shrink-0 rounded-full transition-colors duration-300 outline-none focus-visible:ring-2 focus-visible:ring-ember/50 focus-visible:ring-offset-2 focus-visible:ring-offset-paper",
          checked ? "bg-ember" : "bg-line"
        )}
      >
        <span
          className={cn(
            "absolute top-1 size-5 rounded-full bg-paper shadow-sm transition-all duration-300",
            checked ? "left-6" : "left-1"
          )}
        />
      </button>
    </div>
  );
}

/* ----------------------------------------------------------------- Modal */

export function Modal({
  open,
  onClose,
  children,
  className,
  labelledBy,
}: {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  className?: string;
  labelledBy?: string;
}) {
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-espresso/55 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby={labelledBy}
    >
      <button
        type="button"
        className="absolute inset-0 cursor-default"
        aria-label="Close dialog"
        onClick={onClose}
      />
      <div
        className={cn(
          "relative w-full animate-in fade-in-0 zoom-in-95 duration-200 rounded-[1.75rem] border border-line bg-paper p-6 shadow-lift sm:p-8",
          className
        )}
      >
        {children}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ Small bits */

export function Dot() {
  return (
    <span className="size-1 rounded-full bg-ink-soft/40" aria-hidden="true" />
  );
}

export function TypingDots({ className }: { className?: string }) {
  return (
    <span
      className={cn("dot-bounce inline-flex items-center gap-1", className)}
      aria-label="typing"
    >
      <span className="size-1.5 rounded-full bg-current" />
      <span className="size-1.5 rounded-full bg-current" />
      <span className="size-1.5 rounded-full bg-current" />
    </span>
  );
}
