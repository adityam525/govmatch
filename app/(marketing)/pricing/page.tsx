import Link from "next/link";
import {
  Check,
  Sparkles,
  Crown,
  ArrowRight,
  Info,
  ShieldCheck,
  Zap,
} from "lucide-react";

import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";

const plans = [
  {
    name: "Free",
    price: "₹0",
    period: "forever",
    description: "Everything you need to discover and track job opportunities.",
    features: [
      "Jobs matched to your profile, with the reason for each match",
      "Save jobs and track your applications",
      "Dates and postponements for every job, in one schedule",
      "Mock tests from the study zone",
      "Your test history and score progress",
    ],
    cta: "Get started",
    href: "/signup",
    highlighted: false,
    icon: Zap,
  },
  {
    name: "Premium",
    price: "Not open yet",
    period: "",
    description:
      "More powerful tools for focused preparation and job discovery.",
    features: [
      "Everything in Free",
      "Show only jobs you are eligible for",
      "Deadline reminders on your dashboard",
      "Turn your own question papers (Word or text PDF) into private mock tests",
      "New tools as they are added",
    ],
    cta: "Ask for access",
    href: "/contact",
    highlighted: true,
    icon: Crown,
  },
];

export default function PricingPage() {
  return (
    <main className="min-h-screen bg-neutral-50">
      <div className="page-x mx-auto w-full max-w-7xl py-12 sm:py-16">
        {/* HEADER */}

        <header className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-primary-100 bg-primary-50 px-3 py-1.5 text-xs font-semibold text-primary-700">
            <Sparkles size={14} />
            Simple and transparent plans
          </span>

          <h1 className="mt-5 text-3xl font-bold tracking-tight text-neutral-900 sm:text-4xl">
            Choose the right plan for your career journey
          </h1>

          <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-neutral-600 sm:text-base">
            Free is complete for finding and tracking jobs. Premium adds
            powerful tools for serious preparation. Start free and explore more
            as you grow.
          </p>
        </header>

        {/* PRICING CARDS */}

        <section
          aria-label="Available pricing plans"
          className="mx-auto mt-10 grid max-w-4xl gap-6 md:grid-cols-2 md:gap-7"
        >
          {plans.map((plan) => {
            const Icon = plan.icon;

            return (
              <Card
                key={plan.name}
                padding="lg"
                className={`relative flex flex-col overflow-hidden ${
                  plan.highlighted
                    ? "border-2 border-primary-600 shadow-[var(--shadow-card)]"
                    : "border border-neutral-200"
                }`}
              >
                {/* PREMIUM ACCENT */}

                {plan.highlighted && (
                  <div className="absolute right-0 top-0 rounded-bl-xl bg-primary-600 px-4 py-2 text-2xs font-bold uppercase tracking-wide text-white">
                    Coming soon
                  </div>
                )}

                {/* PLAN HEADER */}

                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-xl ${
                      plan.highlighted
                        ? "bg-primary-50 text-primary-600"
                        : "bg-neutral-100 text-neutral-700"
                    }`}
                  >
                    <Icon size={22} />
                  </div>

                  <div>
                    <h2 className="text-lg font-bold text-neutral-900">
                      {plan.name}
                    </h2>

                    <p className="mt-0.5 text-xs text-neutral-500">
                      {plan.highlighted
                        ? "For serious preparation"
                        : "For every job seeker"}
                    </p>
                  </div>
                </div>

                {/* DESCRIPTION */}

                <p className="mt-5 min-h-10 text-sm leading-6 text-neutral-600">
                  {plan.description}
                </p>

                {/* PRICE */}

                <div className="mt-5 border-b border-neutral-100 pb-6">
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span
                      className={`font-bold tracking-tight ${
                        plan.highlighted
                          ? "text-xl text-primary-700"
                          : "text-3xl text-neutral-900"
                      }`}
                    >
                      {plan.price}
                    </span>

                    {plan.period && (
                      <span className="text-sm text-neutral-500">
                        / {plan.period}
                      </span>
                    )}
                  </div>

                  {plan.highlighted && (
                    <p className="mt-2 text-xs font-medium text-primary-700">
                      Availability will be announced soon.
                    </p>
                  )}
                </div>

                {/* FEATURES */}

                <div className="flex-1 pt-5">
                  <h3 className="mb-4 text-xs font-bold uppercase tracking-wider text-neutral-500">
                    What&apos;s included
                  </h3>

                  <ul className="space-y-4">
                    {plan.features.map((feature) => (
                      <li key={feature} className="flex items-start gap-3">
                        <span
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                            plan.highlighted
                              ? "bg-primary-50 text-primary-700"
                              : "bg-green-50 text-green-700"
                          }`}
                        >
                          <Check size={13} strokeWidth={2.5} />
                        </span>

                        <span className="text-sm leading-6 text-neutral-700">
                          {feature}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* CTA */}

                <div className="mt-8">
                  <Link href={plan.href} className="block">
                    <Button
                      variant={plan.highlighted ? "primary" : "secondary"}
                      fullWidth
                    >
                      <span className="inline-flex items-center justify-center gap-2">
                        {plan.cta}
                        <ArrowRight size={16} />
                      </span>
                    </Button>
                  </Link>

                  <p className="mt-3 text-center text-2xs text-neutral-500">
                    {plan.highlighted
                      ? "Contact us to request early access."
                      : "No payment required to get started."}
                  </p>
                </div>
              </Card>
            );
          })}
        </section>

        {/* PAYMENT INFORMATION */}

        <section className="mx-auto mt-8 max-w-4xl">
          <div className="flex items-start gap-3 rounded-xl border border-neutral-200 bg-white p-4 sm:p-5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
              <Info size={19} />
            </div>

            <div>
              <h2 className="text-sm font-bold text-neutral-900">
                Premium availability and payments
              </h2>

              <p className="mt-1 text-sm leading-6 text-neutral-600">
                Online payment is not available yet. Write to us from the
                contact page and we will set up Premium on your account.
              </p>

              <Link
                href="/contact"
                className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-primary-700 hover:text-primary-900"
              >
                Contact our team
                <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        </section>

        {/* TRUST FOOTER */}

        <div className="mt-10 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-xs text-neutral-500">
          <span className="inline-flex items-center gap-2">
            <ShieldCheck size={15} className="text-green-600" />
            Transparent plans
          </span>

          <span className="inline-flex items-center gap-2">
            <Check size={15} className="text-green-600" />
            Free plan available
          </span>
        </div>
      </div>
    </main>
  );
}
