import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Camera,
  CameraOff,
  Crown,
  MessageCircle,
  Pencil,
  RotateCcw,
  Sparkles,
  Video,
} from "lucide-react";
import type { Mode } from "@shared/realtime";
import type { EmberState } from "@/hooks/useEmber";
import { useElapsed } from "@/hooks/useElapsed";
import { cn } from "@/lib/utils";
import { trpc } from "@/lib/trpc";
import { requiresPremiumPreference } from "@shared/realtime";
import { toast } from "sonner";
import { MediaButton, StreamVideo } from "./media";
import { Avatar, Chip, EmberButton, Switch, TypingDots } from "./primitives";
import TopBar from "./TopBar";

const TIPS = [
  'Lead with something specific — "pineapple on pizza, yes or no?" beats "hey".',
  "Shared interests are just a door. Walk through it.",
  "Camera shy? Text mode is a real conversation, not a warm-up.",
  "You can leave any chat instantly. No explanation owed.",
  "Say their name once. It makes the room feel smaller.",
];

function ModeToggle({
  mode,
  onChange,
}: {
  mode: Mode;
  onChange: (m: Mode) => void;
}) {
  const options = [
    { value: "video" as Mode, label: "Video call", icon: Video },
    { value: "text" as Mode, label: "Text only", icon: MessageCircle },
  ];
  return (
    <div className="grid grid-cols-2 gap-1.5 rounded-full border border-line bg-sand/70 p-1.5">
      {options.map(option => {
        const active = mode === option.value;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            aria-pressed={active}
            className={cn(
              "inline-flex h-11 items-center justify-center gap-2 rounded-full text-[0.88rem] font-semibold transition-all duration-300",
              active
                ? "bg-paper text-ink shadow-soft"
                : "text-ink-soft hover:text-ink"
            )}
          >
            <option.icon className={cn("size-4", active && "text-ember")} />
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

function PreviewPanel({ ember }: { ember: EmberState }) {
  const {
    mode,
    localStream,
    camOn,
    micOn,
    profile,
    mediaError,
    toggleMic,
    toggleCamera,
    retryCamera,
    findSomeone,
  } = ember;

  return (
    <div className="relative flex min-h-[13rem] flex-col overflow-hidden rounded-[2rem] border border-line bg-espresso shadow-lift sm:min-h-[19rem] lg:min-h-[30rem]">
      {mode === "video" && camOn && localStream ? (
        <StreamVideo
          stream={localStream}
          muted
          mirrored
          className="absolute inset-0"
        />
      ) : (
        <div className="absolute inset-0 bg-[radial-gradient(120%_100%_at_20%_0%,#5A3A2E_0%,#2A1D19_55%,#1B1210_100%)]">
          <div className="absolute inset-0 opacity-[0.14] [background-image:radial-gradient(circle_at_1px_1px,#F8F0E5_1px,transparent_0)] [background-size:22px_22px]" />
          <div className="absolute inset-0 grid place-items-center p-6">
            {mode === "text" ? (
              <div className="max-w-[16rem] text-center text-cream/85">
                <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-cream/10 backdrop-blur">
                  <MessageCircle className="size-6" />
                </span>
                <p className="mt-4 text-[1.05rem] font-bold text-cream">
                  Text mode
                </p>
                <p className="mt-1 text-[0.82rem] leading-relaxed text-cream/60">
                  Camera and mic stay off. Just you, a stranger and a blank
                  page.
                </p>
              </div>
            ) : mediaError ? (
              <div className="max-w-[19rem] text-center text-cream/85">
                <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-ember/20 text-peach">
                  <CameraOff className="size-6" />
                </span>
                <p className="mt-4 text-[1.02rem] font-bold text-cream">
                  {mediaError === "denied"
                    ? "Your camera is blocked"
                    : mediaError === "unsupported"
                      ? "This browser can't do video"
                      : "No camera found"}
                </p>
                <p className="mt-1.5 text-[0.8rem] leading-relaxed text-cream/60">
                  {mediaError === "denied"
                    ? "Allow camera access in your browser's address bar, then try again."
                    : "You can still meet people the old-fashioned way — with words."}
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  <EmberButton
                    size="sm"
                    variant="secondary"
                    onClick={() => void retryCamera()}
                  >
                    <RotateCcw className="size-3.5" /> Try again
                  </EmberButton>
                  <EmberButton
                    size="sm"
                    variant="ghost"
                    className="text-cream/80 hover:bg-cream/10 hover:text-cream"
                    onClick={() => void findSomeone("text")}
                  >
                    Meet by text
                  </EmberButton>
                </div>
              </div>
            ) : (
              <div className="max-w-[16rem] text-center text-cream/85">
                <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-cream/10 backdrop-blur">
                  <Camera className="size-6" />
                </span>
                <p className="mt-4 text-[1.05rem] font-bold text-cream">
                  Camera is off
                </p>
                <p className="mt-1 text-[0.82rem] leading-relaxed text-cream/60">
                  Turn it on to see yourself before you meet anyone.
                </p>
                <EmberButton
                  size="sm"
                  variant="soft"
                  className="mt-4"
                  onClick={() => void toggleCamera()}
                >
                  <Camera className="size-3.5" /> Turn on camera
                </EmberButton>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-4">
        <span className="inline-flex items-center gap-2 rounded-full bg-espresso/45 px-3 py-1.5 text-[0.72rem] font-semibold text-cream backdrop-blur">
          <span
            className={cn(
              "size-1.5 rounded-full",
              mode === "video" && camOn ? "bg-[#9BD49A]" : "bg-cream/40"
            )}
          />
          {profile?.name ?? "You"}
        </span>
        <span className="rounded-full bg-espresso/35 px-3 py-1.5 text-[0.64rem] font-semibold uppercase tracking-[0.16em] text-cream/70 backdrop-blur">
          Preview
        </span>
      </div>

      <div className="mt-auto flex items-end justify-between gap-3 p-4">
        {mode === "video" ? (
          <div className="flex items-center gap-2">
            <MediaButton kind="mic" on={micOn} onClick={toggleMic} light />
            <MediaButton
              kind="camera"
              on={camOn}
              onClick={() => void toggleCamera()}
              light
            />
          </div>
        ) : (
          <span />
        )}
        <p className="max-w-[11rem] text-right text-[0.66rem] leading-snug text-cream/45">
          Nothing is shared until you match.
        </p>
      </div>
    </div>
  );
}

function SearchingPanel({ ember }: { ember: EmberState }) {
  const { presence, mode, queueSince, cancelQueue, profile } = ember;
  const elapsed = useElapsed(queueSince);
  const [tip, setTip] = useState(0);

  useEffect(() => {
    const t = window.setInterval(
      () => setTip(prev => (prev + 1) % TIPS.length),
      6500
    );
    return () => window.clearInterval(t);
  }, []);

  const queued = mode === "video" ? presence.queuedVideo : presence.queuedText;

  return (
    <div className="flex flex-col items-center justify-center rounded-[2rem] border border-line bg-paper p-8 text-center shadow-lift">
      <div className="relative grid size-36 place-items-center">
        <span className="ring-out absolute inset-0 rounded-full border-2 border-ember/40" />
        <span className="ring-out delay-1 absolute inset-0 rounded-full border-2 border-ember/30" />
        <span className="ring-out delay-2 absolute inset-0 rounded-full border-2 border-ember/20" />
        <Avatar
          name={profile?.name ?? "You"}
          size="lg"
          className="shadow-glow"
        />
      </div>

      <h2 className="mt-6 text-[1.6rem] font-extrabold leading-tight">
        Looking for someone…
      </h2>
      <p className="mt-1 text-[0.9rem] text-ink-soft">
        {mode === "video"
          ? "A video call is being lined up."
          : "A conversation is being lined up."}
      </p>

      <div className="mt-5 flex items-center gap-2.5 rounded-full border border-line bg-cream/70 px-4 py-2">
        <TypingDots className="text-ember" />
        <span className="text-[0.85rem] font-semibold tabular-nums">
          {elapsed}
        </span>
        <span className="h-3.5 w-px bg-line" />
        <span className="text-[0.75rem] font-medium text-ink-soft">
          {queued} searching now
        </span>
      </div>

      <p
        key={tip}
        className="mt-6 min-h-[3.25rem] max-w-xs animate-in fade-in-0 text-[0.82rem] leading-relaxed text-ink-soft"
      >
        <Sparkles className="mr-1 inline size-3.5 text-ember" />
        {TIPS[tip]}
      </p>

      <EmberButton
        variant="secondary"
        size="md"
        className="mt-2"
        onClick={cancelQueue}
      >
        Cancel search
      </EmberButton>
    </div>
  );
}

export default function Lobby({ ember }: { ember: EmberState }) {
  const {
    phase,
    profile,
    mode,
    setMode,
    prioritize,
    setPrioritize,
    presence,
    findSomeone,
    setPhase,
    setEditing,
    prepareCamera,
    stopCamera,
  } = ember;
  const queued = phase === "queued";
  const premiumRequired = Boolean(profile && requiresPremiumPreference(profile));
  const [checkoutClientSecret, setCheckoutClientSecret] = useState<string | null>(null);
  useEffect(() => {
    setCheckoutClientSecret(null);
  }, [profile?.gender, profile?.lookingFor]);
  const billing = trpc.billing.status.useQuery(undefined, { enabled: premiumRequired, retry: false });
  const paymentHistory = trpc.billing.history.useQuery(undefined, { enabled: premiumRequired, retry: false });
  const checkout = trpc.billing.checkout.useMutation({
    onSuccess: result => setCheckoutClientSecret(result.client_secret),
    onError: error => toast.error(error.message),
  });
  const portal = trpc.billing.portal.useMutation({
    onSuccess: result => window.location.assign(result.url),
    onError: error => toast.error(error.message),
  });

  useEffect(() => {
    if (mode === "video") void prepareCamera();
  }, [mode, prepareCamera]);

  return (
    <div className="flex min-h-screen flex-col">
      <TopBar
        presence={presence}
        profile={profile}
        onLogo={() => setPhase("landing")}
        onEditProfile={() => setEditing(true)}
      />

      <main className="container grid flex-1 items-stretch gap-5 pb-10 pt-2 lg:grid-cols-[1.08fr_0.92fr] lg:gap-6">
        <PreviewPanel ember={ember} />

        {queued ? (
          <SearchingPanel ember={ember} />
        ) : (
          <div className="flex flex-col gap-3.5 rounded-[2rem] border border-line bg-paper p-5 shadow-lift sm:gap-4 sm:p-7 lg:p-8">
            <div>
              <span className="text-[0.66rem] font-bold uppercase tracking-[0.2em] text-ember">
                Ready when you are
              </span>
              <h1 className="mt-2 text-[clamp(1.9rem,3.6vw,2.5rem)] font-extrabold leading-[1.03]">
                Who's on the other side?
              </h1>
              <p className="mt-2 max-w-sm text-[0.92rem] leading-relaxed text-ink-soft">
                One tap and we'll find someone who's looking right now. Stay
                while it's good, skip the rest.
              </p>
            </div>

            <div className="mt-1">
              <p className="mb-2 text-[0.72rem] font-semibold uppercase tracking-[0.14em] text-ink-soft">
                Meeting style
              </p>
              <ModeToggle
                mode={mode}
                onChange={next => {
                  setMode(next);
                  if (next === "text") stopCamera();
                }}
              />
            </div>

            {premiumRequired && (
              <section aria-labelledby="premium-title" className="rounded-2xl border border-ember/30 bg-ember-soft/40 p-4">
                <h2 id="premium-title" className="font-bold text-ink">Premium preference · $3.99/month</h2>
                <p className="mt-1 text-sm leading-relaxed text-ink-soft">
                  An active account subscription is required to match with this preference. Checkout is securely handled by Stripe.
                </p>
                {billing.data?.isPremiumActive ? (
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <p role="status" className="text-sm font-semibold text-ink">Premium is active{billing.data.currentPeriodEnd ? ` through ${new Date(billing.data.currentPeriodEnd).toLocaleDateString()}` : ""}.</p>
                    <EmberButton size="sm" variant="secondary" disabled={portal.isPending} onClick={() => portal.mutate()}>
                      {portal.isPending ? "Opening…" : "Manage subscription"}
                    </EmberButton>
                  </div>
                ) : (
                  <div className="mt-3">
                    <EmberButton
                      size="sm"
                      disabled={checkoutClientSecret !== null || checkout.isPending || billing.isLoading || billing.isError || billing.data?.paymentsReady === false}
                      onClick={() => profile && checkout.mutate({ gender: profile.gender, lookingFor: profile.lookingFor })}
                    >
                      <Crown aria-hidden="true" className="size-4" />
                      {billing.data?.paymentsReady === false ? "Payments not set up yet" : checkoutClientSecret ? "Checkout form is open below" : checkout.isPending ? "Preparing secure checkout…" : "Subscribe with Stripe · $3.99/month"}
                    </EmberButton>
                    {billing.data?.paymentsReady === false && <p className="mt-2 text-xs text-ink-soft">Premium checkout is temporarily unavailable. Free profiles can continue matching.</p>}
                    {billing.isError && <p role="alert" className="mt-2 text-xs text-ink-soft">Premium status could not be loaded. Please try again later.</p>}
                    {checkoutClientSecret && (
                      <div className="mt-4 rounded-xl border border-line bg-white p-3">
                        <div className="mb-3 flex items-center justify-between gap-3">
                          <h3 className="text-sm font-semibold text-ink">Secure Stripe checkout</h3>
                          <button
                            type="button"
                            className="rounded-md px-2 py-1 text-xs font-semibold text-ink-soft hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember"
                            onClick={() => setCheckoutClientSecret(null)}
                          >
                            Close
                          </button>
                        </div>
                        <StripeEmbeddedCheckout
                          clientSecret={checkoutClientSecret}
                        />
                      </div>
                    )}
                  </div>
                )}
                {paymentHistory.data && paymentHistory.data.length > 0 && (
                  <div className="mt-4 border-t border-ember/15 pt-3">
                    <h3 className="text-sm font-semibold text-ink">Recent payments</h3>
                    <ul className="mt-2 space-y-1 text-xs text-ink-soft">
                      {paymentHistory.data.slice(0, 5).map(payment => (
                        <li key={payment.stripePaymentIntentId} className="flex justify-between gap-3">
                          <span>{payment.paidAt ? new Date(payment.paidAt).toLocaleDateString() : "Processing"} · {payment.status}</span>
                          <span>{new Intl.NumberFormat(undefined, { style: "currency", currency: payment.currency.toUpperCase() }).format(payment.amountCents / 100)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </section>
            )}

            <div className="rounded-2xl border border-line-soft bg-cream/50 p-4">
              <Switch
                checked={prioritize}
                onChange={setPrioritize}
                label="Pair me by shared interests"
                description="We'll look for the strongest overlap first."
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <p className="text-[0.72rem] font-semibold uppercase tracking-[0.14em] text-ink-soft">
                  Your interests
                </p>
                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  className="inline-flex items-center gap-1 text-[0.75rem] font-semibold text-ember-deep transition-opacity hover:opacity-70"
                >
                  <Pencil className="size-3" /> Edit
                </button>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {profile?.interests.map(interest => (
                  <Chip key={interest} as="span">
                    {interest}
                  </Chip>
                ))}
              </div>
            </div>

            <div className="hidden grid-cols-2 gap-2.5 sm:grid">
              <div className="rounded-2xl border border-line-soft bg-cream/60 p-3.5">
                <p className="text-[1.4rem] font-extrabold leading-none tabular-nums">
                  {presence.queuedVideo + presence.queuedText}
                </p>
                <p className="mt-1 text-[0.7rem] font-medium text-ink-soft">
                  searching right now
                </p>
              </div>
              <div className="rounded-2xl border border-line-soft bg-cream/60 p-3.5">
                <p className="text-[1.4rem] font-extrabold leading-none tabular-nums">
                  {presence.inCalls}
                </p>
                <p className="mt-1 text-[0.7rem] font-medium text-ink-soft">
                  in a conversation
                </p>
              </div>
            </div>

            <div className="mt-auto pt-2">
              <EmberButton
                size="lg"
                className="group w-full text-[1.05rem]"
                onClick={() => void findSomeone()}
              >
                Find someone now
                <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-0.5" />
              </EmberButton>
              <p className="mt-3 text-center text-[0.72rem] leading-relaxed text-ink-soft">
                {mode === "video"
                  ? "Your camera stays on this device until a match connects."
                  : "No camera needed. Just be yourself, in writing."}
              </p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

function StripeEmbeddedCheckout({ clientSecret }: { clientSecret: string }) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const publishableKey = window.__MANUS_CONFIG__?.stripePublishableKey;
    if (!publishableKey || !window.Stripe || !mountRef.current) {
      setLoading(false);
      toast.error("Stripe Checkout could not be loaded. Please try again later.");
      return;
    }

    let cancelled = false;
    const stripe = window.Stripe(publishableKey);
    const checkout = stripe.initCheckoutFormSdk({
      clientSecret,
      appearance: {
        theme: "stripe",
        labels: "auto",
        inputs: "spaced",
        variables: {
          borderRadius: "4px",
          colorBackground: "#ffffff",
          colorDanger: "#df1b41",
          colorPrimary: "#0570de",
          colorSuccess: "#00c853",
          colorText: "#30313d",
          fontFamily: "default",
          fontSizeBase: "16px",
          spacingUnit: "4px",
        },
      },
    });
    const form = checkout.createForm({ layout: "expanded" });
    form.mount(mountRef.current);
    setLoading(false);

    void checkout
      .loadActions()
      .then(result => {
        if (cancelled) return;
        if (result.type !== "success" || !result.actions) {
          toast.error("Stripe could not load the checkout confirmation step.");
          return;
        }
        form.on("confirm", async event => {
          try {
            await result.actions!.confirm({ formConfirmEvent: event });
          } catch {
            toast.error("Stripe could not complete the payment. Please try again.");
          }
        });
      })
      .catch(() => {
        if (!cancelled) {
          toast.error("Stripe could not load the checkout confirmation step.");
        }
      });

    return () => {
      cancelled = true;
      form.unmount?.();
    };
  }, [clientSecret]);

  return (
    <div aria-busy={loading}>
      {loading && (
        <p role="status" className="mb-2 text-xs text-ink-soft">
          Loading secure payment form…
        </p>
      )}
      <div ref={mountRef} />
    </div>
  );
}
