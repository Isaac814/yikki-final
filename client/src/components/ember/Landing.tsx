import { useState } from "react";
import {
  ArrowRight,
  Camera,
  Globe2,
  Heart,
  MessageCircle,
  MicOff,
  PhoneOff,
  ShieldCheck,
  SkipForward,
  Sparkles,
  SwitchCamera,
  Video,
  Zap,
} from "lucide-react";
import LiquidCarveButton from "../../../../components/originkit/ui/liquid-carve-button";
import { EmberButton, HeartMark, Logo, Modal } from "./primitives";
import { startLogin } from "@/const";

const HERO_WOMAN = "/landing/hero-1.jpg";
const HERO_MAN = "/landing/hero-2.jpg";

const NAV = [
  { label: "Home", href: "#top" },
  { label: "Features", href: "#features" },
  { label: "Safety", href: "#safety" },
  { label: "FAQ", href: "#faq" },
];

/* ------------------------------------------------------------ Hero cards */

function Scribble({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 92 62"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M8 26 13 9"
        stroke="currentColor"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d="M31 42 45 8"
        stroke="currentColor"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d="M56 45c6-6 13-6 20 0"
        stroke="currentColor"
        strokeWidth="5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function HeroCards() {
  return (
    <div className="relative mx-auto aspect-[1.1/1] w-full max-w-[30rem] sm:max-w-[34rem] lg:ml-auto lg:mr-0 lg:max-w-[45rem] lg:self-start">
      {/* The stranger, peeking from behind */}
      <div className="absolute right-0 top-[8%] w-[39%] rotate-[8deg] overflow-hidden rounded-[1.5rem] border-[5px] border-white shadow-[0_30px_70px_-24px_rgba(0,0,0,0.95)] sm:rounded-[1.75rem]">
        <img
          src={HERO_MAN}
          alt="A man smiling into his phone camera during a video call"
          className="aspect-[2/3] w-full object-cover"
          loading="eager"
        />
      </div>

      {/* You, on the call */}
      <div className="absolute left-0 top-0 w-[63%] -rotate-[6deg] overflow-hidden rounded-[1.75rem] border-[5px] border-white bg-[#17171a] shadow-[0_40px_90px_-24px_rgba(0,0,0,1)] sm:rounded-[2rem] sm:border-[6px]">
        <div className="relative">
          <img
            src={HERO_WOMAN}
            alt="A woman smiling at the camera on a video call"
            className="aspect-[0.73] w-full object-cover"
            loading="eager"
          />
          <div className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
          <div className="absolute inset-x-0 bottom-3 flex items-center justify-center gap-3 sm:bottom-5 sm:gap-4">
            <span className="grid size-10 place-items-center rounded-full bg-[#1F1F23]/85 text-white backdrop-blur sm:size-[3.1rem]">
              <SwitchCamera className="size-4 sm:size-5" />
            </span>
            <span className="grid size-12 place-items-center rounded-full bg-[#FF2E4D] text-white shadow-[0_10px_30px_-6px_rgba(255,46,77,0.85)] sm:size-16">
              <PhoneOff className="size-5 fill-current sm:size-6" />
            </span>
            <span className="grid size-10 place-items-center rounded-full bg-[#1F1F23]/85 text-white backdrop-blur sm:size-[3.1rem]">
              <MicOff className="size-4 sm:size-5" />
            </span>
          </div>
        </div>
      </div>

      <Scribble className="absolute -top-2 right-0 w-12 text-white sm:-top-3 sm:w-16 lg:w-[5.5rem]" />
    </div>
  );
}

/* --------------------------------------------------------------- Content */

const STEPS = [
  {
    icon: Sparkles,
    title: "Sign in & set up account",
    body: "Sign in securely with Google and create your profile with a name, age, and a handful of things you love.",
  },
  {
    icon: Video,
    title: "Get paired live",
    body: "One tap drops you into a video call or text chat with a stranger who's looking right now.",
  },
  {
    icon: Heart,
    title: "Keep what clicks",
    body: "Tap keep when it's going well. If they feel the same, you'll both see it. Otherwise — next.",
  },
];

const FEATURES = [
  {
    icon: Video,
    title: "Instant video calls",
    body: "One tap opens a live, peer-to-peer call. No downloads, no scheduling, no waiting room.",
  },
  {
    icon: MessageCircle,
    title: "Real-time chat",
    body: "Type while you talk. Messages, typing dots and icebreakers land the moment they're sent.",
  },
  {
    icon: Sparkles,
    title: "Matched on interests",
    body: "We pair you with people who share what you love — ramen, vinyl, hiking, whatever it is.",
  },
  {
    icon: Heart,
    title: "Skip, keep, match",
    body: "Skip anyone in one tap. Keep the ones you like — if they keep you back, it's a match.",
  },
];

const SAFETY = [
  {
    icon: MessageCircle,
    text: "Start with text chat if video feels like too much",
  },
  { icon: SkipForward, text: "Skip instantly, without saying a word" },
  {
    icon: ShieldCheck,
    text: "Report and block in one tap — you won't be paired again",
  },
];

const FAQ = [
  {
    q: "Is it really free?",
    a: "Yes. Video calls, chat and matching are free after setting up your Google account.",
  },
  {
    q: "Do I need a camera?",
    a: "No. Switch to text-only in the lobby and meet people the old-fashioned way, with words.",
  },
  {
    q: "How are matches chosen?",
    a: "Shared interests come first, then whoever has waited longest — so nobody gets stuck in the queue.",
  },
  {
    q: "What if someone makes me uncomfortable?",
    a: "Report and block them in one tap. The conversation ends immediately and they won't be paired with you again.",
  },
];

export default function Landing({
  hasProfile,
  onStart,
  user,
  onLogout,
}: {
  hasProfile: boolean;
  onStart: () => void;
  user?: any;
  onLogout?: () => void;
}) {
  const [signInOpen, setSignInOpen] = useState(false);

  return (
    <div
      id="top"
      className="relative min-h-screen bg-[#0A0A0B] font-display text-white"
    >
      <header className="relative z-20 border-b border-white/[0.07]">
        <div className="mx-auto flex h-[88px] max-w-[1728px] items-center justify-between gap-6 px-6 sm:px-10 lg:px-16">
          <Logo tone="light" />

          <nav
            aria-label="Main"
            className="absolute left-1/2 hidden h-full -translate-x-1/2 items-center gap-9 md:flex"
          >
            {NAV.map(link => (
              <a
                key={link.label}
                href={link.href}
                className={
                  link.label === "Home"
                    ? "relative flex h-full items-center text-[1rem] font-semibold text-white"
                    : "relative flex h-full items-center text-[1rem] font-medium text-[#B4B4BC] transition-colors hover:text-white"
                }
                aria-current={link.label === "Home" ? "page" : undefined}
              >
                {link.label}
                {link.label === "Home" && (
                  <span className="absolute inset-x-0 bottom-0 h-[2px] bg-white" />
                )}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            {user ? (
              <div className="flex items-center gap-3">
                <span className="hidden text-[0.9rem] font-medium text-[#C3C3CB] md:block">
                  {user.name || user.email}
                </span>
                {onLogout && (
                  <button
                    type="button"
                    onClick={onLogout}
                    className="h-10 rounded-full border border-white/20 px-4 text-[0.85rem] font-semibold text-white/80 transition-colors hover:border-white hover:text-white"
                  >
                    Sign Out
                  </button>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => startLogin()}
                className="flex h-11 items-center gap-2.5 rounded-full bg-white px-6 text-[0.95rem] font-semibold text-[#0A0A0B] transition-colors hover:bg-white/90"
              >
                <svg className="size-4" viewBox="0 0 24 24">
                  <path
                    fill="currentColor"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="currentColor"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="currentColor"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="currentColor"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
                Sign In with Google
              </button>
            )}
          </div>
        </div>
      </header>

      <main>
        <section className="mx-auto grid max-w-[1728px] items-center gap-14 px-6 pb-14 pt-10 sm:px-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.97fr)] lg:gap-6 lg:px-16 lg:pb-12 lg:pt-16">
          <div className="relative z-10">
            <h1 className="text-[clamp(3.2rem,6.5vw,6.5rem)] font-extrabold leading-[0.95] tracking-[-0.042em] text-white">
              Find Your
              <br />
              <span className="whitespace-nowrap">
                <span className="text-[#FF3B6B]">Perfect</span> Match
              </span>
            </h1>

            <p className="mt-7 text-[1.2rem] leading-[1.5] text-[#C3C3CB] sm:text-[1.35rem]">
              Chat, video call and meet new people around the world.
              <br className="hidden 2xl:block" /> Secure Google sign-in & instant matching!
            </p>

            <div
              className="mt-14 inline-flex"
              onClick={onStart}
              onKeyDown={event => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  onStart();
                }
              }}
            >
              <LiquidCarveButton
                label={hasProfile ? "Back to lobby" : "Start Matching"}
                font={{
                  fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif",
                  fontWeight: 700,
                  fontSize: "1.2rem",
                  lineHeight: 1,
                }}
                padding="22px 32px"
                rounded={0}
                colors={{ fill: "#FF3B6B", textColor: "#FFFFFF" }}
                blob={{ size: 70, color: "#FF9AAF", smoothness: 55 }}
                style={{
                  minHeight: "4.15rem",
                  minWidth: "min(100%, 20.5rem)",
                  boxShadow: "0 18px 44px -14px rgba(255,45,95,0.75)",
                }}
              />
            </div>

            <div className="mt-12 flex max-w-[31rem] items-stretch justify-between">
              {[
                { icon: Zap, top: "Instant", bottom: "Video Chat" },
                { icon: ShieldCheck, top: "Google", bottom: "Verified" },
                { icon: Globe2, top: "Global", bottom: "Community" },
              ].map((item, i) => (
                <div key={item.top} className="flex items-center">
                  {i > 0 && (
                    <span
                      className="mr-3 h-14 w-px bg-white/[0.14] sm:mr-6 sm:h-16"
                      aria-hidden="true"
                    />
                  )}
                  <div className="flex w-[5.6rem] flex-col items-center gap-2.5 text-center sm:w-[7.4rem]">
                    <span className="grid size-12 place-items-center rounded-full border border-white/30 text-white sm:size-[3.15rem]">
                      <item.icon className="size-5" aria-hidden="true" />
                    </span>
                    <span className="text-[0.85rem] font-semibold leading-[1.2] text-white sm:text-[0.95rem]">
                      {item.top}
                      <br />
                      {item.bottom}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <HeroCards />
        </section>

        <div className="mx-auto flex max-w-[56rem] flex-col items-center px-6 pb-10 pt-4">
          <div className="flex w-full items-center gap-5">
            <span className="h-px flex-1 bg-white/[0.16]" aria-hidden="true" />
            <p className="shrink-0 text-center text-[0.98rem] font-semibold text-white">
              Real People. Real Connections.
            </p>
            <span className="h-px flex-1 bg-white/[0.16]" aria-hidden="true" />
          </div>
          <Heart
            className="mt-5 size-5 text-[#FF3B6B]"
            strokeWidth={2.5}
            aria-hidden="true"
          />
        </div>

        <section
          id="features"
          className="scroll-mt-20 border-t border-white/[0.07] px-6 py-20 sm:px-10 lg:px-16"
        >
          <div className="mx-auto max-w-[1728px]">
            <p className="text-[0.7rem] font-bold uppercase tracking-[0.22em] text-[#FF5C82]">
              Features
            </p>
            <div className="mt-4 flex flex-wrap items-end justify-between gap-6">
              <h2 className="max-w-[36rem] text-[clamp(2rem,3.6vw,3.1rem)] font-extrabold leading-[1.02] tracking-[-0.035em]">
                Made for meeting,
                <br className="hidden sm:block" /> not scrolling.
              </h2>
              <p className="max-w-[24rem] text-[0.98rem] leading-relaxed text-[#A6A6AF]">
                No feeds to swipe through and no waiting for a reply that never
                comes. Just people, right now.
              </p>
            </div>

            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {FEATURES.map(feature => (
                <div
                  key={feature.title}
                  className="group rounded-[1.5rem] border border-white/[0.08] bg-[#121214] p-6 transition-colors duration-300 hover:border-[#FF3B6B]/40 hover:bg-[#161618]"
                >
                  <span className="grid size-11 place-items-center rounded-full border border-white/15 text-[#FF6B8B]">
                    <feature.icon className="size-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-5 text-[1.1rem] font-bold tracking-[-0.01em]">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-[0.9rem] leading-relaxed text-[#9E9EA8]">
                    {feature.body}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-16 grid gap-6 border-t border-white/[0.07] pt-10 md:grid-cols-3">
              {STEPS.map((step, i) => (
                <div key={step.title} className="flex gap-4">
                  <span className="mt-0.5 text-[0.8rem] font-bold tracking-[0.18em] text-[#FF5C82]">
                    0{i + 1}
                  </span>
                  <div>
                    <h3 className="flex items-center gap-2 text-[1.05rem] font-bold">
                      <step.icon
                        className="size-4 text-[#FF6B8B]"
                        aria-hidden="true"
                      />
                      {step.title}
                    </h3>
                    <p className="mt-1.5 max-w-[20rem] text-[0.9rem] leading-relaxed text-[#9E9EA8]">
                      {step.body}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section
          id="safety"
          className="scroll-mt-20 px-6 pb-20 sm:px-10 lg:px-16"
        >
          <div className="mx-auto max-w-[1728px]">
            <div className="relative overflow-hidden rounded-[2rem] border border-white/[0.08] bg-[#121214] px-6 py-10 sm:px-10 sm:py-12">
              <div
                className="pointer-events-none absolute -right-24 -top-28 size-80 rounded-full bg-[#FF2D5F]/15 blur-3xl"
                aria-hidden="true"
              />
              <div className="relative grid gap-8 md:grid-cols-[1.1fr_1fr] md:items-center">
                <div>
                  <span className="inline-flex items-center gap-2 text-[0.7rem] font-bold uppercase tracking-[0.22em] text-[#FF5C82]">
                    <ShieldCheck className="size-4" aria-hidden="true" /> Safety
                  </span>
                  <h2 className="mt-4 max-w-[26rem] text-[clamp(1.8rem,3.2vw,2.6rem)] font-extrabold leading-[1.05] tracking-[-0.03em]">
                    Meeting strangers, on your terms.
                  </h2>
                  <p className="mt-4 max-w-[28rem] text-[0.96rem] leading-relaxed text-[#A6A6AF]">
                    Yikki is for adults 18 and over. Keep the conversation on
                    the app, trust your gut, and leave the moment something
                    feels off — no explanation needed.
                  </p>
                </div>
                <ul className="grid gap-3">
                  {SAFETY.map(item => (
                    <li
                      key={item.text}
                      className="flex items-center gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.03] px-4 py-3.5"
                    >
                      <item.icon
                        className="size-4 shrink-0 text-[#FF6B8B]"
                        aria-hidden="true"
                      />
                      <span className="text-[0.9rem] font-medium text-[#E6E6EA]">
                        {item.text}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        <section
          id="faq"
          className="scroll-mt-20 border-t border-white/[0.07] px-6 py-20 sm:px-10 lg:px-16"
        >
          <div className="mx-auto grid max-w-[1600px] gap-10 lg:grid-cols-[0.8fr_1.2fr]">
            <div>
              <p className="text-[0.7rem] font-bold uppercase tracking-[0.22em] text-[#FF5C82]">
                FAQ
              </p>
              <h2 className="mt-4 text-[clamp(2rem,3.4vw,2.9rem)] font-extrabold leading-[1.04] tracking-[-0.035em]">
                Good questions,
                <br /> straight answers.
              </h2>
              <p className="mt-4 max-w-[22rem] text-[0.96rem] leading-relaxed text-[#A6A6AF]">
                Still curious? Start a call — the fastest way to see how Yikki
                works is to meet someone.
              </p>
            </div>

            <div className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
              {FAQ.map(item => (
                <details key={item.q} className="group py-5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-[1.02rem] font-semibold text-white marker:hidden">
                    {item.q}
                    <span className="grid size-7 shrink-0 place-items-center rounded-full border border-white/20 text-white/70 transition-transform duration-300 group-open:rotate-45">
                      <svg
                        viewBox="0 0 24 24"
                        className="size-3.5"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        aria-hidden="true"
                      >
                        <path d="M12 5v14M5 12h14" />
                      </svg>
                    </span>
                  </summary>
                  <p className="mt-3 max-w-[36rem] pr-10 text-[0.92rem] leading-relaxed text-[#9E9EA8]">
                    {item.a}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/[0.07] px-6 py-8 sm:px-10 lg:px-16">
        <div className="mx-auto flex max-w-[1600px] flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <Logo tone="light" />
          <p className="text-[0.82rem] text-[#8A8A94]">
            Made for people who&rsquo;d rather meet than scroll.
          </p>
          <p className="text-[0.82rem] text-[#8A8A94]">
            Adults 18+ · Google Verified
          </p>
        </div>
      </footer>

      <Modal
        open={signInOpen}
        onClose={() => setSignInOpen(false)}
        className="max-w-md"
        labelledBy="signin-title"
      >
        <span className="grid size-12 place-items-center rounded-2xl bg-ember-soft text-ember-deep">
          <HeartMark className="size-6" />
        </span>
        <h2
          id="signin-title"
          className="mt-5 text-[1.6rem] font-extrabold tracking-[-0.03em] text-ink"
        >
          Google Sign In & Account Setup
        </h2>
        <p className="mt-2 text-[0.95rem] leading-relaxed text-ink-soft">
          Sign in securely with Google to set up your account and start matching with new people.
        </p>
        <div className="mt-6 flex flex-col gap-3">
          <button
            type="button"
            onClick={() => startLogin()}
            className="flex h-12 w-full items-center justify-center gap-3 rounded-full bg-ink text-white font-semibold shadow-soft transition-colors hover:bg-ink/90"
          >
            <svg className="size-5" viewBox="0 0 24 24">
              <path
                fill="currentColor"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="currentColor"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="currentColor"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
              />
              <path
                fill="currentColor"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
              />
            </svg>
            Sign In with Google
          </button>
          <EmberButton
            variant="ghost"
            onClick={() => setSignInOpen(false)}
            className="w-full"
          >
            Cancel
          </EmberButton>
        </div>
        <p className="mt-4 flex items-center gap-1.5 text-[0.72rem] text-ink-soft/80">
          <Camera className="size-3.5" aria-hidden="true" />
          Camera stays off until you&rsquo;re in a call.
        </p>
      </Modal>
    </div>
  );
}
