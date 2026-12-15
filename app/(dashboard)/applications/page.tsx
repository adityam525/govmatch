"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  BriefcaseBusiness,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Clock3,
  Search,
  ArrowRight,
  Trophy,
} from "lucide-react";

import { useAuth } from "@/features/auth/hooks";
import Card from "@/components/ui/Card";

// ======================================================
// TYPES
// ======================================================

interface ApplicationRow {
  id: string;
  status: string;
  appliedAt: string;
  notification?: {
    title: string;
    organization?: {
      name: string;
    };
  };
}

// ======================================================
// STATUS COLUMNS - ORIGINAL STATUSES PRESERVED
// ======================================================

const columns = [
  {
    key: "APPLIED",
    label: "Applied",
    description: "Applications submitted",
    icon: ClipboardList,
  },
  {
    key: "EXAM_SCHEDULED",
    label: "Exam Scheduled",
    description: "Upcoming examinations",
    icon: CalendarDays,
  },
  {
    key: "RESULT_AWAITED",
    label: "Result Awaited",
    description: "Waiting for results",
    icon: Clock3,
  },
  {
    key: "SELECTED",
    label: "Selected",
    description: "Successful applications",
    icon: Trophy,
  },
];

// ======================================================
// DATE FORMAT
// ======================================================

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

// ======================================================
// LOADING SKELETON
// ======================================================

