import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Bookmark,
  Briefcase,
  CheckCircle2,
  Circle,
  ClipboardList,
  Crown,
  ShieldCheck,
  TrendingUp,
  ArrowUpRight,
  CalendarDays,
  Sparkles,
  Target,
} from "lucide-react";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  getRecommendations,
  type RecommendationResult,
} from "@/lib/recommendations";
import { isPremiumSubscription } from "@/lib/plan";
import { computeCompleteness } from "@/lib/profile-completeness";
import { getScheduleNoticesForUser } from "@/lib/schedule-queries";
import { formatShortDate } from "@/lib/job-status";

import RecommendedList from "@/components/sections/home/RecommendedList";
import PremiumDashboardCards from "@/components/dashboard/PremiumDashboardCards";
import MockProgressCard from "@/components/dashboard/MockProgressCard";

export const dynamic = "force-dynamic";

const STAGES = [
  {
    id: "APPLIED",
    label: "Applied",
    color: "bg-primary-500",
    tone: "bg-primary-50 text-primary-700",
  },
  {
    id: "EXAM_SCHEDULED",
    label: "Exam scheduled",
    color: "bg-accent-amber",
    tone: "bg-neutral-100 text-accent-amber",
  },
  {
    id: "RESULT_AWAITED",
    label: "Result awaited",
    color: "bg-accent-purple",
    tone: "bg-neutral-100 text-accent-purple",
  },
  {
    id: "SELECTED",
    label: "Selected",
    color: "bg-accent-green",
    tone: "bg-neutral-100 text-accent-green",
  },
  {
    id: "REJECTED",
    label: "Not selected",
    color: "bg-accent-red",
    tone: "bg-neutral-100 text-accent-red",
  },
];

const STAGE_BY_ID = new Map(STAGES.map((stage) => [stage.id, stage]));

async function loadPicks(userId: string): Promise<RecommendationResult | null> {
  try {
    return await getRecommendations(userId);
  } catch (error) {
    console.error("Dashboard: could not load recommendations", error);
    return null;
  }
}

function Panel({
  title,
  subtitle,
  action,
  highlight,
  children,
}: {
  title: string;
  subtitle?: string;
  action?: {
    href: string;
    label: string;
  };
  highlight?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section
      className={`overflow-hidden rounded-xl border bg-neutral-0 transition-shadow duration-200 ${
        highlight
          ? "border-primary-100 shadow-card"
          : "border-neutral-200 shadow-card"
      }`}
    >
      <div className="flex items-center justify-between gap-3 border-b border-neutral-100 px-5 py-4">
        <div className="min-w-0">
          <h2 className="text-sm font-bold text-neutral-900">{title}</h2>

          {subtitle && (
            <p className="mt-1 text-xs text-neutral-500">{subtitle}</p>
          )}
        </div>

        {action && (
          <Link
            href={action.href}
            className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-primary-600 transition-colors hover:text-primary-700"
          >
            {action.label}
            <ArrowUpRight size={14} />
          </Link>
        )}
      </div>

      {children}
    </section>
  );
}

function Kpi({
  icon,
  tint,
  value,
  label,
  href,
}: {
  icon: React.ReactNode;
  tint: string;
  value: string;
  label: string;
  href: string;
}) {
  return (
    <Link
      href={href}
      className="group relative overflow-hidden rounded-xl border border-neutral-200 bg-neutral-0 p-4 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-primary-100 hover:shadow-md"
    >
      <div className="flex items-center justify-between gap-2">
        <div
          className={`flex h-10 w-10 items-center justify-center rounded-lg ${tint}`}
        >
          {icon}
        </div>

        <ArrowUpRight
          size={16}
          className="text-neutral-400 transition-colors group-hover:text-primary-600"
        />
      </div>

      <div className="mt-5">
        <p className="text-2xl font-bold tracking-tight text-neutral-900">
          {value}
        </p>

        <p className="mt-1 text-xs font-medium text-neutral-500">{label}</p>
      </div>
    </Link>
  );
}

