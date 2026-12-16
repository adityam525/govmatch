import Link from "next/link";
import {
  ClipboardList,
  Image as ImageIcon,
  Keyboard,
  ArrowUpRight,
  GraduationCap,
  Sparkles,
  ChevronRight,
  Target,
} from "lucide-react";
import Card from "@/components/ui/Card";

const TONES = {
  blue: "bg-primary-50 text-primary-600",
  violet: "bg-primary-50 text-accent-purple",
  green: "bg-neutral-50 text-accent-green",
  orange: "bg-neutral-50 text-accent-orange",
  teal: "bg-primary-50 text-accent-sky",
  pink: "bg-neutral-50 text-accent-red",
} as const;

const cards = [
  {
    icon: ClipboardList,
    title: "Mock Tests",
    description:
      "Attempt exam-style tests with a timer, realistic interface and detailed performance analysis.",
    href: "/study-zone/mock-tests",
    tone: "blue",
    tag: "Test yourself",
  },
  {
    icon: ClipboardList,
    title: "Practice by Topic",
    description:
      "Strengthen individual topics with custom question sets and fresh numbers every time.",
    href: "/study-zone/practice",
    tone: "teal",
    tag: "Build concepts",
  },
  // {
  //   icon: FileText,
  //   title: "Previous Year Papers",
  //   description:
  //     "Explore previous exam papers and understand actual question patterns.",
  //   href: "/resources",
  //   tone: "violet",
  //   tag: "Past papers",
  // },
  // {
  //   icon: BookOpen,
  //   title: "Syllabus & Exam Pattern",
  //   description:
  //     "Understand the syllabus, marking scheme and exam structure before you begin.",
  //   href: "/resources",
  //   tone: "green",
  //   tag: "Exam guide",
  // },
  // {
  //   icon: Calculator,
  //   title: "GATE Score Estimator",
  //   description:
  //     "Estimate your GATE score for PSU recruitment and M.Tech admission.",
  //   href: "/resources/gate-calculator",
  //   tone: "orange",
  //   tag: "Score analysis",
  // },
  {
    icon: ImageIcon,
    title: "Photo & Signature Resizer",
    description:
      "Resize your photo or signature to match application requirements.",
    href: "/tools/photo-resizer",
    tone: "pink",
    tag: "Utility tool",
  },
  {
    icon: Keyboard,
    title: "Typing Speed Test",
    description:
      "Measure your typing speed and accuracy, and track your progress.",
    href: "/tools/typing-test",
    tone: "blue",
    tag: "Skill practice",
  },
] as const;

