import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  MessageCircle,
  Video,
  X,
} from "lucide-react";
import {
  GENDER_LABELS,
  INTERESTS,
  LOOKING_LABELS,
  MAX_INTERESTS,
  MIN_INTERESTS,
  type Gender,
  type LookingFor,
  type Mode,
  type Profile,
} from "@shared/realtime";
import { cn } from "@/lib/utils";
import {
  Avatar,
  Chip,
  EmberButton,
  Field,
  Logo,
  inputClass,
} from "./primitives";

const STEPS = ["The basics", "What lights you up", "Your vibe"];

export default function Onboarding({
  initial,
  initialMode = "video",
  editing = false,
  onComplete,
  onCancel,
}: {
  initial?: Profile | null;
  initialMode?: Mode;
  editing?: boolean;
  onComplete: (profile: Profile, mode: Mode) => void;
  onCancel?: () => void;
}) {
  const [step, setStep] = useState(0);
  const [name, setName] = useState(initial?.name ?? "");
  const [age, setAge] = useState(initial?.age ? String(initial.age) : "");
  const [gender, setGender] = useState<Gender>(initial?.gender ?? "woman");
  const [lookingFor, setLookingFor] = useState<LookingFor>(
    initial?.lookingFor ?? "everyone"
  );
  const [interests, setInterests] = useState<string[]>(
    initial?.interests ?? []
  );
  const [bio, setBio] = useState(initial?.bio ?? "");
  const [mode, setMode] = useState<Mode>(initialMode);
  const [error, setError] = useState<string | null>(null);

  const previewName = name.trim() || "?";

  const progress = useMemo(() => ((step + 1) / STEPS.length) * 100, [step]);

  const toggleInterest = (interest: string) => {
    setError(null);
    setInterests(prev => {
      if (prev.includes(interest)) return prev.filter(i => i !== interest);
      if (prev.length >= MAX_INTERESTS) return prev;
      return [...prev, interest];
    });
  };

  const validate = (): boolean => {
    if (step === 0) {
      const n = name.trim();
      if (n.length < 1) {
        setError("We need something to call you.");
        return false;
      }
      const years = Number(age);
      if (!Number.isFinite(years) || years < 18 || years > 99) {
        setError("Yikki is for adults 18 and over. Please enter a valid age.");
        return false;
      }
    }
    if (step === 1 && interests.length < MIN_INTERESTS) {
      setError(
        `Pick at least ${MIN_INTERESTS} interests so we can find your people.`
      );
      return false;
    }
    return true;
  };

  const next = () => {
    setError(null);
    if (!validate()) return;
    if (step < STEPS.length - 1) {
      setStep(step + 1);
      return;
    }
    onComplete(
      {
        name: name.trim().slice(0, 24),
        age: Number(age),
        gender,
        lookingFor,
        bio: bio.trim().slice(0, 160),
        interests,
      },
      mode
    );
  };

  const back = () => {
    setError(null);
    if (step === 0) onCancel?.();
    else setStep(step - 1);
  };

  return (
    <div className="relative min-h-screen overflow-hidden">
      <div
        className="pointer-events-none absolute inset-0 -z-10"
        aria-hidden="true"
      >
        <div className="absolute -right-40 -top-40 size-[36rem] rounded-full bg-peach/40 blur-[100px]" />
        <div className="absolute -left-40 bottom-0 size-[32rem] rounded-full bg-ember-soft/70 blur-[100px]" />
      </div>

      <header className="container flex h-20 items-center justify-between">
        <Logo />
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-[0.85rem] font-semibold text-ink-soft transition-colors hover:text-ink"
        >
          <X className="size-4" />
          {editing ? "Close" : "Not now"}
        </button>
      </header>

      <main className="container pb-16">
        <div className="mx-auto max-w-[46rem]">
          <div className="mb-6 flex items-center gap-3">
            <span className="text-[0.68rem] font-bold uppercase tracking-[0.2em] text-ink-soft">
              {editing ? "Edit profile" : "Set up your profile"}
            </span>
            <span className="h-px flex-1 bg-line" />
            <span className="text-[0.72rem] font-semibold tabular-nums text-ink-soft">
              {step + 1} / {STEPS.length}
            </span>
          </div>

          <div className="mb-8 flex gap-1.5" aria-hidden="true">
            {STEPS.map((_, i) => (
              <span
                key={i}
                className={cn(
                  "h-1.5 flex-1 rounded-full transition-colors duration-500",
                  i <= step ? "bg-ember" : "bg-line"
                )}
              />
            ))}
          </div>

          <div className="rounded-[2rem] border border-line bg-paper p-6 shadow-lift sm:p-10">
            <div
              key={step}
              className="animate-in fade-in-0 slide-in-from-bottom-2 duration-300"
            >
              {step === 0 && (
                <div>
                  <div className="flex items-center gap-4">
                    <Avatar name={previewName} size="lg" />
                    <div>
                      <h1 className="text-[clamp(1.8rem,4vw,2.5rem)] font-extrabold leading-tight">
                        First, the basics.
                      </h1>
                      <p className="mt-1 text-[0.9rem] text-ink-soft">
                        Just enough for a stranger to say hello.
                      </p>
                    </div>
                  </div>

                  <div className="mt-8 grid gap-5 sm:grid-cols-[1.4fr_0.6fr]">
                    <Field label="Your name">
                      <input
                        className={inputClass}
                        value={name}
                        onChange={e => {
                          setName(e.target.value);
                          setError(null);
                        }}
                        placeholder="e.g. Ava"
                        maxLength={24}
                        autoFocus
                      />
                    </Field>
                    <Field label="Age">
                      <input
                        className={inputClass}
                        value={age}
                        onChange={e => {
                          setAge(
                            e.target.value.replace(/[^\d]/g, "").slice(0, 2)
                          );
                          setError(null);
                        }}
                        placeholder="27"
                        inputMode="numeric"
                      />
                    </Field>
                  </div>

                  <div className="mt-6">
                    <Field label="I am a">
                      <div className="flex flex-wrap gap-2">
                        {(Object.keys(GENDER_LABELS) as Gender[]).map(g => (
                          <Chip
                            key={g}
                            selected={gender === g}
                            onClick={() => setGender(g)}
                          >
                            {GENDER_LABELS[g]}
                          </Chip>
                        ))}
                      </div>
                    </Field>
                  </div>

                  <div className="mt-6">
                    <Field label="I'd like to meet">
                      <div className="flex flex-wrap gap-2">
                        {(Object.keys(LOOKING_LABELS) as LookingFor[]).map(
                          l => (
                            <Chip
                              key={l}
                              selected={lookingFor === l}
                              onClick={() => setLookingFor(l)}
                            >
                              {LOOKING_LABELS[l]}
                            </Chip>
                          )
                        )}
                      </div>
                    </Field>
                  </div>
                </div>
              )}

              {step === 1 && (
                <div>
                  <h1 className="text-[clamp(1.8rem,4vw,2.5rem)] font-extrabold leading-tight">
                    What lights you up?
                  </h1>
                  <p className="mt-1 max-w-md text-[0.9rem] text-ink-soft">
                    We use these to find people you'll actually have something
                    to talk about with.
                  </p>

                  <div className="mt-5 flex items-center justify-between">
                    <span className="text-[0.75rem] font-semibold uppercase tracking-[0.14em] text-ink-soft">
                      Pick {MIN_INTERESTS}–{MAX_INTERESTS}
                    </span>
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-1 text-[0.72rem] font-bold tabular-nums",
                        interests.length >= MIN_INTERESTS
                          ? "bg-ember-soft text-ember-deep"
                          : "bg-sand text-ink-soft"
                      )}
                    >
                      {interests.length} picked
                    </span>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    {INTERESTS.map(interest => (
                      <Chip
                        key={interest}
                        selected={interests.includes(interest)}
                        onClick={() => toggleInterest(interest)}
                      >
                        {interests.includes(interest) && (
                          <Check className="size-3.5" />
                        )}
                        {interest}
                      </Chip>
                    ))}
                  </div>
                </div>
              )}

              {step === 2 && (
                <div>
                  <h1 className="text-[clamp(1.8rem,4vw,2.5rem)] font-extrabold leading-tight">
                    One line about you.
                  </h1>
                  <p className="mt-1 text-[0.9rem] text-ink-soft">
                    Optional, but it gives the other person an opening.
                  </p>

                  <Field
                    label="Your bio"
                    hint={`${bio.length}/160`}
                    className="mt-7"
                  >
                    <textarea
                      className={cn(inputClass, "min-h-[6.5rem] resize-none")}
                      value={bio}
                      onChange={e => setBio(e.target.value.slice(0, 160))}
                      placeholder="Night owl, ramen hunter, will absolutely argue about films."
                      maxLength={160}
                    />
                  </Field>

                  <div className="mt-7">
                    <Field label="How do you want to meet?">
                      <div className="grid gap-3 sm:grid-cols-2">
                        {(
                          [
                            {
                              value: "video",
                              icon: Video,
                              title: "Video call",
                              body: "See each other, chat alongside.",
                            },
                            {
                              value: "text",
                              icon: MessageCircle,
                              title: "Text only",
                              body: "No camera. Just conversation.",
                            },
                          ] as const
                        ).map(option => (
                          <button
                            key={option.value}
                            type="button"
                            onClick={() => setMode(option.value)}
                            className={cn(
                              "flex items-start gap-3 rounded-2xl border p-4 text-left transition-all duration-200",
                              mode === option.value
                                ? "border-ember bg-ember-soft/60 shadow-[0_10px_30px_-20px_rgba(232,112,90,0.9)]"
                                : "border-line bg-paper hover:border-peach"
                            )}
                          >
                            <span
                              className={cn(
                                "grid size-10 shrink-0 place-items-center rounded-xl",
                                mode === option.value
                                  ? "bg-ember text-[#FFF8F3]"
                                  : "bg-sand text-ink-soft"
                              )}
                            >
                              <option.icon className="size-4.5" />
                            </span>
                            <span>
                              <span className="block text-[0.95rem] font-bold">
                                {option.title}
                              </span>
                              <span className="mt-0.5 block text-[0.78rem] leading-snug text-ink-soft">
                                {option.body}
                              </span>
                            </span>
                          </button>
                        ))}
                      </div>
                    </Field>
                  </div>

                  <div className="mt-7 rounded-2xl bg-cream/70 p-4">
                    <p className="text-[0.68rem] font-bold uppercase tracking-[0.16em] text-ink-soft">
                      You're all set
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <span className="text-[0.9rem] font-semibold">
                        {name.trim() || "You"}, {age || "—"}
                      </span>
                      {interests.slice(0, 4).map(i => (
                        <span
                          key={i}
                          className="rounded-full bg-paper px-2.5 py-1 text-[0.7rem] font-medium text-ink-soft"
                        >
                          {i}
                        </span>
                      ))}
                      {interests.length > 4 && (
                        <span className="text-[0.7rem] font-medium text-ink-soft">
                          +{interests.length - 4}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {error && (
              <p
                role="alert"
                className="mt-6 rounded-2xl bg-[#32131F] px-4 py-3 text-[0.85rem] font-medium text-[#FF9AAF]"
              >
                {error}
              </p>
            )}

            <div className="mt-8 flex items-center justify-between gap-3">
              <EmberButton
                variant="ghost"
                size="md"
                onClick={back}
                className="pl-3"
              >
                <ArrowLeft className="size-4" />
                {step === 0 ? (editing ? "Close" : "Back") : "Back"}
              </EmberButton>
              <EmberButton
                size="md"
                onClick={next}
                className="group min-w-[9rem]"
              >
                {step === STEPS.length - 1
                  ? editing
                    ? "Save profile"
                    : "Start meeting"
                  : "Continue"}
                <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-0.5" />
              </EmberButton>
            </div>
          </div>

          <p className="mt-5 text-center text-[0.75rem] text-ink-soft">
            {editing
              ? "Changes apply to your next match."
              : "No account, no photos. You can change this anytime."}
          </p>
        </div>
      </main>
    </div>
  );
}
