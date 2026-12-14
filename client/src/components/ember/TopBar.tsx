import type { Profile } from "@shared/realtime";
import type { Presence } from "@/hooks/useEmber";
import { cn } from "@/lib/utils";
import { Avatar, LivePill, Logo } from "./primitives";

export default function TopBar({
  presence,
  profile,
  onLogo,
  onEditProfile,
  right,
  className,
}: {
  presence: Presence;
  profile: Profile | null;
  onLogo: () => void;
  onEditProfile?: () => void;
  right?: React.ReactNode;
  className?: string;
}) {
  return (
    <header
      className={cn(
        "container flex h-[4.5rem] shrink-0 items-center justify-between gap-4",
        className
      )}
    >
      <div className="flex items-center gap-3">
        <Logo onClick={onLogo} />
        <span className="hidden h-6 w-px bg-line sm:block" />
        <LivePill count={presence.online} className="hidden sm:inline-flex" />
      </div>

      <div className="flex items-center gap-2">
        {right}
        {profile && (
          <button
            type="button"
            onClick={onEditProfile}
            className="group flex items-center gap-2 rounded-full border border-line bg-paper/80 py-1.5 pl-1.5 pr-3 text-[0.82rem] font-semibold shadow-soft transition-colors hover:border-peach"
            title="Edit your profile"
            aria-label="Edit your profile"
          >
            <Avatar name={profile.name} size="xs" />
            <span className="hidden max-w-[7rem] truncate sm:block">
              {profile.name}
            </span>
          </button>
        )}
      </div>
    </header>
  );
}