function ApplicationsSkeleton() {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      {columns.map((column) => (
        <div
          key={column.key}
          className="min-h-64 animate-pulse rounded-xl border border-neutral-200 bg-white p-4"
        >
          <div className="mb-5 h-4 w-28 rounded bg-neutral-100" />

          <div className="space-y-3">
            {[1, 2].map((item) => (
              <div
                key={item}
                className="rounded-lg border border-neutral-100 p-4"
              >
                <div className="h-4 w-3/4 rounded bg-neutral-100" />
                <div className="mt-3 h-3 w-1/2 rounded bg-neutral-100" />
                <div className="mt-5 h-7 rounded bg-neutral-100" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

// ======================================================
// EMPTY COLUMN
// ======================================================

function EmptyColumn() {
  return (
    <div className="rounded-lg border border-dashed border-neutral-200 px-3 py-8 text-center">
      <BriefcaseBusiness size={22} className="mx-auto text-neutral-400" />

      <p className="mt-2 text-xs text-neutral-500">No applications yet.</p>
    </div>
  );
}

// ======================================================
// EMPTY STATE
// ======================================================

function EmptyApplications() {
  return (
    <Card padding="lg">
      <div className="py-12 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-50 text-primary-600">
          <BriefcaseBusiness size={30} />
        </div>

        <h2 className="mt-5 text-lg font-bold text-neutral-900">
          Your application tracker is empty
        </h2>

        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-neutral-500">
          No applications tracked yet. Mark a job as &quot;Applied&quot; from
          its detail page to start tracking your applications here.
        </p>

        <Link
          href="/jobs"
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-primary-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-primary-700"
        >
          <Search size={16} />
          Browse jobs
          <ArrowRight size={16} />
        </Link>
      </div>
    </Card>
  );
}

// ======================================================
// APPLICATION CARD
// ======================================================

function ApplicationCard({
  app,
  onStatusChange,
}: {
  app: ApplicationRow;
  onStatusChange: (id: string, status: string) => void;
}) {
  return (
    <article className="rounded-xl border border-neutral-200 bg-white p-4 shadow-[var(--shadow-card)] transition hover:border-primary-100">
      <h4 className="text-sm font-bold leading-5 text-neutral-900">
        {app.notification?.title ?? "Unknown"}
      </h4>

      <p className="mt-1 text-xs text-neutral-500">
        {app.notification?.organization?.name}
      </p>

      <div className="mt-4 flex items-center gap-2 text-3xs text-neutral-500">
        <CalendarDays size={13} />
        Applied {formatDate(app.appliedAt)}
      </div>

      <div className="mt-4 border-t border-neutral-100 pt-3">
        <label
          htmlFor={`status-${app.id}`}
          className="mb-2 block text-3xs font-semibold uppercase tracking-wide text-neutral-500"
        >
          Application status
        </label>

        <select
          id={`status-${app.id}`}
          value={app.status}
          onChange={(e) => onStatusChange(app.id, e.target.value)}
          className="w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs font-medium text-neutral-700 outline-none transition focus:border-primary-500 focus:ring-2 focus:ring-primary-100"
        >
          {columns.map((column) => (
            <option key={column.key} value={column.key}>
              {column.label}
            </option>
          ))}
        </select>
      </div>
    </article>
  );
}

// ======================================================
// MAIN PAGE
// ======================================================

export default function ApplicationsPage() {
  const { user, isLoggedIn, loading: authLoading } = useAuth();

  const [applications, setApplications] = useState<ApplicationRow[]>([]);
  const [loading, setLoading] = useState(true);

  // ====================================================
  // FETCH APPLICATIONS - ORIGINAL API PRESERVED
  // ====================================================

  useEffect(() => {
    if (!user?.id) return;

    fetch(`/api/users/${user.id}/applications`)
      .then((r) => r.json())
      .then((data) => setApplications(Array.isArray(data) ? data : []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user?.id]);

  // ====================================================
  // UPDATE STATUS - ORIGINAL API PRESERVED
  // ====================================================

  const updateStatus = async (id: string, status: string) => {
    if (!user?.id) return;

    await fetch(`/api/users/${user.id}/applications/${id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ status }),
    });

    setApplications((prev) =>
      prev.map((a) => (a.id === id ? { ...a, status } : a)),
    );
  };

  // ====================================================
  // AUTH LOADING
  // ====================================================

  if (authLoading) {
    return (
      <main className="min-h-screen bg-neutral-50">
        <div className="page-x mx-auto w-full max-w-6xl py-8">
          <ApplicationsSkeleton />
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
        <div className="page-x mx-auto w-full max-w-6xl py-8">
          <Card padding="lg">
            <div className="py-8 text-center">
              <BriefcaseBusiness
                size={30}
                className="mx-auto text-primary-600"
              />

              <h1 className="mt-4 text-xl font-bold text-neutral-900">
                My Applications
              </h1>

              <p className="mt-2 text-sm text-neutral-600">
                Please log in to view your applications.
              </p>
            </div>
          </Card>
        </div>
      </main>
    );
  }

  // ====================================================
  // GROUP APPLICATIONS
  // ====================================================

  const groupedApplications = columns.map((column) => ({
    ...column,
    applications: applications.filter((app) => app.status === column.key),
  }));

  // ====================================================
  // MAIN DASHBOARD
  // ====================================================

  return (
    <main className="min-h-screen bg-neutral-50">
      <div className="page-x mx-auto w-full max-w-6xl space-y-7 py-8 sm:py-10">
        {/* PAGE HEADER */}

        <header className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <nav
              aria-label="Breadcrumb"
              className="mb-2 flex items-center gap-2 text-xs font-medium text-neutral-500"
            >
              <Link href="/jobs" className="hover:text-primary-600">
                Jobs
              </Link>

              <span aria-hidden="true">/</span>

              <span aria-current="page">My Applications</span>
            </nav>

            <h1 className="text-2xl font-bold tracking-tight text-neutral-900 sm:text-3xl">
              My Applications
            </h1>

            <p className="mt-2 max-w-xl text-sm leading-6 text-neutral-600">
              Track every application from apply to result. Manage your job
              application journey in one place.
            </p>
          </div>

          <Link
            href="/jobs"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-primary-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-primary-700"
          >
            <Search size={16} />
            Find jobs
          </Link>
        </header>

        {/* APPLICATION SUMMARY */}

        {!loading && applications.length > 0 && (
          <section
            aria-label="Application summary"
            className="grid grid-cols-2 gap-3 sm:grid-cols-4"
          >
            {groupedApplications.map((column) => {
              const Icon = column.icon;

              return (
                <div
                  key={column.key}
                  className="rounded-xl border border-neutral-200 bg-white p-4 shadow-[var(--shadow-card)]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-medium text-neutral-500">
                      {column.label}
                    </p>

                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
                      <Icon size={18} />
                    </div>
                  </div>

                  <p className="mt-3 text-2xl font-bold text-neutral-900">
                    {column.applications.length}
                  </p>

                  <p className="mt-1 text-3xs text-neutral-500">
                    {column.description}
                  </p>
                </div>
              );
            })}
          </section>
        )}

        {/* APPLICATION PIPELINE */}

        <section aria-labelledby="pipeline-heading">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2
                id="pipeline-heading"
                className="text-lg font-bold text-neutral-900"
              >
                Application pipeline
              </h2>

              <p className="mt-1 text-sm text-neutral-500">
                Track your progress across all application stages.
              </p>
            </div>

            {!loading && (
              <span className="rounded-lg bg-neutral-100 px-3 py-2 text-xs font-semibold text-neutral-600">
                {applications.length} applications
              </span>
            )}
          </div>

          {loading ? (
            <ApplicationsSkeleton />
          ) : applications.length === 0 ? (
            <EmptyApplications />
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              {groupedApplications.map((column) => {
                const Icon = column.icon;

                return (
                  <section
                    key={column.key}
                    aria-label={column.label}
                    className="min-w-0 rounded-xl border border-neutral-200 bg-neutral-50 p-3 sm:p-4"
                  >
                    {/* COLUMN HEADER */}

                    <div className="mb-4 flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-primary-600 shadow-[var(--shadow-card)]">
                          <Icon size={18} />
                        </div>

                        <div className="min-w-0">
                          <h3 className="text-xs font-bold text-neutral-900">
                            {column.label}
                          </h3>

                          <p className="mt-0.5 text-3xs text-neutral-500">
                            {column.description}
                          </p>
                        </div>
                      </div>

                      <span className="rounded-md bg-white px-2 py-1 text-xs font-bold text-neutral-700">
                        {column.applications.length}
                      </span>
                    </div>

                    {/* COLUMN CONTENT */}

                    <div className="space-y-3">
                      {column.applications.length === 0 ? (
                        <EmptyColumn />
                      ) : (
                        column.applications.map((app) => (
                          <ApplicationCard
                            key={app.id}
                            app={app}
                            onStatusChange={updateStatus}
                          />
                        ))
                      )}
                    </div>
                  </section>
                );
              })}
            </div>
          )}
        </section>

        {/* BOTTOM CTA */}

        {!loading && applications.length > 0 && (
          <section className="flex flex-col items-start justify-between gap-4 rounded-2xl bg-primary-900 p-6 sm:flex-row sm:items-center sm:p-7">
            <div>
              <div className="flex items-center gap-2 text-primary-100">
                <CheckCircle2 size={18} />

                <span className="text-xs font-semibold uppercase tracking-wider">
                  Keep moving forward
                </span>
              </div>

              <h2 className="mt-3 text-lg font-bold text-white">
                Your next opportunity could be waiting.
              </h2>

              <p className="mt-2 max-w-lg text-sm leading-6 text-primary-100">
                Discover more opportunities and keep your application pipeline
                updated.
              </p>
            </div>

            <Link
              href="/jobs"
              className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-white px-5 py-3 text-sm font-bold text-primary-700 transition hover:bg-primary-50"
            >
              Explore jobs
              <ArrowRight size={16} />
            </Link>
          </section>
        )}
      </div>
    </main>
  );
}
