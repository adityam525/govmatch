"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/features/auth/hooks";
import Card from "@/components/ui/Card";

interface ApplicationRow {
  id: string;
  status: string;
  appliedAt: string;
  notification?: {
    title: string;
    organization?: { name: string };
  };
}

const columns = [
  {
    key: "APPLIED",
    label: "Applied",
    description: "Applications submitted",
    color: "bg-primary-500",
    badge: "bg-primary-50 text-primary-700",
  },
  {
    key: "EXAM_SCHEDULED",
    label: "Exam Scheduled",
    description: "Upcoming examinations",
    color: "bg-accent-purple",
    badge: "bg-primary-50 text-primary-700",
  },
  {
    key: "RESULT_AWAITED",
    label: "Result Awaited",
    description: "Waiting for results",
    color: "bg-accent-orange",
    badge: "bg-neutral-100 text-neutral-600",
  },
  {
    key: "SELECTED",
    label: "Selected",
    description: "Successfully selected",
    color: "bg-accent-green",
    badge: "bg-neutral-100 text-accent-green",
  },
];

export default function ApplicationsPage() {
  const { user, isLoggedIn, loading: authLoading } = useAuth();

  const [applications, setApplications] = useState<ApplicationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  useEffect(() => {
    if (!user?.id) return;

    let active = true;

    fetch(`/api/users/${user.id}/applications`)
      .then((r) => {
        if (!r.ok) throw new Error("Failed to load applications");
        return r.json();
      })
      .then((data) => {
        if (active) {
          setApplications(Array.isArray(data) ? data : []);
        }
      })
      .catch(() => {
        if (active) setApplications([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user?.id]);

  const updateStatus = async (id: string, status: string) => {
    if (!user?.id || updatingId) return;

    setUpdatingId(id);

    try {
      const response = await fetch(`/api/users/${user.id}/applications/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });

      if (!response.ok) {
        throw new Error("Unable to update application");
      }

      setApplications((prev) =>
        prev.map((app) => (app.id === id ? { ...app, status } : app)),
      );
    } catch {
      // Keep the existing status if the update fails.
    } finally {
      setUpdatingId(null);
    }
  };

  if (authLoading) {
    return (
      <div className="page-x mx-auto max-w-6xl py-16">
        <p className="text-sm text-neutral-500">Loading your dashboard...</p>
      </div>
    );
  }

  if (!isLoggedIn) {
    return (
      <div className="page-x mx-auto max-w-6xl py-12">
        <Card padding="lg">
          <div className="py-8 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
              <span className="text-2xl">↗</span>
            </div>
            <h2 className="text-lg font-semibold text-neutral-900">
              Login required
            </h2>
            <p className="mt-2 text-sm text-neutral-500">
              Please log in to view and manage your applications.
            </p>
          </div>
        </Card>
      </div>
    );
  }

  const totalApplications = applications.length;
  const selectedCount = applications.filter(
    (app) => app.status === "SELECTED",
  ).length;

  return (
    <main className="page-x mx-auto w-full max-w-7xl py-8 md:py-10">
      {/* Header */}
      <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-primary-600">
            <span className="h-2 w-2 rounded-full bg-primary-500" />
            Career dashboard
          </div>

          <h1 className="page-title text-neutral-900">My Applications</h1>

          <p className="mt-2 max-w-lg text-sm text-neutral-500">
            Keep track of your applications, examination schedules and selection
            progress in one place.
          </p>
        </div>

        <div className="flex gap-3">
          <div className="rounded-xl border border-neutral-200 bg-neutral-0 px-4 py-3 shadow-card">
            <p className="text-xs text-neutral-500">Total applications</p>
            <p className="mt-1 text-2xl font-bold text-neutral-900">
              {totalApplications}
            </p>
          </div>

          <div className="rounded-xl border border-neutral-200 bg-neutral-0 px-4 py-3 shadow-card">
            <p className="text-xs text-neutral-500">Selected</p>
            <p className="mt-1 text-2xl font-bold text-accent-green">
              {selectedCount}
            </p>
          </div>
        </div>
      </div>

      {/* Progress overview */}
      {!loading && totalApplications > 0 && (
        <div className="mb-8 rounded-xl border border-neutral-200 bg-neutral-0 p-5 shadow-card">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-neutral-900">
                Application overview
              </h2>
              <p className="mt-1 text-xs text-neutral-500">
                Your current application distribution
              </p>
            </div>

            <span className="rounded-full bg-primary-50 px-3 py-1 text-xs font-semibold text-primary-700">
              {totalApplications} tracked
            </span>
          </div>

          <div className="flex h-2 overflow-hidden rounded-full bg-neutral-100">
            {columns.map((col) => {
              const count = applications.filter(
                (app) => app.status === col.key,
              ).length;

              return (
                <div
                  key={col.key}
                  className={`${col.color} transition-all duration-300`}
                  style={{
                    width: `${(count / totalApplications) * 100}%`,
                  }}
                />
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
            {columns.map((col) => {
              const count = applications.filter(
                (app) => app.status === col.key,
              ).length;

              return (
                <div key={col.key} className="flex items-center gap-2">
                  <span className={`h-2 w-2 rounded-full ${col.color}`} />
                  <span className="text-xs text-neutral-500">
                    {col.label} ({count})
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Board heading */}
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-neutral-900">
            Application pipeline
          </h2>
          <p className="mt-1 text-xs text-neutral-500">
            Move applications between stages as they progress.
          </p>
        </div>

        {!loading && (
          <span className="text-xs font-medium text-neutral-500">
            {totalApplications} applications
          </span>
        )}
      </div>

      {/* Loading */}
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {columns.map((col) => (
            <div
              key={col.key}
              className="h-64 animate-pulse rounded-xl border border-neutral-200 bg-neutral-50"
            />
          ))}
        </div>
      ) : applications.length === 0 ? (
        /* Empty state */
        <div className="rounded-xl border border-dashed border-neutral-200 bg-neutral-50 px-6 py-16 text-center">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-50 text-primary-600">
            <span className="text-3xl">▤</span>
          </div>

          <h3 className="text-lg font-semibold text-neutral-900">
            No applications yet
          </h3>

          <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-neutral-500">
            Your application journey starts here. Mark a job as "Applied" from
            its detail page to start tracking your progress.
          </p>
        </div>
      ) : (
        /* Kanban board */
        <div className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {columns.map((col) => {
            const columnApplications = applications.filter(
              (app) => app.status === col.key,
            );

            return (
              <section
                key={col.key}
                className="min-w-0 overflow-hidden rounded-xl border border-neutral-200 bg-neutral-50"
              >
                {/* Column header */}
                <div className="border-b border-neutral-200 bg-neutral-0 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`h-2.5 w-2.5 rounded-full ${col.color}`}
                      />
                      <h3 className="text-sm font-semibold text-neutral-900">
                        {col.label}
                      </h3>
                    </div>

                    <span
                      className={`rounded-md px-2 py-1 text-xs font-bold ${col.badge}`}
                    >
                      {columnApplications.length}
                    </span>
                  </div>

                  <p className="mt-2 text-xs text-neutral-500">
                    {col.description}
                  </p>
                </div>

                {/* Application cards */}
                <div className="space-y-3 p-3">
                  {columnApplications.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-neutral-200 bg-neutral-0 px-3 py-8 text-center">
                      <p className="text-xs text-neutral-400">
                        No applications here
                      </p>
                    </div>
                  ) : (
                    columnApplications.map((app) => (
                      <article
                        key={app.id}
                        className="group rounded-lg border border-neutral-200 bg-neutral-0 p-4 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-primary-100"
                      >
                        <div className="mb-3 flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h4 className="line-clamp-2 text-sm font-semibold leading-relaxed text-neutral-900">
                              {app.notification?.title ?? "Unknown application"}
                            </h4>

                            <p className="mt-1 text-xs text-neutral-500">
                              {app.notification?.organization?.name ??
                                "Organization not specified"}
                            </p>
                          </div>

                          <span
                            className={`mt-1 h-2 w-2 shrink-0 rounded-full ${col.color}`}
                          />
                        </div>

                        <div className="mb-3 flex items-center gap-2 border-t border-neutral-100 pt-3">
                          <span className="text-xs text-neutral-400">
                            Applied on
                          </span>
                          <span className="text-xs font-medium text-neutral-600">
                            {app.appliedAt
                              ? new Date(app.appliedAt).toLocaleDateString(
                                  "en-IN",
                                  {
                                    day: "numeric",
                                    month: "short",
                                    year: "numeric",
                                  },
                                )
                              : "Date unavailable"}
                          </span>
                        </div>

                        <label
                          htmlFor={`status-${app.id}`}
                          className="mb-1.5 block text-xs font-medium text-neutral-500"
                        >
                          Update status
                        </label>

                        <div className="relative">
                          <select
                            id={`status-${app.id}`}
                            value={app.status}
                            disabled={updatingId === app.id}
                            onChange={(e) =>
                              updateStatus(app.id, e.target.value)
                            }
                            className="w-full cursor-pointer appearance-none rounded-md border border-neutral-200 bg-neutral-50 px-3 py-2 pr-8 text-xs font-medium text-neutral-600 outline-none transition-colors hover:border-primary-500 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 disabled:cursor-wait disabled:opacity-60"
                          >
                            {columns.map((c) => (
                              <option key={c.key} value={c.key}>
                                {c.label}
                              </option>
                            ))}
                          </select>

                          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-neutral-400">
                            {updatingId === app.id ? "..." : "⌄"}
                          </span>
                        </div>
                      </article>
                    ))
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </main>
  );
}