function Note({ children }: { children: React.ReactNode }) {
  return (
    <div className="px-5 py-10 text-center text-sm leading-relaxed text-neutral-500">
      {children}
    </div>
  );
}

export default async function DashboardPage() {
  const session = await auth();

  const userId = (session?.user as { id?: string } | undefined)?.id;

  if (!userId) redirect("/login");

  const [user, profile, savedCount, applications, picks] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: {
        name: true,
        role: true,
        subscription: {
          select: {
            plan: true,
            status: true,
            expiresAt: true,
          },
        },
      },
    }),

    prisma.userProfile.findUnique({
      where: { userId },
      include: {
        preferredRoles: {
          select: { id: true },
        },
      },
    }),

    prisma.savedJob.count({
      where: { userId },
    }),

    prisma.application.findMany({
      where: { userId },
      orderBy: { appliedAt: "desc" },
    }),

    loadPicks(userId),
  ]);

  const notices = await getScheduleNoticesForUser(userId).catch(() => []);

  const recent = applications.slice(0, 5);

  const recentJobs = recent.length
    ? await prisma.notification.findMany({
        where: {
          id: {
            in: recent.map((a) => a.notificationId),
          },
        },
        select: {
          id: true,
          title: true,
          slug: true,
          organization: {
            select: { name: true },
          },
        },
      })
    : [];

  const jobById = new Map(recentJobs.map((job) => [job.id, job]));

  const stageCounts = new Map<string, number>();

  for (const application of applications) {
    stageCounts.set(
      application.status,
      (stageCounts.get(application.status) ?? 0) + 1,
    );
  }

  const educationCount = await prisma.userEducation.count({
    where: { userId },
  });

  const completenessResult = computeCompleteness({
    dateOfBirth: profile?.dateOfBirth ?? null,
    educationCount,
    category: profile?.category ?? null,
    gender: profile?.gender ?? null,
    phoneNumber: profile?.phoneNumber ?? null,

    preferenceCount:
      (profile?.preferredRoles.length ?? 0) +
      (profile?.preferredEmploymentTypes.length ?? 0),

    sectorPrefCount:
      (profile?.preferredStateCodes.length ?? 0) +
      (profile?.preferredSectorSlugs.length ?? 0) +
      (profile?.preferredOrganizationSlugs.length ?? 0),
  });

  const checklist = completenessResult.items;

  const doneCount = checklist.filter((item) => item.done).length;

  const completeness = completenessResult.percent;

  const premium = isPremiumSubscription(user?.subscription);

  const matchesHref = premium
    ? "/jobs?sort=relevance&eligible=1"
    : "/jobs?sort=relevance";

  const fits = (picks?.items ?? []).filter((item) => item.eligible);

  const topMatches = fits.slice(0, 5);

  const firstName = user?.name?.split(" ")[0] ?? "there";

  let matchesBody: React.ReactNode;

  if (!picks) {
    matchesBody = (
      <Note>
        Your matches could not be loaded just now. Please refresh in a moment.
      </Note>
    );
  } else if (picks.status === "no-profile" || picks.incomplete) {
    matchesBody = (
      <Note>
        Add your qualification and date of birth to see jobs that fit you.{" "}
        <Link
          href="/profile"
          className="font-semibold text-primary-600 underline"
        >
          Complete profile
        </Link>
      </Note>
    );
  } else if (topMatches.length === 0) {
    matchesBody = (
      <Note>
        No open jobs match your profile right now. New ones appear here as soon
        as they are posted.
      </Note>
    );
  } else {
    matchesBody = <RecommendedList items={topMatches} />;
  }

  return (
    <main className="page-x mx-auto w-full max-w-7xl py-7 md:py-10">
      {/* Welcome header */}
      <header className="mb-8 flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-primary-600">
            <Sparkles size={14} />
            Your career workspace
          </div>

          <h1 className="page-title text-neutral-900">
            Welcome back, {firstName}
          </h1>

          <p className="mt-2 text-sm text-neutral-500">
            Your career journey, progress and opportunities at a glance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {premium ? (
            <span className="inline-flex items-center gap-2 rounded-lg border border-primary-100 bg-primary-50 px-3 py-2 text-xs font-semibold text-primary-700">
              <Crown size={14} />
              Premium member
              {user?.subscription?.expiresAt
                ? ` · Until ${formatShortDate(user.subscription.expiresAt)}`
                : ""}
            </span>
          ) : (
            <Link
              href="/pricing"
              className="inline-flex items-center gap-2 rounded-lg border border-neutral-200 bg-neutral-0 px-3 py-2 text-xs font-semibold text-neutral-700 transition-colors hover:border-primary-100 hover:bg-primary-50"
            >
              <Crown size={14} className="text-accent-amber" />
              Explore Premium
              <ArrowUpRight size={13} />
            </Link>
          )}

          {user?.role === "ADMIN" && (
            <Link
              href="/admin"
              className="inline-flex items-center gap-2 rounded-lg border border-neutral-200 bg-neutral-0 px-3 py-2 text-xs font-semibold text-neutral-700 transition-colors hover:bg-neutral-50"
            >
              <ShieldCheck size={14} />
              Admin panel
            </Link>
          )}
        </div>
      </header>

      {/* KPI cards */}
      <section className="mb-8">
        <div className="mb-4">
          <h2 className="text-sm font-bold text-neutral-900">Your overview</h2>

          <p className="mt-1 text-xs text-neutral-500">
            A snapshot of your career activity
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
          <Kpi
            icon={<Briefcase size={19} />}
            tint="bg-primary-50 text-primary-600"
            value={
              picks && picks.status === "ok" && !picks.incomplete
                ? String(fits.length)
                : "-"
            }
            label="Jobs matching your profile"
            href={matchesHref}
          />

          <Kpi
            icon={<Bookmark size={19} />}
            tint="bg-neutral-100 text-accent-purple"
            value={String(savedCount)}
            label="Saved jobs"
            href="/saved-jobs"
          />

          <Kpi
            icon={<ClipboardList size={19} />}
            tint="bg-neutral-100 text-accent-orange"
            value={String(applications.length)}
            label="Applications tracked"
            href="/applications"
          />

          <Kpi
            icon={<TrendingUp size={19} />}
            tint="bg-primary-50 text-primary-600"
            value={`${completeness}%`}
            label="Profile completion"
            href="/profile"
          />
        </div>
      </section>

      {/* Main dashboard grid */}
      <div className="grid items-start gap-6 xl:grid-cols-3">
        {/* Main column */}
        <div className="min-w-0 space-y-6 xl:col-span-2">
          {/* Recommended jobs */}
          <Panel
            title="Recommended for you"
            subtitle="Opportunities selected based on your profile"
            highlight
            action={{
              href: matchesHref,
              label: "View all",
            }}
          >
            {matchesBody}
          </Panel>

          {/* Schedule notices */}
          {notices.length > 0 && (
            <Panel
              title="Schedule updates"
              subtitle="Important changes to your saved jobs"
              action={{
                href: "/saved-jobs",
                label: "Saved jobs",
              }}
            >
              <div className="divide-y divide-neutral-100">
                {notices.map((notice, index) => (
                  <Link
                    key={index}
                    href={`/jobs/${notice.jobSlug}`}
                    className="group flex items-start gap-3 px-5 py-4 transition-colors hover:bg-neutral-50"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-neutral-100 text-accent-orange">
                      <CalendarDays size={17} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-neutral-900 group-hover:text-primary-600">
                        {notice.jobTitle}
                      </p>

                      <p className="mt-1 text-xs leading-relaxed text-neutral-500">
                        {notice.text}
                      </p>
                    </div>

                    <ArrowUpRight
                      size={15}
                      className="mt-1 shrink-0 text-neutral-400"
                    />
                  </Link>
                ))}
              </div>
            </Panel>
          )}

          {/* Mock test progress */}
          <MockProgressCard userId={userId} />

          {/* Application tracker */}
          <Panel
            title="Application tracker"
            subtitle="Follow your recruitment journey"
            action={{
              href: "/applications",
              label: "Manage all",
            }}
          >
            {applications.length === 0 ? (
              <Note>
                You are not tracking any applications yet. Open a job and mark
                it as applied to follow it here.
              </Note>
            ) : (
              <div className="p-5">
                {/* Stage distribution */}
                <div className="flex flex-wrap gap-2">
                  {STAGES.map((stage) => (
                    <span
                      key={stage.id}
                      className={`rounded-md px-3 py-1.5 text-xs font-semibold ${stage.tone}`}
                    >
                      {stage.label}: {stageCounts.get(stage.id) ?? 0}
                    </span>
                  ))}
                </div>

                {/* Distribution bar */}
                <div className="mt-4 flex h-2 overflow-hidden rounded-full bg-neutral-100">
                  {STAGES.map((stage) => {
                    const count = stageCounts.get(stage.id) ?? 0;

                    return count > 0 ? (
                      <div
                        key={stage.id}
                        className={stage.color}
                        style={{
                          width: `${(count / applications.length) * 100}%`,
                        }}
                      />
                    ) : null;
                  })}
                </div>

                {/* Recent applications */}
                <div className="mt-5">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
                      Recent activity
                    </h3>

                    <span className="text-xs text-neutral-400">
                      Latest {recent.length}
                    </span>
                  </div>

                  <div className="divide-y divide-neutral-100">
                    {recent.map((application) => {
                      const job = jobById.get(application.notificationId);

                      const stage = STAGE_BY_ID.get(application.status);

                      return (
                        <div
                          key={application.id}
                          className="flex items-center justify-between gap-3 py-3"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-neutral-100 text-neutral-500">
                              <Briefcase size={16} />
                            </div>

                            <div className="min-w-0">
                              {job ? (
                                <Link
                                  href={`/jobs/${job.slug}`}
                                  className="block truncate text-sm font-semibold text-neutral-900 hover:text-primary-600"
                                >
                                  {job.title}
                                </Link>
                              ) : (
                                <p className="truncate text-sm font-medium text-neutral-500">
                                  This job is no longer listed
                                </p>
                              )}

                              <p className="mt-1 truncate text-xs text-neutral-500">
                                {job?.organization?.name ?? ""}
                                {job ? " · " : ""}
                                {formatShortDate(application.appliedAt)}
                              </p>
                            </div>
                          </div>

                          <span
                            className={`shrink-0 rounded-md px-2.5 py-1 text-2xs font-semibold ${
                              stage?.tone ?? "bg-neutral-100 text-neutral-600"
                            }`}
                          >
                            {stage?.label ?? application.status}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </Panel>
        </div>

        {/* Sidebar */}
        <aside className="min-w-0 space-y-6">
          {/* Profile completeness */}
          <Panel
            title="Profile strength"
            subtitle="Complete your profile to improve job matches"
          >
            <div className="p-5">
              <div className="flex items-center gap-4">
                <div className="relative flex h-20 w-20 shrink-0 items-center justify-center">
                  <svg viewBox="0 0 100 100" className="h-20 w-20 -rotate-90">
                    <circle
                      cx="50"
                      cy="50"
                      r="42"
                      fill="none"
                      stroke="var(--color-neutral-100)"
                      strokeWidth="9"
                    />

                    <circle
                      cx="50"
                      cy="50"
                      r="42"
                      fill="none"
                      stroke="var(--color-primary-600)"
                      strokeWidth="9"
                      strokeLinecap="round"
                      strokeDasharray={`${(completeness / 100) * 264} 264`}
                    />
                  </svg>

                  <span className="absolute text-lg font-bold text-neutral-900">
                    {completeness}%
                  </span>
                </div>

                <div className="min-w-0">
                  <p className="text-sm font-bold text-neutral-900">
                    {completeness === 100
                      ? "Profile complete!"
                      : completeness >= 70
                        ? "Almost there!"
                        : "Keep improving"}
                  </p>

                  <p className="mt-1 text-xs leading-relaxed text-neutral-500">
                    {doneCount} of {checklist.length} profile sections
                    completed.
                  </p>
                </div>
              </div>

              <div className="mt-5 h-2 overflow-hidden rounded-full bg-neutral-100">
                <div
                  className="h-full rounded-full bg-primary-600 transition-all duration-500"
                  style={{
                    width: `${completeness}%`,
                  }}
                />
              </div>

              <div className="mt-5">
                <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-neutral-500">
                  Profile checklist
                </h3>

                <ul className="space-y-3">
                  {checklist.map((item) => (
                    <li key={item.label} className="flex items-center gap-2.5">
                      {item.done ? (
                        <CheckCircle2
                          size={16}
                          className="shrink-0 text-accent-green"
                        />
                      ) : (
                        <Circle
                          size={16}
                          className="shrink-0 text-neutral-400"
                        />
                      )}

                      <span
                        className={`text-xs ${
                          item.done
                            ? "text-neutral-400 line-through"
                            : "font-medium text-neutral-700"
                        }`}
                      >
                        {item.label}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              {doneCount < checklist.length && (
                <Link
                  href="/profile"
                  className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-primary-600 px-4 py-3 text-xs font-semibold text-white transition-colors hover:bg-primary-700"
                >
                  Complete your profile
                  <ArrowUpRight size={14} />
                </Link>
              )}

              {doneCount === checklist.length && (
                <div className="mt-5 flex items-center gap-2 rounded-lg bg-neutral-50 p-3 text-xs font-semibold text-accent-green">
                  <CheckCircle2 size={16} />
                  All profile sections completed
                </div>
              )}
            </div>
          </Panel>

          {/* Premium content */}
          {premium ? (
            <PremiumDashboardCards />
          ) : (
            <Panel title="Unlock more opportunities">
              <div className="p-5">
                <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
                  <Crown size={22} />
                </div>

                <h3 className="text-sm font-bold text-neutral-900">
                  Make your job search smarter
                </h3>

                <p className="mt-2 text-xs leading-relaxed text-neutral-500">
                  Get deadline reminders for saved jobs closing in the next two
                  weeks, along with additional Premium features.
                </p>

                <Link
                  href="/pricing"
                  className="mt-5 flex items-center justify-center gap-2 rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-3 text-xs font-semibold text-neutral-700 transition-colors hover:border-primary-100 hover:bg-primary-50 hover:text-primary-700"
                >
                  Explore Premium
                  <ArrowUpRight size={14} />
                </Link>
              </div>
            </Panel>
          )}

          {/* Quick navigation */}
          <Panel title="Quick access">
            <div className="divide-y divide-neutral-100">
              {[
                {
                  label: "Browse jobs",
                  description: "Explore new opportunities",
                  href: "/jobs",
                  icon: <Briefcase size={17} />,
                },
                {
                  label: "Saved jobs",
                  description: "Your bookmarked opportunities",
                  href: "/saved-jobs",
                  icon: <Bookmark size={17} />,
                },
                {
                  label: "My applications",
                  description: "Track your application status",
                  href: "/applications",
                  icon: <ClipboardList size={17} />,
                },
                {
                  label: "My profile",
                  description: "Manage your career details",
                  href: "/profile",
                  icon: <Target size={17} />,
                },
              ].map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="group flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-neutral-50"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-neutral-100 text-neutral-600 transition-colors group-hover:bg-primary-50 group-hover:text-primary-600">
                    {item.icon}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-neutral-900">
                      {item.label}
                    </p>

                    <p className="mt-0.5 truncate text-2xs text-neutral-500">
                      {item.description}
                    </p>
                  </div>

                  <ArrowUpRight
                    size={15}
                    className="shrink-0 text-neutral-400 transition-colors group-hover:text-primary-600"
                  />
                </Link>
              ))}
            </div>
          </Panel>
        </aside>
      </div>
    </main>
  );
}
