"use client";

import { useEffect, useRef, useState } from "react";
import {
  Timer,
  Keyboard,
  BookOpen,
  Target,
  Zap,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Trophy,
  Gauge,
  Sparkles,
  ShieldCheck,
  Save,
  Clock3,
} from "lucide-react";

import { useAuth } from "@/features/auth/hooks";
import Container from "@/components/layout/Container";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";

import {
  profileSpeed,
  scoreTyping,
  type TypingResult,
} from "@/lib/typing-test";

const PASSAGES = [
  "A good application begins with careful reading. Read the notification twice, note the last date, the fee and the documents you need, and keep scanned copies ready before you open the form. Many candidates lose a chance only because a photo was the wrong size or a certificate was missing. Fill each field slowly, check it again, and save a copy of the submitted form for later use.",

  "Preparing for an exam is a little like building a house. The base is the syllabus, the walls are the topics you finish each week, and the roof is regular revision. If you skip the base, nothing stands for long. Make a simple plan, study at the same hours every day, and test yourself with a short quiz on Sunday so that weak areas show up early.",

  "Government offices run on clear records. A clerk who types quickly and accurately saves time for the whole department, because a letter that is correct the first time does not need to be written again. Practise with full sentences, keep your wrists relaxed, look at the screen instead of the keys, and aim for steady speed before you try to go faster.",

  "The railway timetable is printed twice a year and read by millions of people. Behind each line of numbers there is a team that checks every arrival and departure so that trains do not meet on the same track. Work like this needs patience and attention to detail, which is why recruitment tests often include typing and data entry tasks.",
];

const DURATIONS = [
  { value: "60", label: "1 minute" },
  { value: "120", label: "2 minutes" },
  { value: "180", label: "3 minutes" },
  { value: "300", label: "5 minutes" },
];

