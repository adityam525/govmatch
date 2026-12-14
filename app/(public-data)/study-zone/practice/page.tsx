"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  Crown,
  BookOpen,
  ClipboardList,
  Clock3,
  Search,
  SlidersHorizontal,
  Sparkles,
  CheckCircle2,
  LockKeyhole,
} from "lucide-react";

import { useAuth } from "@/features/auth/hooks";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import MixInputs from "@/components/qb/MixInputs";
import { DEFAULT_MIX, type Mix } from "@/lib/qb/mix";

interface Topic {
  id: string;
  name: string;
  templates: number;
}

interface Chapter {
  id: string;
  name: string;
  topics: Topic[];
}

interface Subject {
  id: string;
  name: string;
  chapters: Chapter[];
}

interface Exam {
  id: string;
  name: string;
  stage: string | null;
  topicIds: string[];
}

interface Usage {
  premium: boolean;
  used: number;
  limit: number | null;
  maxQuestions: number;
}

const field =
  "w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-3 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 hover:border-neutral-400 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 disabled:cursor-not-allowed disabled:bg-neutral-50";

const label = "mb-1.5 block text-xs font-semibold text-neutral-600";

export default function PracticePage() {
  const router = useRouter();

  const { user, isLoggedIn, loading: authLoading } = useAuth();

  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [usage, setUsage] = useState<Usage | null>(null);

  const [examId, setExamId] = useState("");
  const [picked, setPicked] = useState<Set<string>>(new Set());

  const [count, setCount] = useState("10");
  const [mix, setMix] = useState<Mix>({ ...DEFAULT_MIX });

  const [minutes, setMinutes] = useState("");
  const [marks, setMarks] = useState("1");
  const [negative, setNegative] = useState("0.25");

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // Load subjects, chapters, topics and exams.
  useEffect(() => {
    fetch("/api/qb/taxonomy")
      .then((r) => r.json())
      .then((d) => {
        setSubjects(d.subjects ?? []);
        setExams(d.exams ?? []);
      })
      .catch(() => {
        setError("Could not load the topics.");
      });
  }, []);

  // Load user practice usage.
  useEffect(() => {
    if (!user?.id) return;

    fetch("/api/users/" + user.id + "/practice")
      .then((r) => (r.ok ? r.json() : null))
      .then(setUsage)
      .catch(() => {});
  }, [user?.id]);

  // Available topics.
  const available = useMemo(
    () =>
      new Set(
        subjects.flatMap((s) =>
          s.chapters.flatMap((c) =>
            c.topics.filter((t) => t.templates > 0).map((t) => t.id),
          ),
        ),
      ),
    [subjects],
  );

  const chosenCount = [...picked].filter((id) => available.has(id)).length;

  const premium = !!usage?.premium;
  const maxQ = usage?.maxQuestions ?? 10;

  const left =
    usage && usage.limit !== null
      ? Math.max(0, usage.limit - usage.used)
      : null;

  // Select exam and automatically select its available topics.
  const pickExam = (id: string) => {
    setExamId(id);

    const exam = exams.find((e) => e.id === id);

    setPicked(
      new Set(exam ? exam.topicIds.filter((t) => available.has(t)) : []),
    );
  };

  // Toggle individual topic.
  const toggle = (id: string) => {
    setPicked((p) => {
      const n = new Set(p);

      if (n.has(id)) {
        n.delete(id);
      } else {
        n.add(id);
      }

      return n;
    });
  };

  // Select or deselect all available topics in a chapter.
  const toggleChapter = (c: Chapter) => {
    setPicked((p) => {
      const ids = c.topics.filter((t) => t.templates > 0).map((t) => t.id);

      const n = new Set(p);
      const all = ids.every((id) => n.has(id));

      ids.forEach((id) => {
        if (all) n.delete(id);
        else n.add(id);
      });

      return n;
    });
  };

  // Create practice test.
  const start = async () => {
    if (!user?.id) return;

    setBusy(true);
    setError("");

    try {
      try {
        await document.documentElement.requestFullscreen?.();
      } catch {
        // Exam still works without fullscreen.
      }

      const res = await fetch("/api/users/" + user.id + "/practice", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          examId,
          topicIds: [...picked].filter((id) => available.has(id)),
          count,
          mix,
          durationMinutes: minutes,
          marks,
          negativeMarks: negative,
        }),
      });

      const d = await res.json().catch(() => ({}));

      if (!res.ok) {
        if (document.fullscreenElement) {
          await document.exitFullscreen().catch(() => {});
        }

        setError(d.message ?? "Could not create the set.");
        return;
      }

      router.push("/exam/run/" + d.attemptId + "?from=practice");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  // Authentication loading.
  if (authLoading) {
    return (
      <div className="mx-auto flex min-h-[50vh] max-w-4xl items-center justify-center px-6">
        <div className="text-center">
          <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-primary-100 border-t-primary-600" />

          <p className="mt-3 text-sm font-medium text-neutral-500">
            Preparing your practice workspace...
          </p>
        </div>
      </div>
    );
  }

  // Login required.
  if (!isLoggedIn) {
    return (
      <div className="page-x mx-auto flex min-h-[60vh] max-w-xl items-center justify-center py-12">
        <div className="w-full rounded-2xl border border-neutral-200 bg-white p-8 text-center shadow-[var(--shadow-card)]">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-50 text-primary-600">
            <BookOpen size={28} />
          </div>

          <h1 className="mt-5 text-2xl font-bold tracking-tight text-neutral-900">
            Practice by topic
          </h1>

          <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-neutral-500">
            Sign in to create personalized practice sets from our question bank
            and improve your exam preparation.
          </p>

          <Link
            href="/login"
            className="mt-6 inline-flex items-center justify-center rounded-xl bg-primary-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-primary-700"
          >
            Log in to continue
          </Link>
        </div>
      </div>
    );
  }

  return (
    <main className="page-x mx-auto w-full max-w-7xl space-y-6 py-6 sm:py-10">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-2xl border border-primary-100 bg-gradient-to-br from-primary-50 via-white to-neutral-0 px-5 py-8 sm:px-8 sm:py-10">
        <div className="relative z-10 max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-primary-100 bg-white px-3 py-1.5 text-2xs font-bold tracking-wide text-primary-700 shadow-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-accent-green" />
            PERSONALIZED LEARNING
          </span>

          <h1 className="mt-5 text-2xl font-bold tracking-tight text-neutral-900 sm:text-3xl">
            Practice your way.
            <span className="block text-primary-600">Master every topic.</span>
          </h1>

          <p className="mt-3 max-w-xl text-sm leading-6 text-neutral-600 sm:text-base">
            Choose your subjects, customize your test and practice with fresh
            questions every time. Learn at your own pace with detailed worked
            explanations.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <div className="rounded-xl border border-neutral-200 bg-white px-4 py-3 shadow-sm">
              <p className="text-lg font-bold text-neutral-900">
                {subjects.length}
              </p>
              <p className="text-2xs font-medium text-neutral-500">Subjects</p>
            </div>

            <div className="rounded-xl border border-neutral-200 bg-white px-4 py-3 shadow-sm">
              <p className="text-lg font-bold text-neutral-900">
                {available.size}
              </p>
              <p className="text-2xs font-medium text-neutral-500">
                Available topics
              </p>
            </div>

            <div className="rounded-xl border border-neutral-200 bg-white px-4 py-3 shadow-sm">
              <p className="text-lg font-bold text-neutral-900">{maxQ}</p>
              <p className="text-2xs font-medium text-neutral-500">
                Max questions
              </p>
            </div>
          </div>
        </div>

        {/* Decorative shapes */}
        <div className="pointer-events-none absolute -right-12 -top-16 hidden h-64 w-64 rounded-full border-[32px] border-primary-100/60 sm:block" />

        <div className="pointer-events-none absolute -bottom-20 right-28 hidden h-48 w-48 rounded-full bg-primary-100/50 blur-2xl sm:block" />
      </section>

      {/* Daily usage */}
      {left !== null && (
        <section
          role="status"
          className={`rounded-2xl border p-4 sm:p-5 ${
            left === 0
              ? "border-danger/20 bg-red-50"
              : left === 1
                ? "border-warning/30 bg-amber-50"
                : "border-primary-100 bg-primary-50"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-primary-600 shadow-sm">
                <Crown size={21} />
              </div>

              <div>
                <p className="text-sm font-bold text-neutral-900">
                  {left === 0
                    ? "Daily practice limit reached"
                    : "Your daily practice allowance"}
                </p>

                <p className="mt-1 text-xs text-neutral-600">
                  {left === 0
                    ? `You have used all ${usage?.limit} free practice sets today.`
                    : `${left} of ${usage?.limit} free practice sets remaining today.`}
                </p>
              </div>
            </div>

            {left === 0 && (
              <Link
                href="/pricing"
                className="inline-flex items-center rounded-lg bg-primary-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-primary-700"
              >
                Explore Premium
              </Link>
            )}
          </div>
        </section>
      )}

      {/* Exam syllabus */}
      <section className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-[var(--shadow-card)] sm:p-6">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
            <BookOpen size={20} />
          </div>

          <div>
            <h2 className="text-sm font-bold text-neutral-900">
              Choose exam syllabus
            </h2>
            <p className="mt-0.5 text-xs text-neutral-500">
              Quickly select topics based on a specific exam.
            </p>
          </div>
        </div>

        <Select
          value={examId}
          onChange={pickExam}
          options={[
            {
              value: "",
              label: "Choose topics myself",
            },
            ...exams.map((e) => ({
              value: e.id,
              label: e.name + (e.stage ? " - " + e.stage : ""),
            })),
          ]}
        />

        <p className="mt-2 text-xs text-neutral-500">
          Selecting an exam automatically selects its available topics. You can
          still customize your selection below.
        </p>
      </section>

      {/* Topic selection heading */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-neutral-900">
              Select your topics
            </h2>

            <p className="mt-1 text-sm text-neutral-500">
              Choose individual topics or select entire chapters.
            </p>
          </div>

          <span className="rounded-full bg-primary-50 px-3 py-1.5 text-xs font-bold text-primary-700">
            {chosenCount} selected
          </span>
        </div>

        {/* Subjects */}
        {subjects.map((s) => (
          <section
            key={s.id}
            className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-[var(--shadow-card)]"
          >
            {/* Subject heading */}
            <div className="flex items-center gap-3 border-b border-neutral-100 bg-neutral-50/70 px-5 py-4">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
                <BookOpen size={19} />
              </div>

              <div>
                <h3 className="text-sm font-bold text-neutral-900">{s.name}</h3>

                <p className="text-2xs text-neutral-500">
                  {
                    s.chapters.filter((c) =>
                      c.topics.some((t) => t.templates > 0),
                    ).length
                  }{" "}
                  chapters available
                </p>
              </div>
            </div>

            {/* Chapters */}
            <div className="grid gap-3 p-4 sm:grid-cols-2 sm:p-5">
              {s.chapters
                .filter((c) => c.topics.some((t) => t.templates > 0))
                .map((c) => {
                  const ids = c.topics
                    .filter((t) => t.templates > 0)
                    .map((t) => t.id);

                  const n = ids.filter((id) => picked.has(id)).length;

                  return (
                    <div
                      key={c.id}
                      className={`rounded-xl border p-4 transition-colors ${
                        n > 0
                          ? "border-primary-200 bg-primary-50/40"
                          : "border-neutral-200 bg-white hover:border-neutral-300"
                      }`}
                    >
                      {/* Chapter checkbox */}
                      <label className="flex cursor-pointer items-center gap-3">
                        <input
                          type="checkbox"
                          checked={n === ids.length}
                          ref={(el) => {
                            if (el) {
                              el.indeterminate = n > 0 && n < ids.length;
                            }
                          }}
                          onChange={() => toggleChapter(c)}
                          className="h-4 w-4 shrink-0 cursor-pointer accent-primary-600"
                        />

                        <span className="min-w-0 flex-1 text-sm font-semibold text-neutral-800">
                          {c.name}
                        </span>

                        <span className="shrink-0 rounded-md bg-neutral-100 px-2 py-1 text-2xs font-semibold text-neutral-500">
                          {n}/{ids.length}
                        </span>
                      </label>

                      {/* Individual topics */}
                      <div className="ml-7 mt-3 space-y-2 border-l-2 border-neutral-100 pl-3">
                        {c.topics
                          .filter((t) => t.templates > 0)
                          .map((t) => (
                            <label
                              key={t.id}
                              className="flex cursor-pointer items-start gap-2.5 rounded-lg py-1 text-xs text-neutral-600 transition-colors hover:text-primary-700"
                            >
                              <input
                                type="checkbox"
                                checked={picked.has(t.id)}
                                onChange={() => toggle(t.id)}
                                className="mt-0.5 h-3.5 w-3.5 shrink-0 cursor-pointer accent-primary-600"
                              />

                              <span className="flex-1 leading-5">{t.name}</span>

                              {picked.has(t.id) && (
                                <CheckCircle2
                                  size={14}
                                  className="shrink-0 text-primary-600"
                                />
                              )}
                            </label>
                          ))}
                      </div>
                    </div>
                  );
                })}
            </div>
          </section>
        ))}

        {/* Empty topic state */}
        {subjects.length > 0 && available.size === 0 && (
          <div className="rounded-2xl border border-dashed border-neutral-200 bg-neutral-50 px-5 py-12 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-white text-neutral-400 shadow-sm">
              <BookOpen size={23} />
            </div>

            <p className="mt-4 text-sm font-semibold text-neutral-800">
              No practice questions available
            </p>

            <p className="mt-1 text-xs text-neutral-500">
              Practice questions will appear here once published.
            </p>
          </div>
        )}
      </section>

      {/* Test settings */}
      <section className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-[var(--shadow-card)]">
        {/* Section heading */}
        <div className="border-b border-neutral-100 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
              <SlidersHorizontal size={20} />
            </div>

            <div>
              <h2 className="text-sm font-bold text-neutral-900">
                Configure your test
              </h2>

              <p className="mt-0.5 text-xs text-neutral-500">
                Set your preferred practice experience.
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-6 p-5 sm:p-6">
          {/* Question count */}
          <div className="max-w-sm">
            <label className={label}>Number of questions (up to {maxQ})</label>

            <input
              type="number"
              min={1}
              max={maxQ}
              value={count}
              onChange={(e) => setCount(e.target.value)}
              className={field}
            />

            <p className="mt-1.5 text-xs text-neutral-500">
              Choose how many questions you want in your practice set.
            </p>
          </div>

          {/* Premium customization */}
          <div className="overflow-hidden rounded-xl border border-neutral-200">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-100 bg-neutral-50 px-4 py-3">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-50 text-accent-amber">
                  <Crown size={18} />
                </div>

                <div>
                  <h3 className="text-sm font-bold text-neutral-900">
                    Advanced customization
                  </h3>

                  <p className="text-2xs text-neutral-500">
                    Personalize your test settings.
                  </p>
                </div>
              </div>

              {!premium && (
                <Link
                  href="/pricing"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-primary-50 px-3 py-2 text-xs font-semibold text-primary-700 transition hover:bg-primary-100"
                >
                  <LockKeyhole size={13} />
                  Upgrade to Premium
                </Link>
              )}

              {premium && (
                <span className="rounded-full bg-green-50 px-3 py-1.5 text-2xs font-bold text-accent-green">
                  PREMIUM ACTIVE
                </span>
              )}
            </div>

            <div className={`p-4 sm:p-5 ${premium ? "" : "opacity-60"}`}>
              <div className="mb-4">
                <p className="text-xs font-semibold text-neutral-700">
                  Question distribution
                </p>

                <p className="mt-1 text-xs text-neutral-500">
                  Customize the mix of questions in your test.
                </p>
              </div>

              <MixInputs value={mix} onChange={setMix} disabled={!premium} />

              {/* Advanced options */}
              <div className="mt-5 grid gap-4 sm:grid-cols-3">
                <div>
                  <label className={label}>Time (minutes)</label>

                  <input
                    type="number"
                    min={1}
                    max={300}
                    disabled={!premium}
                    placeholder="Suggested"
                    value={minutes}
                    onChange={(e) => setMinutes(e.target.value)}
                    className={field}
                  />

                  <p className="mt-1 text-2xs text-neutral-500">
                    Empty = suggested time
                  </p>
                </div>

                <div>
                  <label className={label}>Marks per question</label>

                  <input
                    type="number"
                    step="0.25"
                    min={0.25}
                    max={10}
                    disabled={!premium}
                    value={marks}
                    onChange={(e) => setMarks(e.target.value)}
                    className={field}
                  />
                </div>

                <div>
                  <label className={label}>Negative marks</label>

                  <input
                    type="number"
                    step="0.25"
                    min={0}
                    max={5}
                    disabled={!premium}
                    value={negative}
                    onChange={(e) => setNegative(e.target.value)}
                    className={field}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Sticky practice action */}
      <div className="sticky bottom-0 z-20 -mx-4 border-t border-neutral-200 bg-white/95 px-4 py-3 backdrop-blur-xl sm:-mx-6 sm:px-6">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
          {/* Selection summary */}
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
              <ClipboardList size={19} />
            </div>

            <div className="min-w-0">
              <p className="text-sm font-bold text-neutral-900">
                {chosenCount} {chosenCount === 1 ? "topic" : "topics"} selected
              </p>

              <p className="mt-0.5 text-xs text-neutral-500">
                {count || 0} questions in your practice set
              </p>
            </div>
          </div>

          {/* Start button */}
          <Button
            type="button"
            variant="primary"
            disabled={busy || chosenCount === 0 || left === 0}
            onClick={start}
          >
            {busy ? "Preparing..." : "Start practice"}
          </Button>
        </div>

        {/* Error message */}
        {error && (
          <p
            role="alert"
            className="mx-auto mt-2 max-w-5xl text-sm font-medium text-danger"
          >
            {error}
          </p>
        )}
      </div>
    </main>
  );
}
