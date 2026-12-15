"use client";

import Select from "@/components/ui/Select";
import { useEffect, useRef, useState } from "react";
import {
  ShieldCheck,
  Save,
  AlertTriangle,
  AlertCircle,
  CheckCircle2,
  Circle,
  ChevronRight,
  UserRound,
  GraduationCap,
  BriefcaseBusiness,
  MapPin,
  Ruler,
  Accessibility,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";

import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import DeleteAccountButton from "@/components/profile/DeleteAccountButton";

import EducationFields, {
  rowHasContent,
  rowsFromSaved,
  rowsToPayload,
  validateRows,
  type EducationRowState,
} from "@/components/profile/EducationFields";

import PreferencesFields from "@/components/profile/PreferencesFields";

import SpecialCategoriesFields, {
  FEMALE_ONLY_STATUSES,
  type SpecialState,
} from "@/components/profile/SpecialCategoriesFields";

import ExtraProfileFields, {
  type ExtraState,
} from "@/components/profile/ExtraProfileFields";

import RecruiterPrefs from "@/components/profile/RecruiterPrefs";
import { computeCompleteness } from "@/lib/profile-completeness";
import { useAuth } from "@/features/auth/hooks";

type SectionStatus = "required" | "done" | "added" | "optional";

// Theme-based input styling
const baseInput =
  "h-11 w-full rounded-xl border border-neutral-200 bg-neutral-0 px-3.5 text-sm text-neutral-900 outline-none transition-all placeholder:text-neutral-400 hover:border-neutral-400 focus:border-primary-500 focus:ring-4 focus:ring-primary-100";

const fieldClass = (missing: boolean) =>
  `${baseInput} ${
    missing
      ? "border-warning bg-neutral-50 focus:border-warning focus:ring-0"
      : ""
  }`;

const EMPTY_EXTRA: ExtraState = {
  experienceYears: "",
  certifications: [],
  domicileStateCode: "",
  preferredStateCodes: [],
  heightCm: "",
  chestCm: "",
  typingEnglishWpm: "",
  typingHindiWpm: "",
  shorthandEnglishWpm: "",
  drivingExperienceYears: "",
  preferredSectorSlugs: [],
  preferredOrganizationSlugs: [],
};

const serialize = (parts: unknown, rows: EducationRowState[]) =>
  JSON.stringify({
    parts,
    rows: rows.map(({ key: _key, ...rest }) => rest),
  });

const inRange = (value: string, min: number, max: number) =>
  value === "" ||
  (Number.isInteger(Number(value)) &&
    Number(value) >= min &&
    Number(value) <= max);

// Section configuration
const SECTION_CONFIG = [
  { id: "personal", label: "Personal details", icon: UserRound },
  { id: "education", label: "Education", icon: GraduationCap },
  { id: "work", label: "Work and skills", icon: BriefcaseBusiness },
  { id: "location", label: "Location", icon: MapPin },
  { id: "physical", label: "Physical details", icon: Ruler },
  { id: "special", label: "Special categories", icon: Accessibility },
  { id: "preferences", label: "Job preferences", icon: SlidersHorizontal },
];

// Required field indicator
function RequiredTag() {
  return (
    <span className="ml-2 inline-flex items-center rounded-full bg-warning/10 px-2 py-0.5 text-2xs font-semibold text-accent-amber">
      Required
    </span>
  );
}

// Redesigned section navigation
function SectionIndex({
  items,
}: {
  items: { id: string; label: string; status: SectionStatus }[];
}) {
  const go = (id: string) => {
    document
      .getElementById(id)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const getStatusIcon = (status: SectionStatus) => {
    if (status === "required") {
      return <AlertCircle size={16} className="shrink-0 text-accent-amber" />;
    }

    if (status === "optional") {
      return <Circle size={16} className="shrink-0 text-neutral-400" />;
    }

    return <CheckCircle2 size={16} className="shrink-0 text-success" />;
  };

  const completedCount = items.filter(
    (item) => item.status === "done" || item.status === "added",
  ).length;

  return (
    <>
      {/* Desktop navigation */}
      <aside className="hidden lg:block">
        <nav
          aria-label="Profile sections"
          className="sticky top-[calc(var(--shell-top,4rem)_+_1.5rem)] overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-0 shadow-card"
        >
          <div className="border-b border-neutral-100 bg-neutral-50 p-4">
            <div className="flex items-center gap-2">
              <Sparkles size={16} className="text-primary-600" />
              <h3 className="text-sm font-bold text-neutral-900">
                Your profile
              </h3>
            </div>

            <p className="mt-1 text-xs text-neutral-500">
              {completedCount} of {items.length} sections completed
            </p>
          </div>

          <div className="p-2">
            {items.map((item, index) => {
              const config = SECTION_CONFIG.find(
                (section) => section.id === item.id,
              );

              const Icon = config?.icon ?? Circle;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => go(item.id)}
                  className="group flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition-colors hover:bg-primary-50"
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-neutral-100 text-neutral-600 transition-colors group-hover:bg-primary-100 group-hover:text-primary-700">
                    <Icon size={16} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-neutral-900">
                      {item.label}
                    </p>

                    <p className="mt-0.5 text-2xs text-neutral-500">
                      {item.status === "required"
                        ? "Action needed"
                        : item.status === "done"
                          ? "Completed"
                          : item.status === "added"
                            ? "Information added"
                            : "Optional"}
                    </p>
                  </div>

                  {getStatusIcon(item.status)}

                  <ChevronRight
                    size={14}
                    className="shrink-0 text-neutral-400 transition-transform group-hover:translate-x-0.5"
                  />
                </button>
              );
            })}
          </div>
        </nav>
      </aside>

      {/* Mobile navigation */}
      <div className="mb-5 lg:hidden">
        <div className="mb-2 flex items-center justify-between">
          <p className="text-xs font-bold text-neutral-900">Profile sections</p>

          <span className="text-2xs text-neutral-500">
            {completedCount}/{items.length} completed
          </span>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => go(item.id)}
              className={`flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-medium transition-colors ${
                item.status === "required"
                  ? "border-warning bg-neutral-50 text-accent-amber"
                  : item.status === "done" || item.status === "added"
                    ? "border-primary-100 bg-primary-50 text-primary-700"
                    : "border-neutral-200 bg-neutral-0 text-neutral-600"
              }`}
            >
              {getStatusIcon(item.status)}
              {item.label}
            </button>
          ))}
        </div>
      </div>
    </>
  );
}

