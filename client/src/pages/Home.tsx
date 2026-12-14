import { useEffect } from "react";
import CallRoom from "@/components/ember/CallRoom";
import Landing from "@/components/ember/Landing";
import Lobby from "@/components/ember/Lobby";
import Onboarding from "@/components/ember/Onboarding";
import { useEmber } from "@/hooks/useEmber";
import { trpc } from "@/lib/trpc";
import { realtime } from "@/lib/realtime";
import { requiresPremiumPreference } from "@shared/realtime";
import { useAuth } from "@/_core/hooks/useAuth";

export default function Home() {
  const auth = useAuth({ redirectOnUnauthenticated: true });
  const ember = useEmber();

  useEffect(() => {
    if (window.sessionStorage.getItem("yikki.postLoginPath") === "/admin") {
      window.sessionStorage.removeItem("yikki.postLoginPath");
      window.location.replace("/admin");
    }
  }, []);

  const needsAccount = Boolean(
    ember.profile && requiresPremiumPreference(ember.profile)
  );
  const socketTicket = trpc.billing.socketTicket.useQuery(undefined, {
    enabled: needsAccount,
    retry: false,
    refetchInterval: needsAccount ? 4 * 60 * 1000 : false,
  });

  useEffect(() => {
    realtime.setTicket(
      needsAccount ? (socketTicket.data?.ticket ?? null) : null
    );
  }, [needsAccount, socketTicket.data?.ticket]);

  const {
    phase,
    profile,
    editing,
    setPhase,
    finishOnboarding,
    setEditing,
    saveProfile,
    setMode,
  } = ember;

  // Enforce account setup after Google sign-in
  useEffect(() => {
    if (auth.isAuthenticated && !profile && phase === "landing") {
      setPhase("onboarding");
    }
  }, [auth.isAuthenticated, profile, phase, setPhase]);

  if (auth.loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0A0A0B] text-white">
        <div className="flex flex-col items-center gap-4">
          <div className="size-10 animate-spin rounded-full border-4 border-[#FF3B6B] border-t-transparent" />
          <p className="text-[0.95rem] font-medium text-[#C3C3CB]">Authenticating with Google...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="grain min-h-screen">
      {phase === "landing" && (
        <Landing
          hasProfile={!!profile}
          onStart={() => setPhase(profile ? "lobby" : "onboarding")}
          user={auth.user}
          onLogout={auth.logout}
        />
      )}

      {phase === "onboarding" && (
        <Onboarding
          initial={profile}
          onComplete={(next, chosenMode) => {
            setMode(chosenMode);
            finishOnboarding(next);
          }}
          onCancel={() => {
            if (profile) setPhase("lobby");
          }}
        />
      )}

      {(phase === "lobby" || phase === "queued") && <Lobby ember={ember} />}

      {phase === "in-call" && <CallRoom ember={ember} />}

      {editing && (
        <div className="fixed inset-0 z-40 overflow-y-auto bg-cream">
          <Onboarding
            initial={profile}
            initialMode={ember.mode}
            editing
            onComplete={(next, chosenMode) => {
              setMode(chosenMode);
              saveProfile(next);
              setEditing(false);
            }}
            onCancel={() => setEditing(false)}
          />
        </div>
      )}
    </div>
  );
}
