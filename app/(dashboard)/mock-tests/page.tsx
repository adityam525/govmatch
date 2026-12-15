"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { LucideIcon } from "lucide-react";

import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  BookOpen,
  CircleAlert,
  ClipboardList,
  Clock3,
  Eye,
  FileUp,
  Minus,
  Play,
  RefreshCw,
  RotateCcw,
  Target,
  TrendingUp,
  Trophy,
} from "lucide-react";

import { useAuth } from "@/features/auth/hooks";

import {
  minutesTaken,
  percentOf,
  type HistoryItem,
  type Summary,
} from "@/lib/mock-analytics";

import type { RunningItem } from "@/lib/mock-history";

// ======================================================
// TYPES
// ======================================================

type PageData = {
  history: HistoryItem[];
  running: RunningItem[];
  summary: Summary | null;
};

type MetricCardProps = {
  label: string;
  value: string;
  hint: string;
  icon: LucideIcon;
  accent?: "primary" | "green" | "purple" | "orange";
};

type TrendProps = {
  points: Summary["trend"];
};

// ======================================================
// HELPERS
// ======================================================

function formatDate(iso: string): string {
  const date = new Date(iso);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
}

function clampPercentage(value: number | null): number {
  if (value === null || !Number.isFinite(value)) {
    return 0;
  }

  return Math.max(0, Math.min(100, value));
}

// ======================================================
// LOADING STATE
// ======================================================

function LoadingState() {
  return (
    <main className="min-h-screen bg-neutral-50">
      <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        <div className="animate-pulse space-y-5">
          <div className="h-8 w-52 rounded-lg bg-neutral-200" />

          <div className="h-4 w-80 max-w-full rounded bg-neutral-200" />

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="h-32 rounded-xl bg-neutral-200" />
            ))}
          </div>

          <div className="h-64 rounded-2xl bg-neutral-200" />

          <div className="h-56 rounded-2xl bg-neutral-200" />
        </div>

        <p className="sr-only" role="status">
          Loading your mock test dashboard.
        </p>
      </div>
    </main>
  );
}

// ======================================================
// ERROR STATE
// ======================================================

function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <main className="min-h-screen bg-neutral-50">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <section className="rounded-2xl border border-neutral-200 bg-neutral-0 p-6 shadow-[var(--shadow-card)]">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-neutral-100 text-danger">
            <CircleAlert size={24} />
          </div>

          <h1 className="mt-4 text-xl font-bold text-neutral-900">
            Unable to load your results
          </h1>

          <p className="mt-2 text-sm leading-6 text-neutral-600">{message}</p>

          <button
            type="button"
            onClick={onRetry}
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-primary-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
          >
            <RefreshCw size={16} />
            Try again
          </button>
        </section>
      </div>
    </main>
  );
}

// ======================================================
// EMPTY STATE
// ======================================================

function EmptyState() {
  return (
    <section className="rounded-2xl border border-neutral-200 bg-neutral-0 px-5 py-14 text-center shadow-[var(--shadow-card)]">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-50 text-primary-600">
        <ClipboardList size={30} />
      </div>

      <h2 className="mt-5 text-lg font-bold text-neutral-900">
        Your learning journey starts here
      </h2>

      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-neutral-500">
        You have not completed any mock tests yet. Take your first test to
        unlock your performance dashboard, score history and progress insights.
      </p>

      <Link
        href="/study-zone/mock-tests"
        className="mt-6 inline-flex items-center gap-2 rounded-lg bg-primary-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-primary-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
      >
        Explore mock tests
        <ArrowRight size={16} />
      </Link>
    </section>
  );
}

// ======================================================
// METRIC CARD
// ======================================================