export default function ProfilePage() {
  const { user, isLoggedIn, loading: authLoading } = useAuth();

  const [personal, setPersonal] = useState({
    phoneNumber: "",
    dateOfBirth: "",
    gender: "",
    category: "",
    obcLayer: "",
  });

  const [special, setSpecial] = useState<SpecialState>({
    disabilityTypes: [],
    disabilityPercent: "",
    specialStatuses: [],
  });

  const [prefs, setPrefs] = useState<{
    roleIds: string[];
    types: string[];
  }>({
    roleIds: [],
    types: [],
  });

  const [extra, setExtra] = useState<ExtraState>(EMPTY_EXTRA);
  const [rows, setRows] = useState<EducationRowState[]>([]);

  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);

  const [message, setMessage] = useState<{
    kind: "ok" | "error";
    text: string;
  } | null>(null);

  const snapshot = useRef("");

  // Load profile information
  useEffect(() => {
    if (!user?.id) return;

    const id = user.id;
    let cancelled = false;

    setLoaded(false);

    Promise.all([
      fetch(`/api/users/${id}/profile`)
        .then((r) => r.json())
        .catch(() => null),

      fetch(`/api/users/${id}/education`)
        .then((r) => r.json())
        .catch(() => []),

      fetch(`/api/users/${id}/preferences`)
        .then((r) => r.json())
        .catch(() => null),
    ]).then(([profile, education, preferences]) => {
      if (cancelled) return;

      const p = profile && !profile.message ? profile : {};

      const nextPersonal = {
        phoneNumber: p.phoneNumber ?? "",
        dateOfBirth: p.dateOfBirth ? String(p.dateOfBirth).slice(0, 10) : "",
        gender: p.gender ?? "",
        category: p.category ?? "",
        obcLayer: p.obcLayer ?? "",
      };

      const nextSpecial: SpecialState = {
        disabilityTypes: p.disabilityTypes ?? [],
        disabilityPercent:
          p.disabilityPercent != null ? String(p.disabilityPercent) : "",
        specialStatuses: p.specialStatuses ?? [],
      };

      const nextPrefs = {
        roleIds: preferences?.preferredRoleIds ?? [],
        types: preferences?.preferredEmploymentTypes ?? [],
      };

      const nextExtra: ExtraState = {
        experienceYears:
          p.experienceYears != null ? String(p.experienceYears) : "",

        certifications: p.certifications ?? [],
        domicileStateCode: p.domicileStateCode ?? "",
        preferredStateCodes: p.preferredStateCodes ?? [],

        heightCm: p.heightCm != null ? String(p.heightCm) : "",

        chestCm: p.chestCm != null ? String(p.chestCm) : "",

        typingEnglishWpm:
          p.typingEnglishWpm != null ? String(p.typingEnglishWpm) : "",

        typingHindiWpm:
          p.typingHindiWpm != null ? String(p.typingHindiWpm) : "",

        shorthandEnglishWpm:
          p.shorthandEnglishWpm != null ? String(p.shorthandEnglishWpm) : "",

        drivingExperienceYears:
          p.drivingExperienceYears != null
            ? String(p.drivingExperienceYears)
            : "",

        preferredSectorSlugs: p.preferredSectorSlugs ?? [],
        preferredOrganizationSlugs: p.preferredOrganizationSlugs ?? [],
      };

      const nextRows = rowsFromSaved(Array.isArray(education) ? education : []);

      setPersonal(nextPersonal);
      setSpecial(nextSpecial);
      setPrefs(nextPrefs);
      setExtra(nextExtra);
      setRows(nextRows);

      snapshot.current = serialize(
        {
          nextPersonal,
          nextSpecial,
          nextPrefs,
          nextExtra,
        },
        nextRows,
      );

      setLoaded(true);
    });

    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  // Detect unsaved changes
  const dirty =
    loaded &&
    serialize(
      {
        nextPersonal: personal,
        nextSpecial: special,
        nextPrefs: prefs,
        nextExtra: extra,
      },
      rows,
    ) !== snapshot.current;

  useEffect(() => {
    if (!dirty) return;

    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };

    window.addEventListener("beforeunload", warn);

    return () => {
      window.removeEventListener("beforeunload", warn);
    };
  }, [dirty]);

  // Profile completeness
  const completeness = computeCompleteness({
    dateOfBirth: personal.dateOfBirth || null,

    educationCount: rows.filter((r) => r.qualificationId).length,

    category: personal.category || null,
    gender: personal.gender || null,
    phoneNumber: personal.phoneNumber || null,

    preferenceCount: prefs.roleIds.length + prefs.types.length,

    sectorPrefCount:
      extra.preferredStateCodes.length +
      extra.preferredSectorSlugs.length +
      extra.preferredOrganizationSlugs.length,
  });

  const needs = (key: string) =>
    completeness.items.some((i) => i.key === key && !i.done && i.required);

  const updatePersonal = (key: string, value: string) => {
    setPersonal((prev) => ({
      ...prev,
      [key]: value,
    }));

    setMessage(null);
  };

  // Section completion status
  const sections: {
    id: string;
    label: string;
    status: SectionStatus;
  }[] = [
    {
      id: "personal",
      label: "Personal details",
      status: needs("dob") || needs("category") ? "required" : "done",
    },
    {
      id: "education",
      label: "Education",
      status: needs("education") ? "required" : "done",
    },
    {
      id: "work",
      label: "Work and skills",
      status:
        extra.experienceYears || extra.certifications.length
          ? "added"
          : "optional",
    },
    {
      id: "location",
      label: "Location",
      status:
        extra.domicileStateCode || extra.preferredStateCodes.length
          ? "added"
          : "optional",
    },
    {
      id: "physical",
      label: "Physical details",
      status: extra.heightCm || extra.chestCm ? "added" : "optional",
    },
    {
      id: "special",
      label: "Special categories",
      status:
        special.disabilityTypes.length || special.specialStatuses.length
          ? "added"
          : "optional",
    },
    {
      id: "preferences",
      label: "Job preferences",
      status: prefs.roleIds.length || prefs.types.length ? "added" : "optional",
    },
  ];

  // Save profile
  const save = async () => {
    if (!user?.id) return;

    setMessage(null);

    const filled = rows.filter(rowHasContent);
    const today = new Date().toISOString().slice(0, 10);
    const digits = personal.phoneNumber.replace(/\D/g, "");

    const problem =
      (personal.dateOfBirth &&
      (personal.dateOfBirth > today || personal.dateOfBirth < "1930-01-01")
        ? "Enter a valid date of birth."
        : null) ??
      (personal.phoneNumber && (digits.length < 10 || digits.length > 13)
        ? "Enter a valid mobile number."
        : null) ??
      (special.disabilityTypes.length > 0 &&
      !inRange(special.disabilityPercent, 0, 100)
        ? "Disability percentage must be a whole number from 0 to 100."
        : null) ??
      (!inRange(extra.experienceYears, 0, 50)
        ? "Experience must be a whole number of years from 0 to 50."
        : null) ??
      (!inRange(extra.heightCm, 100, 230)
        ? "Height must be between 100 and 230 cm."
        : null) ??
      (!inRange(extra.chestCm, 50, 150)
        ? "Chest must be between 50 and 150 cm."
        : null) ??
      validateRows(filled);

    if (problem) {
      setMessage({
        kind: "error",
        text: problem,
      });

      return;
    }

    const id = user.id;

    const fail = (section: string, text: string, saved: string[]) => {
      setMessage({
        kind: "error",
        text: `${section}: ${text}${
          saved.length
            ? ` (${saved.join(" and ")} saved.)`
            : " Nothing was saved."
        }`,
      });
    };

    setSaving(true);

    const saved: string[] = [];

    try {
      // 1. Save education
      const educationRes = await fetch(`/api/users/${id}/education`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          items: rowsToPayload(filled),
        }),
      });

      const educationData = await educationRes.json().catch(() => ({}));

      if (!educationRes.ok) {
        return fail(
          "Education",
          educationData.message ?? "could not be saved.",
          saved,
        );
      }

      saved.push("education");

      // 2. Save personal and additional details
      const statuses = special.specialStatuses.filter(
        (s) =>
          !FEMALE_ONLY_STATUSES.includes(s) || personal.gender === "Female",
      );

      const profileRes = await fetch(`/api/users/${id}/profile`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...personal,

          disabilityTypes: special.disabilityTypes,

          disabilityPercent:
            special.disabilityTypes.length > 0 ? special.disabilityPercent : "",

          specialStatuses: statuses,

          experienceYears: extra.experienceYears,
          certifications: extra.certifications,

          domicileStateCode: extra.domicileStateCode,
          preferredStateCodes: extra.preferredStateCodes,

          heightCm: extra.heightCm,
          chestCm: extra.chestCm,

          typingEnglishWpm: extra.typingEnglishWpm,
          typingHindiWpm: extra.typingHindiWpm,
          shorthandEnglishWpm: extra.shorthandEnglishWpm,

          drivingExperienceYears: extra.drivingExperienceYears,

          preferredSectorSlugs: extra.preferredSectorSlugs,

          preferredOrganizationSlugs: extra.preferredOrganizationSlugs,
        }),
      });

      const profileData = await profileRes.json().catch(() => ({}));

      if (!profileRes.ok) {
        return fail(
          "Your details",
          profileData.message ?? "could not be saved.",
          saved,
        );
      }

      saved.push("your details");

      // 3. Save preferences
      const prefsRes = await fetch(`/api/users/${id}/preferences`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          preferredRoleIds: prefs.roleIds,
          preferredEmploymentTypes: prefs.types,
        }),
      });

      if (!prefsRes.ok) {
        return fail("Preferences", "could not be saved.", saved);
      }

      // Update local saved state
      const nextRows = rowsFromSaved(
        Array.isArray(educationData) ? educationData : [],
      );

      const nextSpecial = {
        ...special,
        specialStatuses: statuses,
      };

      setRows(nextRows);
      setSpecial(nextSpecial);

      snapshot.current = serialize(
        {
          nextPersonal: personal,
          nextSpecial,
          nextPrefs: prefs,
          nextExtra: extra,
        },
        nextRows,
      );

      setMessage({
        kind: "ok",
        text: "Profile saved successfully.",
      });
    } catch {
      fail("Network error", "please try again.", saved);
    } finally {
      setSaving(false);
    }
  };

  // Authentication loading
  if (authLoading) {
    return (
      <div className="page-x mx-auto max-w-5xl py-12">
        <div className="flex items-center gap-3 rounded-2xl border border-neutral-200 bg-neutral-0 p-6 shadow-card">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary-100 border-t-primary-600" />

          <p className="text-sm text-neutral-600">Loading your profile...</p>
        </div>
      </div>
    );
  }

  // Authentication required
  if (!isLoggedIn) {
    return (
      <div className="page-x mx-auto w-full max-w-5xl py-10">
        <Card padding="lg">
          <div className="flex items-center gap-3">
            <AlertCircle className="text-primary-600" size={22} />

            <p className="text-sm text-neutral-600">
              Please log in to view your profile.
            </p>
          </div>
        </Card>
      </div>
    );
  }

  const today = new Date().toISOString().slice(0, 10);
  const blocked = completeness.requiredMissing.length > 0;

  // Part 3 starts from here

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
      className="page-x mx-auto w-full max-w-6xl pb-8 pt-6 lg:pt-8"
    >
      {/* Profile header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="mb-2 flex items-center gap-2">
            <span className="rounded-full bg-primary-50 px-2.5 py-1 text-2xs font-semibold text-primary-700">
              ACCOUNT SETTINGS
            </span>
          </div>

          <h1 className="page-title text-neutral-900">My Profile</h1>

          <p className="mt-1 text-sm text-neutral-500">
            Manage your personal information and job preferences.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-neutral-200 bg-neutral-0 px-3 py-2 shadow-card">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
            <UserRound size={19} />
          </div>

          <div>
            <p className="text-2xs text-neutral-500">Profile status</p>
            <p className="text-xs font-bold text-neutral-900">
              {blocked ? "Incomplete" : "Ready for matching"}
            </p>
          </div>
        </div>
      </div>

      {/* Profile completion overview */}
      <section className="relative overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-0 p-5 shadow-card sm:p-6">
        <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
                <Sparkles size={19} />
              </div>

              <div>
                <h2 className="text-base font-bold text-neutral-900">
                  Profile completeness
                </h2>
                <p className="text-xs text-neutral-500">
                  A complete profile helps us find better job matches.
                </p>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-medium text-neutral-600">
                {blocked
                  ? `Still needed: ${completeness.requiredMissing.join(", ")}`
                  : completeness.missing.length > 0
                    ? `Optional: ${completeness.missing.join(", ")}`
                    : "Excellent! All profile details are complete."}
              </p>

              <span className="text-xs font-semibold text-neutral-900">
                {completeness.percent}% completed
              </span>
            </div>

            <div className="mt-2.5 h-2.5 overflow-hidden rounded-full bg-neutral-100">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  blocked ? "bg-primary-600" : "bg-success"
                }`}
                style={{
                  width: `${completeness.percent}%`,
                }}
              />
            </div>

            <div className="mt-3 flex items-center gap-2">
              {blocked ? (
                <AlertCircle size={15} className="shrink-0 text-accent-amber" />
              ) : (
                <CheckCircle2 size={15} className="shrink-0 text-success" />
              )}

              <p className="text-xs text-neutral-600">
                {blocked
                  ? "Complete the required information to activate job matching."
                  : "Your required profile information is complete."}
              </p>
            </div>
          </div>

          {/* Completion percentage */}
          <div className="flex shrink-0 items-center justify-center sm:px-5">
            <div className="relative flex h-24 w-24 items-center justify-center rounded-full border-[7px] border-neutral-100">
              <svg
                className="absolute inset-0 h-full w-full -rotate-90"
                viewBox="0 0 100 100"
              >
                <circle
                  cx="50"
                  cy="50"
                  r="43"
                  fill="none"
                  stroke="var(--color-primary-600)"
                  strokeWidth="7"
                  strokeLinecap="round"
                  strokeDasharray={`${(completeness.percent / 100) * 270} 270`}
                />
              </svg>

              <div className="text-center">
                <p className="text-2xl font-bold leading-none text-neutral-900">
                  {completeness.percent}%
                </p>
                <p className="mt-1 text-2xs text-neutral-500">Complete</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main profile layout */}
      <div className="mt-6 lg:grid lg:grid-cols-[minmax(0,1fr)_15rem] lg:items-start lg:gap-6">
        <div className="min-w-0 space-y-5">
          {/* Personal details */}
          <section
            id="personal"
            className="scroll-mt-6 overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-0 shadow-card"
          >
            {/* Section heading */}
            <div className="flex items-center gap-3 border-b border-neutral-100 px-5 py-4 sm:px-6">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
                <UserRound size={19} />
              </div>

              <div className="min-w-0 flex-1">
                <h2 className="text-base font-bold text-neutral-900">
                  Personal details
                </h2>

                <p className="mt-0.5 text-xs text-neutral-500">
                  Basic information used for job eligibility.
                </p>
              </div>

              {needs("dob") || needs("category") ? (
                <span className="shrink-0 rounded-full bg-warning/10 px-2.5 py-1 text-2xs font-semibold text-accent-amber">
                  Required
                </span>
              ) : (
                <CheckCircle2 size={18} className="shrink-0 text-success" />
              )}
            </div>

            {/* Fields */}
            <div className="grid gap-5 p-5 sm:grid-cols-2 sm:p-6">
              {/* Date of birth */}
              <label className="block">
                <span className="mb-2 flex items-center text-xs font-semibold text-neutral-700">
                  Date of birth
                  {needs("dob") && <RequiredTag />}
                </span>

                <input
                  type="date"
                  max={today}
                  value={personal.dateOfBirth}
                  onChange={(e) =>
                    updatePersonal("dateOfBirth", e.target.value)
                  }
                  className={fieldClass(needs("dob"))}
                />

                <span className="mt-1.5 block text-2xs text-neutral-500">
                  Used to determine age eligibility for jobs.
                </span>
              </label>

              {/* Category */}
              <label className="block">
                <span className="mb-2 flex items-center text-xs font-semibold text-neutral-700">
                  Category
                  {needs("category") && <RequiredTag />}
                </span>

                <div
                  className={
                    needs("category") ? "rounded-xl ring-2 ring-warning/30" : ""
                  }
                >
                  <Select
                    value={personal.category}
                    onChange={(v) => updatePersonal("category", v)}
                    options={[
                      { value: "", label: "Select category" },
                      { value: "General", label: "General" },
                      { value: "OBC", label: "OBC" },
                      { value: "SC", label: "SC" },
                      { value: "ST", label: "ST" },
                      { value: "EWS", label: "EWS" },
                    ]}
                  />
                </div>

                <span className="mt-1.5 block text-2xs text-neutral-500">
                  Select your applicable reservation category.
                </span>

                {personal.category === "OBC" && (
                  <div className="mt-4 rounded-xl border border-neutral-200 bg-neutral-50 p-3">
                    <span className="mb-2 block text-xs font-semibold text-neutral-700">
                      OBC layer
                    </span>

                    <Select
                      value={personal.obcLayer}
                      onChange={(v) => updatePersonal("obcLayer", v)}
                      options={[
                        {
                          value: "",
                          label: "Not sure / skip",
                        },
                        {
                          value: "NON_CREAMY",
                          label: "Non-Creamy Layer",
                        },
                        {
                          value: "CREAMY",
                          label: "Creamy Layer",
                        },
                      ]}
                    />

                    <p className="mt-2 text-2xs text-neutral-500">
                      Choose your applicable OBC classification.
                    </p>
                  </div>
                )}
              </label>

              {/* Gender */}
              <label className="block">
                <span className="mb-2 block text-xs font-semibold text-neutral-700">
                  Gender
                </span>

                <Select
                  value={personal.gender}
                  onChange={(v) => updatePersonal("gender", v)}
                  options={[
                    { value: "", label: "Select gender" },
                    { value: "Male", label: "Male" },
                    { value: "Female", label: "Female" },
                    { value: "Other", label: "Other" },
                  ]}
                />

                <span className="mt-1.5 block text-2xs text-neutral-500">
                  Used for applicable recruitment eligibility.
                </span>
              </label>

              {/* Mobile */}
              <label className="block">
                <span className="mb-2 block text-xs font-semibold text-neutral-700">
                  Mobile number
                </span>

                <input
                  type="tel"
                  value={personal.phoneNumber}
                  onChange={(e) =>
                    updatePersonal("phoneNumber", e.target.value)
                  }
                  placeholder="e.g. 9876543210"
                  className={fieldClass(false)}
                />

                <span className="mt-1.5 block text-2xs text-neutral-500">
                  Enter a valid contact number.
                </span>
              </label>
            </div>
          </section>

          {/* Education */}
          <div
            id="education"
            className="scroll-mt-6 overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-0 shadow-card"
          >
            <div className="flex items-center gap-3 border-b border-neutral-100 px-5 py-4 sm:px-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
                <GraduationCap size={19} />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-base font-bold text-neutral-900">
                  Education
                </h2>
                <p className="mt-0.5 text-xs text-neutral-500">
                  Add your qualifications and academic details.
                </p>
              </div>
              {needs("education") ? (
                <span className="rounded-full bg-warning/10 px-2.5 py-1 text-2xs font-semibold text-accent-amber">
                  Required
                </span>
              ) : (
                <CheckCircle2 size={18} className="text-success" />
              )}
            </div>

            <div className="p-5 sm:p-6">
              {loaded ? (
                <EducationFields
                  rows={rows}
                  highlight={needs("education")}
                  onChange={(next) => {
                    setRows(next);
                    setMessage(null);
                  }}
                />
              ) : (
                <p className="text-sm text-neutral-500">
                  Loading your education...
                </p>
              )}
            </div>
          </div>

          {/* Work and skills */}
          <section
            id="work"
            className="scroll-mt-6 overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-0 shadow-card"
          >
            <div className="border-b border-neutral-100 px-5 py-4 sm:px-6">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
                  <BriefcaseBusiness size={19} />
                </div>
                <div>
                  <h2 className="text-base font-bold text-neutral-900">
                    Work and skills
                  </h2>
                  <p className="mt-0.5 text-xs text-neutral-500">
                    Highlight your experience and professional skills.
                  </p>
                </div>
              </div>
            </div>

            <div className="p-5 sm:p-6">
              <ExtraProfileFields
                value={extra}
                onChange={(next) => {
                  setExtra(next);
                  setMessage(null);
                }}
              />
            </div>
          </section>

          {/* Location and recruiter preferences */}
          <section
            id="location"
            className="scroll-mt-6 overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-0 shadow-card"
          >
            <div className="border-b border-neutral-100 px-5 py-4 sm:px-6">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
                  <MapPin size={19} />
                </div>
                <div>
                  <h2 className="text-base font-bold text-neutral-900">
                    Location and recruitment preferences
                  </h2>
                  <p className="mt-0.5 text-xs text-neutral-500">
                    Choose preferred locations and recruitment sectors.
                  </p>
                </div>
              </div>
            </div>

            <div className="p-5 sm:p-6">
              <RecruiterPrefs
                value={extra}
                onChange={(next) => {
                  setExtra((e) => ({ ...e, ...next }));
                  setMessage(null);
                }}
              />
            </div>
          </section>

          {/* Physical details */}
          <div id="physical" className="scroll-mt-6">
            {/* Physical details are maintained by ExtraProfileFields.
                This anchor supports the section navigation. */}
          </div>

          {/* Special categories */}
          <section
            id="special"
            className="scroll-mt-6 overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-0 shadow-card"
          >
            <div className="border-b border-neutral-100 px-5 py-4 sm:px-6">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
                  <ShieldCheck size={19} />
                </div>
                <div>
                  <h2 className="text-base font-bold text-neutral-900">
                    Special categories
                  </h2>
                  <p className="mt-0.5 text-xs text-neutral-500">
                    Add applicable eligibility and reservation details.
                  </p>
                </div>
              </div>
            </div>

            <div className="p-5 sm:p-6">
              <SpecialCategoriesFields
                value={special}
                gender={personal.gender}
                onChange={(next) => {
                  setSpecial(next);
                  setMessage(null);
                }}
              />
            </div>
          </section>

          {/* Job preferences */}
          <section
            id="preferences"
            className="scroll-mt-6 overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-0 shadow-card"
          >
            <div className="border-b border-neutral-100 px-5 py-4 sm:px-6">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
                  <SlidersHorizontal size={19} />
                </div>
                <div>
                  <h2 className="text-base font-bold text-neutral-900">
                    Job preferences
                  </h2>
                  <p className="mt-0.5 text-xs text-neutral-500">
                    Tell us what kind of opportunities interest you.
                  </p>
                </div>
              </div>
            </div>

            <div className="p-5 sm:p-6">
              <PreferencesFields
                roleIds={prefs.roleIds}
                types={prefs.types}
                onChange={(next) => {
                  setPrefs(next);
                  setMessage(null);
                }}
              />
            </div>
          </section>
        </div>

        {/* Section navigation */}
        <aside className="mt-6 lg:mt-0">
          <div className="rounded-2xl border border-neutral-200 bg-neutral-0 p-4 shadow-card">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-bold text-neutral-900">
                Profile sections
              </h2>
              <span className="text-2xs font-semibold text-neutral-500">
                {
                  sections.filter(
                    (s) => s.status === "done" || s.status === "added",
                  ).length
                }
                /{sections.length}
              </span>
            </div>

            <SectionIndex items={sections} />

            <div className="mt-4 rounded-xl bg-primary-50 p-3">
              <div className="flex items-center gap-2 text-primary-700">
                <Sparkles size={15} />
                <span className="text-xs font-semibold">
                  Improve your profile
                </span>
              </div>
              <p className="mt-1 text-2xs leading-relaxed text-primary-700">
                Complete your information to improve job eligibility matching.
              </p>
            </div>
          </div>
        </aside>
      </div>

      {/* Sticky save bar */}
      <div className="sticky bottom-0 z-20 -mx-4 mt-6 border-t border-neutral-200 bg-neutral-0/95 px-4 py-3 shadow-card backdrop-blur sm:-mx-6 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            {message ? (
              <>
                {message.kind === "ok" ? (
                  <CheckCircle2 size={17} className="shrink-0 text-success" />
                ) : (
                  <AlertCircle size={17} className="shrink-0 text-danger" />
                )}
                <span
                  role="status"
                  aria-live="polite"
                  className={`text-xs ${
                    message.kind === "ok" ? "text-success" : "text-danger"
                  }`}
                >
                  {message.text}
                </span>
              </>
            ) : dirty ? (
              <>
                <Circle
                  size={9}
                  className="shrink-0 fill-accent-amber text-accent-amber"
                />
                <span className="text-xs text-neutral-600">
                  Unsaved changes
                </span>
              </>
            ) : (
              <span className="text-xs text-neutral-500">
                Your profile is up to date.
              </span>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Button
              type="submit"
              variant="primary"
              disabled={saving || !loaded || !dirty}
            >
              {saving ? (
                "Saving..."
              ) : (
                <>
                  <Save size={15} className="mr-2 inline" />
                  Save profile
                </>
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* Danger zone */}
      <section className="mt-8 overflow-hidden rounded-2xl border border-accent-red/20 bg-neutral-0 shadow-card">
        <div className="border-b border-accent-red/10 bg-accent-red/5 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-red/10 text-danger">
              <AlertTriangle size={19} />
            </div>
            <div>
              <h2 className="text-sm font-bold text-danger">Danger zone</h2>
              <p className="mt-0.5 text-xs text-neutral-500">
                Permanent account actions.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-neutral-900">
              Delete your account
            </p>
            <p className="mt-1 max-w-xl text-xs leading-relaxed text-neutral-500">
              Deleting your account is permanent and cannot be undone. All your
              saved jobs, applications and profile information will be removed.
            </p>
          </div>

          <div className="shrink-0">
            <DeleteAccountButton />
          </div>
        </div>
      </section>
    </form>
  );
}