export default function TypingTestPage() {
  const { user, isLoggedIn } = useAuth();

  const [pi, setPi] = useState(0);
  const [length, setLength] = useState("60");

  const [typed, setTyped] = useState("");
  const [left, setLeft] = useState(60);

  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<TypingResult | null>(null);

  const [saved, setSaved] = useState("");
  const [saving, setSaving] = useState(false);

  const startedAt = useRef(0);
  const typedRef = useRef("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const passage = PASSAGES[pi];

  typedRef.current = typed;

  const finish = (text: string) => {
    if (result) return;

    const secs = Math.min(
      Number(length),
      Math.max(1, (Date.now() - startedAt.current) / 1000),
    );

    setRunning(false);
    setResult(scoreTyping(passage, text, secs));
  };

  useEffect(() => {
    if (!running) return;

    const id = window.setInterval(() => {
      const remaining =
        Number(length) - Math.floor((Date.now() - startedAt.current) / 1000);

      setLeft(Math.max(0, remaining));

      if (remaining <= 0) {
        window.clearInterval(id);
        finish(typedRef.current);
      }
    }, 250);

    return () => window.clearInterval(id);
  }, [running]); // eslint-disable-line react-hooks/exhaustive-deps

  const onChange = (value: string) => {
    if (result) return;

    if (!running) {
      startedAt.current = Date.now();
      setRunning(true);
    }

    setTyped(value);

    if (value.length >= passage.length) {
      finish(value);
    }
  };

  const reset = (next?: number) => {
    setTyped("");
    typedRef.current = "";

    setResult(null);
    setRunning(false);

    setLeft(Number(length));
    setSaved("");
    setSaving(false);

    if (next !== undefined) {
      setPi(next);
    }
  };

  const save = async () => {
    if (!user?.id || !result || saving) return;

    setSaving(true);
    setSaved("");

    try {
      const res = await fetch("/api/users/" + user.id + "/profile", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          typingEnglishWpm: profileSpeed(result.netWpm),
        }),
      });

      setSaved(
        res.ok
          ? "Saved to your profile. Job matching now uses " +
              profileSpeed(result.netWpm) +
              " WPM."
          : "Could not save. Add it from your profile page instead.",
      );
    } catch {
      setSaved("Network error. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const progress = Math.min(100, (typed.length / passage.length) * 100);

  const accuracy =
    result?.accuracy ??
    (typed.length
      ? Math.round(
          (typed.split("").filter((c, i) => c === passage[i]).length /
            typed.length) *
            100,
        )
      : 100);

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remaining = seconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(remaining).padStart(2, "0")}`;
  };

  const field =
    "w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-3 text-sm text-neutral-900 outline-none transition focus:border-primary-500 focus:ring-2 focus:ring-primary-100";

  const label = "mb-1.5 block text-xs font-semibold text-neutral-600";

  return (
    <Container width="default" className="py-7 sm:py-10 max-w-7xl">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Hero */}
        <section className="relative overflow-hidden rounded-2xl border border-primary-100 bg-gradient-to-br from-primary-50 via-white to-neutral-0 p-6 sm:p-9">
          <div className="relative z-10 max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-primary-100 bg-white px-3 py-1.5 text-2xs font-bold tracking-wide text-primary-700">
              <Sparkles size={13} />
              FREE TYPING PRACTICE
            </span>

            <h1 className="mt-5 text-2xl font-bold tracking-tight text-neutral-900 sm:text-3xl">
              English Typing Speed Test
            </h1>

            <p className="mt-3 max-w-xl text-sm leading-6 text-neutral-600 sm:text-base">
              Improve your typing speed and accuracy with realistic passages
              designed for government recruitment exams and computer skill
              tests.
            </p>

            <div className="mt-6 flex flex-wrap gap-4">
              <div className="flex items-center gap-2 text-xs font-medium text-neutral-600">
                <Timer size={16} className="text-primary-600" />
                Timed practice
              </div>

              <div className="flex items-center gap-2 text-xs font-medium text-neutral-600">
                <Target size={16} className="text-accent-green" />
                Accuracy tracking
              </div>

              <div className="flex items-center gap-2 text-xs font-medium text-neutral-600">
                <Gauge size={16} className="text-accent-purple" />
                WPM calculation
              </div>
            </div>
          </div>

          <div className="pointer-events-none absolute -right-12 -top-16 hidden h-64 w-64 rounded-full border-[35px] border-primary-100/60 sm:block" />

          <div className="pointer-events-none absolute -bottom-20 right-20 hidden h-48 w-48 rounded-full bg-primary-100/50 blur-2xl sm:block" />
        </section>

        {/* Test settings */}
        <section className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-[var(--shadow-card)] sm:p-6">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
              <Keyboard size={20} />
            </div>

            <div>
              <h2 className="text-base font-bold text-neutral-900">
                Test configuration
              </h2>

              <p className="mt-0.5 text-xs text-neutral-500">
                Choose your preferred duration and passage.
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={label}>
                <span className="inline-flex items-center gap-2">
                  <Clock3 size={14} />
                  Test duration
                </span>
              </label>

              <Select
                value={length}
                disabled={running}
                onChange={(v) => {
                  setLength(v);
                  setLeft(Number(v));
                  reset();
                }}
                options={DURATIONS}
              />
            </div>

            <div>
              <label className={label}>
                <span className="inline-flex items-center gap-2">
                  <BookOpen size={14} />
                  Typing passage
                </span>
              </label>

              <Select
                value={String(pi)}
                disabled={running}
                onChange={(v) => reset(Number(v))}
                options={PASSAGES.map((_, i) => ({
                  value: String(i),
                  label: "Passage " + (i + 1),
                }))}
              />
            </div>
          </div>
        </section>

        {/* Live statistics */}
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-neutral-200 bg-white p-4">
            <div className="flex items-center gap-2 text-neutral-500">
              <Timer size={16} />
              <span className="text-xs font-medium">Time left</span>
            </div>

            <p
              className={`mt-2 text-2xl font-bold tabular-nums ${
                left <= 10 && running ? "text-danger" : "text-neutral-900"
              }`}
            >
              {formatTime(left)}
            </p>
          </div>

          <div className="rounded-xl border border-neutral-200 bg-white p-4">
            <div className="flex items-center gap-2 text-neutral-500">
              <Keyboard size={16} />
              <span className="text-xs font-medium">Characters</span>
            </div>

            <p className="mt-2 text-2xl font-bold tabular-nums text-neutral-900">
              {typed.length}
            </p>
          </div>

          <div className="rounded-xl border border-neutral-200 bg-white p-4">
            <div className="flex items-center gap-2 text-neutral-500">
              <Target size={16} />
              <span className="text-xs font-medium">Accuracy</span>
            </div>

            <p className="mt-2 text-2xl font-bold tabular-nums text-neutral-900">
              {accuracy}%
            </p>
          </div>

          <div className="rounded-xl border border-neutral-200 bg-white p-4">
            <div className="flex items-center gap-2 text-neutral-500">
              <Gauge size={16} />
              <span className="text-xs font-medium">Progress</span>
            </div>

            <p className="mt-2 text-2xl font-bold tabular-nums text-neutral-900">
              {Math.round(progress)}%
            </p>
          </div>
        </section>

        {/* Typing workspace */}
        <section className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-[var(--shadow-card)]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 p-4 sm:px-6">
            <div>
              <h2 className="text-base font-bold text-neutral-900">
                Typing workspace
              </h2>

              <p className="mt-1 text-xs text-neutral-500">
                Type the passage exactly as displayed below.
              </p>
            </div>

            <span
              className={`rounded-full px-3 py-1.5 text-2xs font-semibold ${
                result
                  ? "bg-green-50 text-accent-green"
                  : running
                    ? "bg-primary-50 text-primary-700"
                    : "bg-neutral-100 text-neutral-600"
              }`}
            >
              {result
                ? "Completed"
                : running
                  ? "Test in progress"
                  : "Ready to start"}
            </span>
          </div>

          <div className="p-4 sm:p-6">
            {/* Progress bar */}
            <div className="mb-5">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold text-neutral-600">
                  Typing progress
                </span>

                <span className="text-xs font-bold tabular-nums text-primary-700">
                  {typed.length}/{passage.length}
                </span>
              </div>

              <div className="h-2 overflow-hidden rounded-full bg-neutral-100">
                <div
                  className="h-full rounded-full bg-primary-600 transition-all duration-200"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>

            {/* Passage */}
            <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4 sm:p-5">
              <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-neutral-500">
                <BookOpen size={15} />
                REFERENCE PASSAGE
              </div>

              <p
                className="select-none whitespace-pre-wrap text-sm leading-8 tracking-wide text-neutral-800 sm:text-base"
                aria-label="Passage to type"
              >
                {passage.split("").map((c, i) => {
                  const isTyped = i < typed.length;
                  const isCorrect = typed[i] === c;

                  return (
                    <span
                      key={i}
                      className={
                        isTyped
                          ? isCorrect
                            ? "rounded-sm bg-green-100 text-green-800"
                            : "rounded-sm bg-red-100 text-red-700"
                          : i === typed.length
                            ? "border-b-2 border-primary-600"
                            : ""
                      }
                    >
                      {c}
                    </span>
                  );
                })}
              </p>
            </div>

            {/* Typing input */}
            <div className="mt-5">
              <div className="mb-2 flex items-center justify-between gap-2">
                <label
                  htmlFor="typing-input"
                  className="text-xs font-semibold text-neutral-700"
                >
                  Your typing area
                </label>

                <span className="text-2xs text-neutral-500">
                  Paste disabled
                </span>
              </div>

              <textarea
                ref={textareaRef}
                id="typing-input"
                value={typed}
                onChange={(e) => onChange(e.target.value)}
                onPaste={(e) => e.preventDefault()}
                disabled={!!result}
                rows={6}
                spellCheck={false}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                aria-label="Type the passage here"
                placeholder="Click here and start typing the passage..."
                className="w-full resize-y rounded-xl border border-neutral-200 bg-white p-4 text-sm leading-7 text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 disabled:bg-neutral-50 sm:text-base"
              />

              <p className="mt-2 text-2xs leading-5 text-neutral-500">
                The timer starts automatically when you type your first
                character. Match the reference passage as accurately as
                possible.
              </p>
            </div>

            {/* Workspace actions */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  reset();
                  textareaRef.current?.focus();
                }}
              >
                <RotateCcw size={15} className="mr-2 inline" />
                Start again
              </Button>

              <span className="text-xs text-neutral-500">
                {running
                  ? "Keep typing. You are doing great!"
                  : result
                    ? "Test completed."
                    : "Ready when you are."}
              </span>
            </div>
          </div>
        </section>

        {/* Results */}
        {result && (
          <section
            className="overflow-hidden rounded-2xl border border-accent-green/30 bg-white shadow-[var(--shadow-card)]"
            aria-live="polite"
          >
            <div className="flex items-center gap-3 border-b border-accent-green/20 bg-green-50/60 p-5 sm:px-6">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white text-accent-green shadow-sm">
                <Trophy size={24} />
              </div>

              <div>
                <h2 className="text-base font-bold text-neutral-900">
                  Your typing result
                </h2>

                <p className="mt-1 text-xs text-neutral-600">
                  Great effort! Here is your performance summary.
                </p>
              </div>
            </div>

            <div className="p-5 sm:p-6">
              {/* Main speed */}
              <div className="rounded-2xl bg-gradient-to-br from-primary-50 to-white p-6 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-white text-primary-600 shadow-sm">
                  <Zap size={23} />
                </div>

                <p className="mt-3 text-xs font-semibold uppercase tracking-wider text-neutral-500">
                  Net typing speed
                </p>

                <p className="mt-1 text-5xl font-bold tracking-tight text-primary-700 tabular-nums">
                  {result.netWpm}
                </p>

                <p className="mt-1 text-sm font-semibold text-neutral-600">
                  Words per minute
                </p>
              </div>

              {/* Performance cards */}
              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  {
                    label: "Gross speed",
                    value: result.grossWpm + " WPM",
                    Icon: Gauge,
                    color: "text-primary-600",
                  },
                  {
                    label: "Accuracy",
                    value: result.accuracy + "%",
                    Icon: Target,
                    color: "text-accent-green",
                  },
                  {
                    label: "Mistakes",
                    value: String(result.errors),
                    Icon: AlertCircle,
                    color: "text-accent-orange",
                  },
                  {
                    label: "Characters",
                    value: String(typed.length),
                    Icon: Keyboard,
                    color: "text-accent-purple",
                  },
                ].map(({ label, value, Icon, color }) => (
                  <div
                    key={label}
                    className="rounded-xl border border-neutral-200 bg-white p-4 text-center"
                  >
                    <Icon size={20} className={`mx-auto ${color}`} />

                    <p className="mt-3 text-2xl font-bold tabular-nums text-neutral-900">
                      {value}
                    </p>

                    <p className="mt-1 text-2xs font-medium text-neutral-500">
                      {label}
                    </p>
                  </div>
                ))}
              </div>

              {/* Feedback */}
              <div className="mt-5 rounded-xl border border-neutral-200 bg-neutral-50 p-4">
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 text-primary-600">
                    <Sparkles size={18} />
                  </div>

                  <div>
                    <p className="text-sm font-bold text-neutral-800">
                      Keep improving
                    </p>

                    <p className="mt-1 text-xs leading-5 text-neutral-600">
                      {result.accuracy >= 95
                        ? "Excellent accuracy! Maintain this precision while gradually increasing your typing speed."
                        : result.accuracy >= 85
                          ? "Good progress. Focus on reducing mistakes before trying to increase your speed."
                          : "Keep practising slowly and focus on typing each word correctly. Accuracy is important in recruitment typing tests."}
                    </p>
                  </div>
                </div>
              </div>

              <p className="mt-4 text-xs leading-5 text-neutral-500">
                This is an estimate based on the selected passage and duration.
                Each recruitment examination may use different rules for
                calculating typing speed and errors. Always check the official
                notification.
              </p>

              {/* Save profile */}
              {isLoggedIn && (
                <div className="mt-5 rounded-xl border border-primary-100 bg-primary-50/50 p-4">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-primary-600">
                      <Save size={19} />
                    </div>

                    <div className="flex-1">
                      <p className="text-sm font-bold text-neutral-900">
                        Save your typing speed
                      </p>

                      <p className="mt-1 text-xs leading-5 text-neutral-600">
                        Add {profileSpeed(result.netWpm)} WPM to your profile so
                        job matching can use your typing speed.
                      </p>
                    </div>
                  </div>

                  <div className="mt-4">
                    <Button
                      type="button"
                      variant="primary"
                      disabled={saving}
                      onClick={save}
                    >
                      {saving ? "Saving..." : "Save typing speed to profile"}
                    </Button>
                  </div>

                  {saved && (
                    <p
                      role="status"
                      className="mt-3 text-xs font-medium text-neutral-700"
                    >
                      {saved}
                    </p>
                  )}
                </div>
              )}

              {!isLoggedIn && (
                <div className="mt-5 rounded-xl border border-neutral-200 bg-neutral-50 p-4">
                  <div className="flex items-start gap-3">
                    <ShieldCheck
                      size={19}
                      className="mt-0.5 shrink-0 text-primary-600"
                    />

                    <p className="text-xs leading-5 text-neutral-600">
                      Log in to save your typing speed to your profile, so jobs
                      that require typing skills can check your recorded speed.
                    </p>
                  </div>
                </div>
              )}

              {/* Try again */}
              <div className="mt-6 flex flex-wrap gap-3">
                <Button
                  type="button"
                  variant="primary"
                  onClick={() => {
                    reset();
                    textareaRef.current?.focus();
                  }}
                >
                  <RotateCcw size={15} className="mr-2 inline" />
                  Try again
                </Button>

                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    const next = (pi + 1) % PASSAGES.length;
                    reset(next);
                  }}
                >
                  <BookOpen size={15} className="mr-2 inline" />
                  Next passage
                </Button>
              </div>
            </div>
          </section>
        )}

        {/* Footer information */}
        <div className="flex items-start gap-3 rounded-xl border border-neutral-200 bg-neutral-50 p-4">
          <ShieldCheck
            size={19}
            className="mt-0.5 shrink-0 text-accent-green"
          />

          <div>
            <p className="text-xs font-bold text-neutral-800">
              Practice regularly
            </p>

            <p className="mt-1 text-xs leading-5 text-neutral-500">
              Regular typing practice helps improve speed, accuracy and
              confidence for government recruitment examinations and computer
              proficiency tests.
            </p>
          </div>
        </div>
      </div>
    </Container>
  );
}
