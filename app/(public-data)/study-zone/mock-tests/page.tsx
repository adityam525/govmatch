import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import { DIFFICULTIES } from "@/lib/mock-difficulty";
import MockFilters from "@/components/mock/MockFilters";
import StartTestButton from "@/components/mock/StartTestButton";

export const dynamic = "force-dynamic";

export const metadata: Metadata = pageMetadata({
  title: "Mock tests",
  description:
    "Practice mock tests for government exams, filtered by exam, organization, state, stage and difficulty.",
  path: "/study-zone/mock-tests",
});

// Search across all relevant test fields.
function matchesSearch(
  t: {
    title: string;
    description: string | null;
    difficulty: string | null;
    examLevel: { name: string } | null;
    notification: {
      title: string;
      organization: { name: string } | null;
    } | null;
  },
  search?: string,
) {
  const words = (search ?? "").toLowerCase().split(/\s+/).filter(Boolean);

  if (!words.length) return true;

  const haystack = [
    t.title,
    t.description,
    t.difficulty,
    t.examLevel?.name,
    t.notification?.title,
    t.notification?.organization?.name,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  return words.every((word) => haystack.includes(word));
}

interface Props {
  searchParams: Promise<{ [key: string]: string | undefined }>;
}

export default async function MockCataloguePage({ searchParams }: Props) {
  const q = await searchParams;

  const [tests, jobRows, orgRows, stateRows, levelRows] = await Promise.all([
    prisma.mockTest.findMany({
      where: { userId: null, published: true },
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        title: true,
        description: true,
        durationMinutes: true,
        difficulty: true,
        sections: {
          select: {
            _count: {
              select: { questions: true },
            },
          },
        },
        examLevel: {
          select: { name: true },
        },
        notification: {
          select: {
            slug: true,
            title: true,
            organization: {
              select: { slug: true, name: true },
            },
            states: {
              select: { code: true },
            },
          },
        },
      },
    }),

    prisma.notification.findMany({
      where: { published: true },
      select: { slug: true, title: true },
      orderBy: { title: "asc" },
    }),

    prisma.organization.findMany({
      select: { slug: true, name: true },
      orderBy: { name: "asc" },
    }),

    prisma.state.findMany({
      select: { code: true, name: true },
      orderBy: { name: "asc" },
    }),

    prisma.examLevel.findMany({
      select: { name: true },
      distinct: ["name"],
      orderBy: { name: "asc" },
    }),
  ]);

  const shown = tests.filter(
    (t) =>
      (!q.job || t.notification?.slug === q.job) &&
      (!q.organization ||
        t.notification?.organization?.slug === q.organization) &&
      (!q.state || t.notification?.states.some((s) => s.code === q.state)) &&
      (!q.level || t.examLevel?.name === q.level) &&
      (!q.difficulty || t.difficulty === q.difficulty) &&
      matchesSearch(t, q.search),
  );

  const totalQuestions = shown.reduce(
    (total, test) =>
      total +
      test.sections.reduce(
        (count, section) => count + section._count.questions,
        0,
      ),
    0,
  );

  return (
    <main className="page-x mx-auto w-full max-w-7xl py-6 sm:py-10">
      <section className="relative mb-8 overflow-hidden py-8 sm:py-10">
        <div className="relative z-10 max-w-2xl">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-primary-100 bg-white px-3 py-1.5 text-2xs font-semibold text-primary-700 shadow-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-accent-green" />
            YOUR EXAM PREPARATION HUB
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-neutral-900 sm:text-3xl">
            Practice smarter.
            <span className="block text-primary-600">Perform better.</span>
          </h1>

          <p className="mt-3 max-w-lg text-sm leading-6 text-neutral-600 sm:text-base">
            Prepare for your dream government job with carefully curated mock
            tests. Build confidence, improve accuracy and track your
            preparation.
          </p>

          <div className="mt-7 flex flex-wrap gap-3">
            <div className="rounded-xl border border-neutral-200 bg-white px-4 py-3 shadow-sm">
              <p className="text-xl font-bold text-neutral-900">
                {shown.length}
              </p>
              <p className="text-2xs font-medium text-neutral-500">
                Available tests
              </p>
            </div>

            <div className="rounded-xl border border-neutral-200 bg-white px-4 py-3 shadow-sm">
              <p className="text-xl font-bold text-neutral-900">
                {totalQuestions.toLocaleString("en-IN")}
              </p>
              <p className="text-2xs font-medium text-neutral-500">
                Total questions
              </p>
            </div>

            <div className="rounded-xl border border-neutral-200 bg-white px-4 py-3 shadow-sm">
              <p className="text-xl font-bold text-neutral-900">
                {jobRows.length}
              </p>
              <p className="text-2xs font-medium text-neutral-500">
                Exam categories
              </p>
            </div>
          </div>
        </div>

        <div className="pointer-events-none absolute -right-12 -top-16 hidden h-64 w-64 rounded-full border-[32px] border-primary-100/60 sm:block" />

        <div className="pointer-events-none absolute -bottom-20 right-28 hidden h-48 w-48 rounded-full bg-primary-100/50 blur-2xl sm:block" />
      </section>

      {/* Filters */}
      <section className="mb-8 rounded-2xl border border-neutral-200 bg-white p-4 shadow-[var(--shadow-card)] sm:p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-neutral-900">
              Find your mock test
            </h2>
            <p className="mt-1 text-xs text-neutral-500">
              Filter tests by exam, organization, state and difficulty.
            </p>
          </div>

          <div className="hidden h-10 w-10 items-center justify-center rounded-xl bg-primary-50 text-primary-600 sm:flex">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              className="h-5 w-5"
              aria-hidden="true"
            >
              <path d="M4 6h16M7 12h10m-7 6h4" strokeLinecap="round" />
            </svg>
          </div>
        </div>

        <Suspense fallback={null}>
          <MockFilters
            jobs={jobRows.map((j) => ({
              id: j.slug,
              label: j.title,
            }))}
            organizations={orgRows.map((o) => ({
              id: o.slug,
              label: o.name,
            }))}
            states={stateRows.map((s) => ({
              id: s.code,
              label: s.name,
            }))}
            levels={levelRows.map((l) => ({
              id: l.name,
              label: l.name,
            }))}
            difficulties={DIFFICULTIES.map((d) => ({
              id: d.code,
              label: d.label,
            }))}
          />
        </Suspense>
      </section>

      {/* Catalogue */}
      <section>
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-neutral-900">
              Explore mock tests
            </h2>
            <p className="mt-1 text-sm text-neutral-500">
              Choose a test and start your preparation.
            </p>
          </div>

          <span className="rounded-full bg-neutral-100 px-3 py-1.5 text-xs font-semibold text-neutral-600">
            {shown.length} {shown.length === 1 ? "test" : "tests"} found
          </span>
        </div>

        {/* Empty state */}
        {shown.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-neutral-200 bg-neutral-50 px-5 py-16 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-neutral-400 shadow-sm">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                className="h-7 w-7"
                aria-hidden="true"
              >
                <circle cx="10.5" cy="10.5" r="6.5" />
                <path d="m16 16 4 4M8 10.5h5" strokeLinecap="round" />
              </svg>
            </div>

            <h3 className="mt-4 text-base font-bold text-neutral-900">
              No tests found
            </h3>

            <p className="mx-auto mt-1 max-w-sm text-sm text-neutral-500">
              We couldn't find any tests matching your filters. Try changing
              your search criteria.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((t) => {
              const diff = DIFFICULTIES.find((d) => d.code === t.difficulty);

              const questionCount = t.sections.reduce(
                (count, section) => count + section._count.questions,
                0,
              );

              return (
                <article
                  key={t.id}
                  className="group flex flex-col rounded-2xl border border-neutral-200 bg-white p-5 shadow-[var(--shadow-card)] transition-all duration-200 hover:-translate-y-1 hover:border-primary-200 hover:shadow-lg"
                >
                  {/* Organization */}
                  <div className="flex items-center justify-between gap-2">
                    {t.notification?.organization ? (
                      <span className="max-w-[75%] truncate rounded-md bg-primary-50 px-2.5 py-1 text-2xs font-bold uppercase tracking-wide text-primary-700">
                        {t.notification.organization.name}
                      </span>
                    ) : (
                      <span className="rounded-md bg-neutral-100 px-2.5 py-1 text-2xs font-semibold text-neutral-500">
                        Practice test
                      </span>
                    )}

                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600 transition-colors group-hover:bg-primary-600 group-hover:text-white">
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        className="h-5 w-5"
                        aria-hidden="true"
                      >
                        <path d="M8 4h8l4 4v12H4V4h4Z" strokeLinejoin="round" />
                        <path
                          d="M14 4v5h6M8 13h8M8 17h6"
                          strokeLinecap="round"
                        />
                      </svg>
                    </div>
                  </div>

                  {/* Test details */}
                  <div className="mt-4">
                    <h3 className="line-clamp-2 min-h-12 text-base font-bold leading-6 text-neutral-900 transition-colors group-hover:text-primary-700">
                      {t.title}
                    </h3>

                    {t.notification && (
                      <Link
                        href={`/jobs/${t.notification.slug}`}
                        className="mt-2 block truncate text-xs font-medium text-neutral-500 transition-colors hover:text-primary-600"
                      >
                        For: {t.notification.title}
                      </Link>
                    )}

                    {t.description && (
                      <p className="mt-3 line-clamp-2 min-h-10 text-sm leading-5 text-neutral-600">
                        {t.description}
                      </p>
                    )}
                  </div>

                  {/* Difficulty and exam level */}
                  <div className="mt-5 flex flex-wrap gap-2">
                    {diff && (
                      <span
                        className={`rounded-lg px-2.5 py-1 text-2xs font-semibold ${diff.tone}`}
                      >
                        {diff.label}
                      </span>
                    )}

                    {t.examLevel && (
                      <span className="rounded-lg bg-violet-50 px-2.5 py-1 text-2xs font-semibold text-accent-purple">
                        {t.examLevel.name}
                      </span>
                    )}
                  </div>

                  {/* Test statistics */}
                  <div className="mt-5 grid grid-cols-2 gap-2">
                    {/* Questions */}
                    <div className="flex items-center gap-2 rounded-xl bg-neutral-50 p-3">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-primary-600 shadow-sm">
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          className="h-4 w-4"
                          aria-hidden="true"
                        >
                          <path
                            d="M9 5H5v14h14V5h-4M9 3h6v4H9zM8 12h8M8 16h5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </div>

                      <div className="min-w-0">
                        <p className="text-sm font-bold text-neutral-900">
                          {questionCount}
                        </p>
                        <p className="text-2xs text-neutral-500">Questions</p>
                      </div>
                    </div>

                    {/* Duration */}
                    <div className="flex items-center gap-2 rounded-xl bg-neutral-50 p-3">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-accent-orange shadow-sm">
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          className="h-4 w-4"
                          aria-hidden="true"
                        >
                          <circle cx="12" cy="12" r="9" />
                          <path
                            d="M12 7v5l3 2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </div>

                      <div className="min-w-0">
                        <p className="text-sm font-bold text-neutral-900">
                          {t.durationMinutes} min
                        </p>
                        <p className="text-2xs text-neutral-500">Duration</p>
                      </div>
                    </div>
                  </div>

                  {/* Start test */}
                  <div className="mt-auto border-t border-neutral-100 pt-5">
                    <StartTestButton testId={t.id} />
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