export default function StudyZonePage() {
  // const shown = visibleItems(
  //   cards,
  //   enabledFeatures(process.env.NEXT_PUBLIC_FEATURES),
  // );
  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-8">
      {/* Hero Section */}
      <section className="relative isolate mb-9 overflow-hidden py-9  sm:py-12  lg:py-14">
        {/* Decorative background elements */}
        <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full border-35 border-primary-100/70" />
        <div className="pointer-events-none absolute -bottom-28 right-44 h-64 w-64 rounded-full bg-primary-100/60 blur-3xl" />

        <div className="relative grid items-center gap-10 lg:grid-cols-[1.5fr_0.8fr]">
          <div className="max-w-2xl">
            <div className="mb-5 inline-flex items-center gap-2 rounded-md border border-primary-100 bg-neutral-0 px-3 py-1.5 text-xs font-semibold text-primary-600">
              <Sparkles size={14} />
              YOUR LEARNING SPACE
            </div>

            <h1 className="text-3xl font-bold leading-tight tracking-tight text-neutral-900 sm:text-4xl lg:text-5xl">
              Prepare smarter.
              <span className="mt-1 block text-primary-600">Achieve more.</span>
            </h1>

            <p className="mt-4 max-w-xl text-sm leading-7 text-neutral-600 sm:text-base">
              Your all-in-one study destination for government exam preparation.
              Practice questions, attempt mock tests, explore resources and
              build confidence at every step.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href="/study-zone/mock-tests"
                className="inline-flex items-center gap-2 rounded-lg bg-primary-600 px-5 py-3 text-sm font-semibold text-neutral-0 shadow-card transition-colors hover:bg-primary-700"
              >
                Start Practicing
                <ArrowUpRight size={17} />
              </Link>

              <Link
                href="/study-zone/practice"
                className="inline-flex items-center gap-2 rounded-lg border border-neutral-200 bg-neutral-0 px-5 py-3 text-sm font-semibold text-neutral-700 transition-colors hover:border-primary-100 hover:text-primary-600"
              >
                Explore Topics
                <ChevronRight size={17} />
              </Link>
            </div>
          </div>

          {/* Hero visual */}
          <div className="relative mx-auto hidden w-full max-w-sm lg:block">
            <div className="relative rounded-2xl border border-primary-100 bg-neutral-0 p-6 shadow-card">
              <div className="flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
                  <GraduationCap size={25} />
                </div>
                <span className="rounded-md bg-neutral-50 px-3 py-1 text-xs font-semibold text-accent-green">
                  Keep Learning
                </span>
              </div>

              <h3 className="mt-6 text-lg font-bold text-neutral-900">
                Your next milestone starts today.
              </h3>

              <p className="mt-2 text-sm leading-6 text-neutral-500">
                Every question you solve takes you one step closer to your goal.
              </p>

              <div className="mt-6 space-y-4">
                <div className="flex items-center gap-3 rounded-lg bg-primary-50 p-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-neutral-0 text-primary-600">
                    <Target size={19} />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-neutral-900">
                      Practice consistently
                    </p>
                    <p className="text-2xs text-neutral-500">
                      Build strong fundamentals
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-lg bg-neutral-50 p-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-neutral-0 text-accent-purple">
                    <ClipboardList size={19} />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-neutral-900">
                      Test your preparation
                    </p>
                    <p className="text-2xs text-neutral-500">
                      Improve with every attempt
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Content Section */}
      <section>
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-primary-600">
              STUDY RESOURCES
            </p>
            <h2 className="text-xl font-bold text-neutral-900 sm:text-2xl">
              Explore your learning tools
            </h2>
            <p className="mt-1 text-sm text-neutral-500">
              Everything you need to prepare, practice and improve.
            </p>
          </div>

          <span className="rounded-md bg-neutral-100 px-3 py-1.5 text-xs font-semibold text-neutral-600">
            {cards.length} tools available
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {cards.map((item) => {
            const Icon = item.icon;

            return (
              <Link
                key={item.title}
                href={item.href}
                className="group block h-full rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:ring-offset-2"
              >
                <Card
                  hoverable
                  padding="lg"
                  className="flex h-full flex-col border border-neutral-200 transition-all duration-200 group-hover:border-primary-100"
                >
                  <div className="flex items-start justify-between">
                    <div
                      className={`flex h-11 w-11 items-center justify-center rounded-lg ${TONES[item.tone]}`}
                    >
                      <Icon size={21} strokeWidth={1.8} />
                    </div>

                    <ArrowUpRight
                      size={18}
                      className="text-neutral-400 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary-600"
                    />
                  </div>

                  <div className="mt-5 flex-1">
                    <h3 className="text-sm font-semibold text-neutral-900">
                      {item.title}
                    </h3>

                    <p className="mt-2 text-xs leading-5 text-neutral-600">
                      {item.description}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-neutral-100 pt-3">
                    <span className="text-2xs font-medium text-neutral-500">
                      {item.tag}
                    </span>

                    <span className="flex items-center gap-1 text-xs font-semibold text-primary-600">
                      Explore
                      <ChevronRight
                        size={14}
                        className="transition-transform group-hover:translate-x-1"
                      />
                    </span>
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      </section>
    </main>
  );
}
