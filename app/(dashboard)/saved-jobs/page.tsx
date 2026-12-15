"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  BriefcaseBusiness,
  Search,
  RefreshCw,
  ArrowRight,
  CircleAlert,
} from "lucide-react";

import { useAuth } from "@/features/auth/hooks";

import Card from "@/components/ui/Card";
import SectionHeader from "@/components/ui/SectionHeader";
import JobListItem from "@/components/jobs/JobListItem";

import { notificationToPostJobs } from "@/features/jobs/adapters";

// ======================================================
// TYPES
// ======================================================

type SavedJobNotification = {
  id?: string;
  [key: string]: unknown;
};

// ======================================================
// LOADING SKELETON
// ======================================================

function SavedJobsSkeleton() {
  return (
    <div className="space-y-4" role="status">
      <span className="sr-only">Loading saved jobs...</span>

      {Array.from({ length: 3 }).map((_, index) => (
        <div
          key={index}
          className="animate-pulse rounded-xl border border-neutral-200 bg-neutral-0 p-5"
        >
          <div className="flex items-start gap-4">
            <div className="h-11 w-11 rounded-lg bg-neutral-100" />

            <div className="flex-1 space-y-3">
              <div className="h-4 w-2/3 rounded bg-neutral-100" />
              <div className="h-3 w-1/2 rounded bg-neutral-100" />
              <div className="h-3 w-1/3 rounded bg-neutral-100" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// ======================================================
// EMPTY STATE
// ======================================================

function EmptySavedJobs() {
  return (
    <div className="px-5 py-16 text-center">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-50 text-primary-600">
        <Bookmark size={30} />
      </div>

      <h2 className="mt-5 text-lg font-bold text-neutral-900">
        No saved jobs yet
      </h2>

      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-neutral-500">
        Keep track of opportunities that interest you. Browse available jobs and
        save the ones you want to revisit later.
      </p>

      <Link
        href="/jobs"
        className="mt-6 inline-flex items-center justify-center gap-2 rounded-lg bg-primary-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-primary-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
      >
        <Search size={16} />
        Browse jobs
        <ArrowRight size={16} />
      </Link>
    </div>
  );
}

// ======================================================
// ERROR STATE
// ======================================================

function SavedJobsError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="px-5 py-14 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-neutral-100 text-danger">
        <CircleAlert size={24} />
      </div>

      <h2 className="mt-4 text-base font-bold text-neutral-900">
        Unable to load saved jobs
      </h2>

      <p className="mt-2 text-sm text-neutral-500">
        Something went wrong while retrieving your saved jobs. Please try again.
      </p>

      <button
        type="button"
        onClick={onRetry}
        className="mt-5 inline-flex items-center gap-2 rounded-lg bg-primary-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-700"
      >
        <RefreshCw size={15} />
        Try again
      </button>
    </div>
  );
}

// ======================================================
// MAIN PAGE
// ======================================================

export default function SavedJobsPage() {
  const { user, isLoggedIn, loading: authLoading } = useAuth();

  const [notifications, setNotifications] = useState<SavedJobNotification[]>(
    [],
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);

  // ====================================================
  // FETCH SAVED JOBS
  // ====================================================

  useEffect(() => {
    if (authLoading) return;

    if (!isLoggedIn || !user?.id) {
      setNotifications([]);
      setLoading(false);
      setError(false);
      return;
    }

    const controller = new AbortController();
    let active = true;

    async function fetchSavedJobs() {
      setLoading(true);
      setError(false);

      try {
        const response = await fetch(
          `/api/users/${encodeURIComponent(user?.id)}/saved-jobs`,
          {
            method: "GET",
            cache: "no-store",
            signal: controller.signal,
          },
        );

        if (!response.ok) {
          throw new Error("Failed to load saved jobs.");
        }

        const data: unknown = await response.json();

        if (!active) return;

        if (!Array.isArray(data)) {
          throw new Error("Invalid saved jobs response.");
        }

        setNotifications(data as SavedJobNotification[]);
      } catch {
        if (active && !controller.signal.aborted) {
          setError(true);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    fetchSavedJobs();

    return () => {
      active = false;
      controller.abort();
    };
  }, [user?.id, isLoggedIn, authLoading, retry]);

  // ====================================================
  // CONVERT NOTIFICATIONS INTO JOBS
  // ====================================================

  const jobs = useMemo(
    () => notifications.flatMap(notificationToPostJobs),
    [notifications],
  );

  // ====================================================
  // RETRY
  // ====================================================

  const handleRetry = useCallback(() => {
    setRetry((previous) => previous + 1);
  }, []);

  // ====================================================
  // AUTH LOADING
  // ====================================================

  if (authLoading) {
    return (
      <main className="min-h-screen bg-neutral-50">
        <div className="page-x mx-auto w-full max-w-5xl py-8">
          <SavedJobsSkeleton />
        </div>
      </main>
    );
  }

  // ====================================================
  // LOGIN REQUIRED
  // ====================================================

  if (!isLoggedIn) {
    return (
      <main className="min-h-screen bg-neutral-50">
        <div className="page-x mx-auto w-full max-w-5xl py-8">
          <Card padding="lg">
            <div className="py-8 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
                <BriefcaseBusiness size={26} />
              </div>

              <h1 className="mt-4 text-xl font-bold text-neutral-900">
                Your saved jobs
              </h1>

              <p className="mt-2 text-sm text-neutral-500">
                Please log in to access your saved job opportunities.
              </p>
            </div>
          </Card>
        </div>
      </main>
    );
  }

  // ====================================================
  // MAIN PAGE
  // ====================================================

  return (
    <main className="min-h-screen bg-neutral-50">
      <div className="page-x mx-auto w-full max-w-5xl space-y-6 py-8 sm:py-10">
        {/* PAGE HEADER */}

        <header className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <nav
              aria-label="Breadcrumb"
              className="mb-2 flex items-center gap-2 text-xs font-medium text-neutral-500"
            >
              <Link href="/jobs" className="transition hover:text-primary-600">
                Jobs
              </Link>

              <span aria-hidden="true">/</span>

              <span aria-current="page">Saved jobs</span>
            </nav>

            <h1 className="text-2xl font-bold tracking-tight text-neutral-900 sm:text-3xl">
              Saved jobs
            </h1>

            <p className="mt-2 text-sm leading-6 text-neutral-600">
              Keep track of job opportunities you are interested in and revisit
              them whenever you are ready.
            </p>
          </div>

          <Link
            href="/jobs"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-primary-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-primary-700"
          >
            <Search size={16} />
            Explore jobs
          </Link>
        </header>

        {/* SAVED JOBS CARD */}

        <Card padding="lg">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-100 pb-5">
            <div>
              <SectionHeader title="Your saved opportunities" />

              <p className="mt-1 text-sm text-neutral-500">
                All the jobs you have bookmarked in one place.
              </p>
            </div>

            {!loading && !error && (
              <span className="inline-flex items-center gap-2 rounded-lg bg-primary-50 px-3 py-2 text-xs font-semibold text-primary-700">
                <Bookmark size={14} />
                {jobs.length} saved {jobs.length === 1 ? "job" : "jobs"}
              </span>
            )}
          </div>

          {/* LOADING */}

          {loading ? (
            <div className="py-6">
              <SavedJobsSkeleton />
            </div>
          ) : error ? (
            /* ERROR */

            <SavedJobsError onRetry={handleRetry} />
          ) : jobs.length === 0 ? (
            /* EMPTY STATE */

            <EmptySavedJobs />
          ) : (
            /* JOB LIST */

            <div className="divide-y divide-neutral-100">
              {jobs.map((job) => (
                <div key={job.id} className="py-3 first:pt-5 last:pb-0">
                  <JobListItem job={job} />
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* BOTTOM CTA */}

        {!loading && !error && jobs.length > 0 && (
          <section className="flex flex-col items-start justify-between gap-4 rounded-2xl bg-primary-900 p-6 sm:flex-row sm:items-center sm:p-7">
            <div>
              <div className="flex items-center gap-2 text-primary-100">
                <BriefcaseBusiness size={18} />

                <span className="text-xs font-semibold uppercase tracking-wider">
                  Find your next opportunity
                </span>
              </div>

              <h2 className="mt-3 text-lg font-bold text-neutral-0">
                Your next career move starts here.
              </h2>

              <p className="mt-2 max-w-lg text-sm leading-6 text-primary-100">
                Discover more opportunities and save the jobs that match your
                career goals.
              </p>
            </div>

            <Link
              href="/jobs"
              className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-neutral-0 px-5 py-3 text-sm font-bold text-primary-700 transition hover:bg-primary-50"
            >
              Browse more jobs
              <ArrowRight size={16} />
            </Link>
          </section>
        )}
      </div>
    </main>
  );
}