function MetricCard({
  label,
  value,
  hint,
  icon: Icon,
  accent = "primary",
}: MetricCardProps) {
  const accentClasses = {
    primary: "bg-primary-50 text-primary-600",
    green: "bg-primary-50 text-success",
    purple: "bg-primary-50 text-accent-purple",
    orange: "bg-primary-50 text-accent-orange",
  };

  return (
    <article className="rounded-xl border border-neutral-200 bg-neutral-0 p-4 shadow-[var(--shadow-card)] sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-neutral-500">{label}</p>

        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${accentClasses[accent]}`}
        >
          <Icon size={19} />
        </div>
      </div>

      <p className="mt-4 text-2xl font-bold tracking-tight text-neutral-900">
        {value}
      </p>

      <p className="mt-1 text-xs text-neutral-500">{hint}</p>
    </article>
  );
}

// ======================================================
// TREND CHART
// ======================================================

function Trend({ points }: TrendProps) {
  if (points.length < 2) {
    return (
      <div className="flex min-h-44 flex-col items-center justify-center gap-3 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
          <TrendingUp size={25} />
        </div>

        <p className="text-sm font-medium text-neutral-600">
          Complete at least two tests to see your progress.
        </p>
      </div>
    );
  }

  const width = 600;
  const height = 180;
  const padding = 20;

  const x = (index: number) =>
    padding + (index * (width - padding * 2)) / (points.length - 1);

  const y = (percentage: number) =>
    height -
    padding -
    (clampPercentage(percentage) * (height - padding * 2)) / 100;

  const coordinates = points
    .map((point, index) => `${x(index)},${y(point.percent)}`)
    .join(" ");

  return (
    <div className="w-full">
      <div className="flex justify-between text-xs text-neutral-500">
        <span>0%</span>
        <span>50%</span>
        <span>100%</span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="mt-3 h-44 w-full overflow-visible"
        role="img"
        aria-label="Mock test score progress chart"
      >
        {[0, 50, 100].map((percentage) => (
          <line
            key={percentage}
            x1={padding}
            x2={width - padding}
            y1={y(percentage)}
            y2={y(percentage)}
            stroke="var(--color-neutral-200)"
            strokeDasharray="5 5"
            strokeWidth="1"
          />
        ))}

        <polyline
          fill="none"
          stroke="var(--color-primary-600)"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={coordinates}
        />

        {points.map((point, index) => (
          <circle
            key={point.id}
            cx={x(index)}
            cy={y(point.percent)}
            r="5"
            fill="var(--color-neutral-0)"
            stroke="var(--color-primary-600)"
            strokeWidth="3"
          >
            <title>
              {`${point.title}: ${point.percent}% on ${formatDate(point.date)}`}
            </title>
          </circle>
        ))}
      </svg>

      <div className="mt-2 flex justify-between gap-2 text-xs text-neutral-500">
        <span>{formatDate(points[0].date)}</span>
        <span>{formatDate(points[points.length - 1].date)}</span>
      </div>
    </div>
  );
}

// ======================================================
// MAIN PAGE COMPONENT
// ======================================================

export default function MyMockTestsPage() {
  const { user } = useAuth();

  const [data, setData] = useState<PageData | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [retry, setRetry] = useState(0);

  // ====================================================
  // FETCH MOCK TEST HISTORY
  // ====================================================

  useEffect(() => {
    if (!user?.id) {
      setLoading(false);
      setData(null);
      setError("");
      return;
    }

    let active = true;

    const controller = new AbortController();

    async function loadData() {
      setLoading(true);
      setError("");

      try {
        const response = await fetch(
          `/api/users/${encodeURIComponent(user?.id)}/mock-history`,
          {
            method: "GET",
            cache: "no-store",
            signal: controller.signal,
          },
        );

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result?.message || "Could not load your results.");
        }

        if (!active) return;

        if (
          !result ||
          !Array.isArray(result.history) ||
          !Array.isArray(result.running)
        ) {
          throw new Error("Invalid response received from the server.");
        }

        setData({
          history: result.history as HistoryItem[],
          running: result.running as RunningItem[],
          summary: (result.summary ?? null) as Summary | null,
        });
      } catch (err) {
        if (!active || controller.signal.aborted) {
          return;
        }

        setError(
          err instanceof Error ? err.message : "Could not load your results.",
        );
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadData();

    return () => {
      active = false;
      controller.abort();
    };
  }, [user?.id, retry]);

  // ====================================================
  // LOADING STATE
  // ====================================================

  if (loading) {
    return <LoadingState />;
  }

  // ====================================================
  // AUTHENTICATION STATE
  // ====================================================

  if (!user?.id) {
    return (
      <main className="min-h-screen bg-neutral-50">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <section className="rounded-2xl border border-neutral-200 bg-neutral-0 p-8 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
              <BookOpen size={24} />
            </div>

            <h1 className="mt-4 text-xl font-bold text-neutral-900">
              Sign in to view your mock tests
            </h1>

            <p className="mt-2 text-sm text-neutral-500">
              Please sign in to access your test history and performance.
            </p>
          </section>
        </div>
      </main>
    );
  }

  // ====================================================
  // ERROR STATE
  // ====================================================

  if (error) {
    return (
      <ErrorState
        message={error}
        onRetry={() => setRetry((value) => value + 1)}
      />
    );
  }

  // ====================================================
  // DATA STATE
  // ====================================================

  if (!data) {
    return null;
  }

  const { history, running, summary: summaryData } = data;

  // ====================================================
  // MAIN DASHBOARD JSX
  // PART 5 CONTINUES BELOW
  // ====================================================

  return (
    <main className="min-h-screen bg-neutral-50">
      <div className="mx-auto w-full max-w-6xl space-y-7 px-4 py-7 sm:px-6 sm:py-10">
        {/* PART 5 WILL START HERE */}
        {/* // ====================================================== // PAGE HEADER// ====================================================== */}
        <header className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <nav
              aria-label="Breadcrumb"
              className="mb-2 flex items-center gap-2 text-xs font-medium text-neutral-500"
            >
              <Link
                href="/study-zone"
                className="transition hover:text-primary-600"
              >
                Study zone
              </Link>

              <span aria-hidden="true">/</span>

              <span aria-current="page">My mock tests</span>
            </nav>

            <h1 className="text-2xl font-bold tracking-tight text-neutral-900 sm:text-3xl">
              My mock tests
            </h1>

            <p className="mt-2 max-w-xl text-sm leading-6 text-neutral-600">
              Track your exam performance, analyze your scores and discover
              where to improve with your mock test analytics.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              href="/mock-tests/import"
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-neutral-200 bg-neutral-0 px-4 py-2.5 text-sm font-semibold text-neutral-700 transition hover:bg-neutral-100"
            >
              <FileUp size={16} />
              Import paper
            </Link>

            <Link
              href="/study-zone/mock-tests"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-700"
            >
              <Play size={16} />
              Take a test
            </Link>
          </div>
        </header>
        {/* // ====================================================== // RUNNING TESTS // ====================================================== */}
        {running.length > 0 && (
          <section
            aria-labelledby="running-heading"
            className="overflow-hidden rounded-xl border border-neutral-200 bg-neutral-0 shadow-[var(--shadow-card)]"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-100 px-5 py-4">
              <div>
                <h2
                  id="running-heading"
                  className="text-sm font-bold text-neutral-900"
                >
                  Continue your tests
                </h2>

                <p className="mt-1 text-xs text-neutral-500">
                  Pick up where you left off.
                </p>
              </div>

              <span className="rounded-full bg-primary-50 px-3 py-1 text-xs font-semibold text-accent-amber">
                {running.length} active
              </span>
            </div>

            <ul className="divide-y divide-neutral-100">
              {running.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
                      <Clock3 size={19} />
                    </div>

                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-semibold text-neutral-900">
                        {item.title}
                      </h3>

                      <p className="mt-1 text-xs text-neutral-500">
                        {item.expired
                          ? "Time ended · View your result"
                          : "Test in progress"}
                      </p>
                    </div>
                  </div>

                  <Link
                    href={`/exam/run/${item.id}`}
                    className="inline-flex items-center gap-1 text-sm font-semibold text-primary-600 hover:text-primary-700"
                  >
                    {item.expired ? "View result" : "Resume test"}
                    <ArrowRight size={15} />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        {/* // ====================================================== // PERFORMANCE OVERVIEW // ====================================================== */}
        {!summaryData ? (
          <EmptyState />
        ) : (
          <>
            <section aria-labelledby="overview-heading">
              <div className="mb-4">
                <h2
                  id="overview-heading"
                  className="text-lg font-bold text-neutral-900"
                >
                  Performance overview
                </h2>

                <p className="mt-1 text-sm text-neutral-500">
                  A snapshot of your mock test performance.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <MetricCard
                  label="Tests completed"
                  value={String(summaryData.count)}
                  hint="Total completed attempts"
                  icon={BookOpen}
                />

                <MetricCard
                  label="Average score"
                  value={`${summaryData.averagePercent}%`}
                  hint={`Personal best: ${summaryData.bestPercent}%`}
                  icon={BarChart3}
                  accent="purple"
                />

                <MetricCard
                  label="Latest score"
                  value={`${summaryData.latestPercent}%`}
                  hint="Your most recent attempt"
                  icon={Trophy}
                  accent="orange"
                />

                <MetricCard
                  label="Average accuracy"
                  value={
                    summaryData.averageAccuracy === null
                      ? "—"
                      : `${summaryData.averageAccuracy}%`
                  }
                  hint="Correct out of attempted"
                  icon={Target}
                  accent="green"
                />
              </div>
            </section>
            {/* // ================================================== // PROGRESS CHART // ================================================== */}
            <section
              aria-labelledby="progress-heading"
              className="rounded-2xl border border-neutral-200 bg-neutral-0 p-5 shadow-[var(--shadow-card)] sm:p-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2
                    id="progress-heading"
                    className="text-lg font-bold text-neutral-900"
                  >
                    Your progress
                  </h2>

                  <p className="mt-1 text-sm text-neutral-500">
                    Score trends across your recent mock tests.
                  </p>
                </div>

                {summaryData.change !== null && (
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold ${
                      summaryData.change > 0
                        ? "bg-primary-50 text-success"
                        : summaryData.change < 0
                          ? "bg-primary-50 text-danger"
                          : "bg-neutral-100 text-neutral-600"
                    }`}
                  >
                    {summaryData.change > 0 ? (
                      <ArrowUpRight size={14} />
                    ) : summaryData.change < 0 ? (
                      <ArrowDownRight size={14} />
                    ) : (
                      <Minus size={14} />
                    )}
                    {summaryData.change > 0 ? "+" : ""}
                    {summaryData.change} points
                  </span>
                )}
              </div>

              <div className="mt-6">
                <Trend points={summaryData.trend} />
              </div>

              <p className="mt-3 text-center text-xs text-neutral-500">
                Showing your last {summaryData.trend.length} completed tests.
              </p>
            </section>
            {summaryData.sections.length > 0 && (
              <section
                aria-labelledby="sections-heading"
                className="rounded-2xl border border-neutral-200 bg-neutral-0 p-5 shadow-[var(--shadow-card)] sm:p-6"
              >
                <div>
                  <h2
                    id="sections-heading"
                    className="text-lg font-bold text-neutral-900"
                  >
                    Section-wise performance
                  </h2>

                  <p className="mt-1 text-sm text-neutral-500">
                    Understand your strengths and identify areas that need more
                    practice.
                  </p>
                </div>

                {/* STRENGTHS AND WEAKNESSES */}

                {summaryData.strongest && summaryData.weakest && (
                  <div className="mt-5 grid gap-3 sm:grid-cols-2">
                    <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4">
                      <div className="flex items-center gap-2">
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-50 text-success">
                          <Trophy size={18} />
                        </div>

                        <p className="text-xs font-medium text-neutral-500">
                          Strongest section
                        </p>
                      </div>

                      <p className="mt-3 text-sm font-bold text-neutral-900">
                        {summaryData.strongest.name}
                      </p>

                      <p className="mt-1 text-sm font-semibold text-success">
                        {summaryData.strongest.accuracy}% accuracy
                      </p>
                    </div>

                    <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4">
                      <div className="flex items-center gap-2">
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-50 text-accent-orange">
                          <Target size={18} />
                        </div>

                        <p className="text-xs font-medium text-neutral-500">
                          Needs improvement
                        </p>
                      </div>

                      <p className="mt-3 text-sm font-bold text-neutral-900">
                        {summaryData.weakest.name}
                      </p>

                      <p className="mt-1 text-sm font-semibold text-accent-orange">
                        {summaryData.weakest.accuracy}% accuracy
                      </p>
                    </div>
                  </div>
                )}

                {/* SECTION DETAILS */}

                <div className="mt-6">
                  <h3 className="mb-5 text-sm font-bold text-neutral-900">
                    Detailed section analysis
                  </h3>

                  <ul className="space-y-6">
                    {summaryData.sections.map((section) => {
                      const accuracy = clampPercentage(section.accuracy);

                      return (
                        <li key={section.name}>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h4 className="text-sm font-semibold text-neutral-900">
                              {section.name}
                            </h4>

                            <span className="text-sm font-bold text-neutral-900">
                              {section.accuracy === null
                                ? "Not attempted"
                                : `${section.accuracy}%`}
                            </span>
                          </div>

                          <div
                            className="mt-2 h-2 overflow-hidden rounded-full bg-neutral-100"
                            role="progressbar"
                            aria-label={`${section.name} accuracy`}
                            aria-valuenow={accuracy}
                            aria-valuemin={0}
                            aria-valuemax={100}
                          >
                            <div
                              className="h-full rounded-full bg-primary-600 transition-all duration-500"
                              style={{
                                width: `${accuracy}%`,
                              }}
                            />
                          </div>

                          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-neutral-500">
                            <span className="text-success">
                              {section.correct} correct
                            </span>

                            <span className="text-danger">
                              {section.wrong} incorrect
                            </span>

                            <span>{section.unattempted} skipped</span>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </section>
            )}

            {/* ==================================================
    TEST HISTORY
================================================== */}

            <section
              aria-labelledby="history-heading"
              className="overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-0 shadow-[var(--shadow-card)]"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-100 px-5 py-5 sm:px-6">
                <div>
                  <h2
                    id="history-heading"
                    className="text-lg font-bold text-neutral-900"
                  >
                    Test history
                  </h2>

                  <p className="mt-1 text-sm text-neutral-500">
                    Review previous attempts and retake tests.
                  </p>
                </div>

                <span className="rounded-lg bg-neutral-100 px-3 py-1.5 text-xs font-semibold text-neutral-600">
                  {history.length} attempts
                </span>
              </div>

              {history.length === 0 ? (
                <div className="px-5 py-12 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
                    <ClipboardList size={24} />
                  </div>

                  <h3 className="mt-4 text-sm font-bold text-neutral-900">
                    No test history available
                  </h3>

                  <p className="mt-2 text-sm text-neutral-500">
                    Your completed mock tests will appear here.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-neutral-100">
                  {history.map((item) => {
                    const percentage = percentOf(item.score, item.maxScore);

                    return (
                      <li
                        key={item.id}
                        className="flex flex-col gap-4 px-5 py-5 transition-colors hover:bg-neutral-50 sm:flex-row sm:items-center sm:px-6"
                      >
                        {/* TEST INFORMATION */}

                        <div className="flex min-w-0 flex-1 items-start gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
                            <ClipboardList size={19} />
                          </div>

                          <div className="min-w-0 flex-1">
                            <h3 className="truncate text-sm font-semibold text-neutral-900">
                              {item.title}
                            </h3>

                            <p className="mt-1 text-xs text-neutral-500">
                              {formatDate(item.submittedAt)}
                              {" · "}
                              {minutesTaken(
                                item.startedAt,
                                item.submittedAt,
                              )}{" "}
                              min
                            </p>

                            <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-neutral-500">
                              <span className="text-success">
                                {item.correct} correct
                              </span>

                              <span className="text-danger">
                                {item.wrong} wrong
                              </span>

                              <span>{item.unattempted} skipped</span>
                            </div>
                          </div>
                        </div>

                        {/* SCORE AND ACTIONS */}

                        <div className="flex items-center justify-between gap-4 sm:justify-end">
                          <div className="text-left sm:text-right">
                            <p className="text-lg font-bold text-neutral-900">
                              {item.score}

                              <span className="text-sm font-medium text-neutral-500">
                                {" "}
                                / {item.maxScore}
                              </span>
                            </p>

                            <p className="text-xs font-semibold text-primary-600">
                              {percentage}% score
                            </p>
                          </div>

                          <div className="flex shrink-0 items-center gap-3 text-xs font-semibold">
                            <Link
                              href={`/exam/run/${item.id}`}
                              aria-label={`Review ${item.title} attempt`}
                              className="inline-flex items-center gap-1 text-primary-600 transition hover:text-primary-700"
                            >
                              <Eye size={15} />
                              Review
                            </Link>

                            <Link
                              href={`/exam/${item.testId}`}
                              aria-label={`Retake ${item.title}`}
                              className="inline-flex items-center gap-1 text-neutral-600 transition hover:text-primary-600"
                            >
                              <RotateCcw size={14} />
                              Retake
                            </Link>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            {/* ==================================================
    BOTTOM CALL TO ACTION
================================================== */}

            <section className="flex flex-col items-start justify-between gap-5 rounded-2xl bg-primary-900 p-6 sm:flex-row sm:items-center sm:p-8">
              <div>
                <div className="flex items-center gap-2 text-primary-100">
                  <Trophy size={18} />

                  <span className="text-xs font-semibold uppercase tracking-wider">
                    Keep improving
                  </span>
                </div>

                <h2 className="mt-3 text-lg font-bold text-neutral-0 sm:text-xl">
                  Ready for your next challenge?
                </h2>

                <p className="mt-2 max-w-lg text-sm leading-6 text-primary-100">
                  Keep practicing, improve your accuracy and beat your previous
                  best score. Every attempt brings you closer to your goal.
                </p>
              </div>

              <Link
                href="/study-zone/mock-tests"
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-neutral-0 px-5 py-3 text-sm font-bold text-primary-700 transition hover:bg-primary-50"
              >
                Take another test
                <ArrowRight size={16} />
              </Link>
            </section>

            {/* CLOSE PERFORMANCE OVERVIEW CONDITIONAL */}
          </>
        )}
      </div>
    </main>
  );
}
