"use client";

import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Code2,
  GraduationCap,
  Plus,
  Target,
  X,
} from "lucide-react";
import {
  CAREER_GOAL_OPTIONS,
  SKILL_IMPROVEMENT_OPTIONS,
  TIMELINE_OPTIONS,
} from "@/data/roadmapData";
import type {
  AcademicYear,
  PreferredLanguage,
  SkillLevel,
  StudentProfile,
} from "@/types/mentor";

const ACADEMIC_YEARS: AcademicYear[] = [
  "1st Year",
  "2nd Year",
  "3rd Year",
  "4th Year",
];

const SKILL_LEVELS: { value: SkillLevel; hint: string }[] = [
  { value: "Beginner", hint: "Learning syntax & core programming logic" },
  { value: "Intermediate", hint: "Solving DSA & building web projects" },
  { value: "Advanced", hint: "Optimizing algorithms & interview prep" },
];

const LANGUAGES: PreferredLanguage[] = [
  "Java",
  "Python",
  "C",
  "C++",
  "JavaScript",
];

interface ProfileFormErrors {
  fullName?: string;
  collegeName?: string;
  careerGoal?: string;
  skillsToImprove?: string;
  targetTimeline?: string;
}

interface ProfileSetupFormProps {
  initialProfile?: StudentProfile | null;
  mode: "onboarding" | "edit";
  onSave: (
    profile: StudentProfile,
    availableStudyMinutes?: number
  ) => void | Promise<unknown>;
  initialDailyMinutes?: number;
  submitLabel?: string;
}

function buildInitialState(initialProfile?: StudentProfile | null): StudentProfile {
  if (initialProfile) {
    return { ...initialProfile };
  }
  return {
    fullName: "",
    collegeName: "",
    academicYear: "2nd Year",
    careerGoal: CAREER_GOAL_OPTIONS[0],
    skillLevel: "Beginner",
    preferredLanguage: "Python",
    skillsToImprove: ["Data Structures & Algorithms"],
    targetTimeline: TIMELINE_OPTIONS[1],
    onboardingCompleted: true,
    updatedAt: "",
  };
}

export function ProfileSetupForm({
  initialProfile,
  mode,
  onSave,
  initialDailyMinutes = 60,
  submitLabel,
}: ProfileSetupFormProps) {
  const [form, setForm] = useState<StudentProfile>(() =>
    buildInitialState(initialProfile)
  );
  const [dailyMinutes, setDailyMinutes] = useState<number>(initialDailyMinutes);
  const [step, setStep] = useState<1 | 2>(1);
  const [customSkill, setCustomSkill] = useState("");
  const [errors, setErrors] = useState<ProfileFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  function clearFieldError(field: keyof ProfileFormErrors) {
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  }

  function validateStep1(): ProfileFormErrors {
    const nextErrors: ProfileFormErrors = {};
    if (form.fullName.trim().length < 2) {
      nextErrors.fullName = "Please enter your full name (at least 2 characters).";
    }
    if (form.collegeName.trim().length < 2) {
      nextErrors.collegeName = "Please enter your college or university name.";
    }
    if (!form.careerGoal.trim()) {
      nextErrors.careerGoal = "Please select or enter your career goal.";
    }
    return nextErrors;
  }

  function validateStep2(): ProfileFormErrors {
    const nextErrors: ProfileFormErrors = {};
    if (form.skillsToImprove.length === 0) {
      nextErrors.skillsToImprove =
        "Select or add at least one skill you want to improve.";
    }
    if (!form.targetTimeline.trim()) {
      nextErrors.targetTimeline =
        "Please specify your target internship or placement timeline.";
    }
    return nextErrors;
  }

  function handleNextStep() {
    const stepErrors = validateStep1();
    if (Object.keys(stepErrors).length > 0) {
      setErrors(stepErrors);
      return;
    }
    setErrors({});
    setStep(2);
  }

  function toggleSkill(skill: string) {
    clearFieldError("skillsToImprove");
    setForm((prev) => {
      const exists = prev.skillsToImprove.includes(skill);
      return {
        ...prev,
        skillsToImprove: exists
          ? prev.skillsToImprove.filter((s) => s !== skill)
          : [...prev.skillsToImprove, skill],
      };
    });
  }

  function addCustomSkill() {
    const trimmed = customSkill.trim();
    if (!trimmed) return;
    clearFieldError("skillsToImprove");
    if (!form.skillsToImprove.includes(trimmed)) {
      setForm((prev) => ({
        ...prev,
        skillsToImprove: [...prev.skillsToImprove, trimmed],
      }));
    }
    setCustomSkill("");
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const allErrors = { ...validateStep1(), ...validateStep2() };
    if (Object.keys(allErrors).length > 0) {
      setErrors(allErrors);
      if (
        mode === "onboarding" &&
        (allErrors.fullName || allErrors.collegeName || allErrors.careerGoal)
      ) {
        setStep(1);
      }
      return;
    }

    setErrors({});
    setSubmitError(null);
    setSubmitting(true);

    const payload: StudentProfile = {
      ...form,
      fullName: form.fullName.trim(),
      collegeName: form.collegeName.trim(),
      careerGoal: form.careerGoal.trim(),
      targetTimeline: form.targetTimeline.trim(),
      onboardingCompleted: true,
      updatedAt: new Date().toISOString(),
    };

    try {
      await onSave(payload, dailyMinutes);
      if (mode === "edit") {
        setSavedNotice(true);
        setTimeout(() => setSavedNotice(false), 3200);
      }
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : "Failed to save profile."
      );
    } finally {
      setSubmitting(false);
    }
  }

  const showStep1 = mode === "edit" || step === 1;
  const showStep2 = mode === "edit" || step === 2;

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      {mode === "onboarding" && (
        <nav aria-label="Onboarding progress" className="mb-2">
          <ol className="grid grid-cols-2 gap-3">
            <li
              aria-current={step === 1 ? "step" : undefined}
              className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition ${
                step === 1
                  ? "border-indigo-600 bg-indigo-50 text-indigo-800"
                  : "border-emerald-200 bg-emerald-50 text-emerald-800"
              }`}
            >
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                  step === 1
                    ? "bg-indigo-600 text-white"
                    : "bg-emerald-600 text-white"
                }`}
              >
                {step > 1 ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : "1"}
              </span>
              <span>Academic &amp; Career Goal</span>
            </li>
            <li
              aria-current={step === 2 ? "step" : undefined}
              className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition ${
                step === 2
                  ? "border-indigo-600 bg-indigo-50 text-indigo-800"
                  : "border-slate-200 bg-slate-50 text-slate-500"
              }`}
            >
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                  step === 2
                    ? "bg-indigo-600 text-white"
                    : "bg-slate-200 text-slate-600"
                }`}
              >
                2
              </span>
              <span>Skills &amp; Timeline</span>
            </li>
          </ol>
        </nav>
      )}

      {savedNotice && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
        >
          <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
          Profile saved to Supabase. Dashboard &amp; Study Planner updated!
        </div>
      )}

      {submitError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          {submitError}
        </div>
      )}

      {Object.keys(errors).length > 0 && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          Please review the highlighted fields below before saving.
        </div>
      )}

      {showStep1 && (
        <div className="space-y-5">
          {mode === "edit" && (
            <div className="flex items-center gap-2 border-b border-slate-100 pb-2 text-xs font-semibold uppercase tracking-wider text-indigo-600">
              <GraduationCap className="h-4 w-4" aria-hidden="true" />
              Academic &amp; Career Details
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="student-full-name"
                className="mb-1.5 block text-xs font-semibold text-slate-800"
              >
                Full Name <span className="text-rose-600">*</span>
              </label>
              <input
                id="student-full-name"
                name="fullName"
                type="text"
                autoComplete="name"
                required
                aria-invalid={Boolean(errors.fullName)}
                aria-describedby={errors.fullName ? "err-full-name" : undefined}
                placeholder="e.g. Aarav Sharma"
                value={form.fullName}
                onChange={(e) => {
                  clearFieldError("fullName");
                  setForm((prev) => ({ ...prev, fullName: e.target.value }));
                }}
                className={`min-h-11 w-full rounded-xl border bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                  errors.fullName
                    ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20"
                    : "border-slate-300 focus:border-indigo-600 focus:ring-indigo-600/20"
                }`}
              />
              {errors.fullName && (
                <p id="err-full-name" className="mt-1 text-xs text-rose-600">
                  {errors.fullName}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="student-college-name"
                className="mb-1.5 block text-xs font-semibold text-slate-800"
              >
                College Name <span className="text-rose-600">*</span>
              </label>
              <input
                id="student-college-name"
                name="collegeName"
                type="text"
                required
                aria-invalid={Boolean(errors.collegeName)}
                aria-describedby={
                  errors.collegeName ? "err-college-name" : undefined
                }
                placeholder="e.g. National Institute of Technology"
                value={form.collegeName}
                onChange={(e) => {
                  clearFieldError("collegeName");
                  setForm((prev) => ({ ...prev, collegeName: e.target.value }));
                }}
                className={`min-h-11 w-full rounded-xl border bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                  errors.collegeName
                    ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20"
                    : "border-slate-300 focus:border-indigo-600 focus:ring-indigo-600/20"
                }`}
              />
              {errors.collegeName && (
                <p id="err-college-name" className="mt-1 text-xs text-rose-600">
                  {errors.collegeName}
                </p>
              )}
            </div>
          </div>

          <fieldset>
            <legend className="mb-2 block text-xs font-semibold text-slate-800">
              Academic Year <span className="text-rose-600">*</span>
            </legend>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {ACADEMIC_YEARS.map((year) => {
                const selected = form.academicYear === year;
                return (
                  <label
                    key={year}
                    className={`flex cursor-pointer items-center justify-center rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                      selected
                        ? "border-indigo-600 bg-indigo-600 text-white shadow-xs"
                        : "border-slate-200 bg-white text-slate-700 hover:border-indigo-200 hover:bg-indigo-50/40"
                    }`}
                  >
                    <input
                      type="radio"
                      name="academicYear"
                      value={year}
                      checked={selected}
                      onChange={() =>
                        setForm((prev) => ({ ...prev, academicYear: year }))
                      }
                      className="sr-only"
                    />
                    {year}
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div>
            <label
              htmlFor="student-career-goal"
              className="mb-1.5 block text-xs font-semibold text-slate-800"
            >
              Career Goal <span className="text-rose-600">*</span>
            </label>
            <div className="relative">
              <Target
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <select
                id="student-career-goal"
                name="careerGoal"
                value={form.careerGoal}
                onChange={(e) => {
                  clearFieldError("careerGoal");
                  setForm((prev) => ({ ...prev, careerGoal: e.target.value }));
                }}
                className="min-h-11 w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
              >
                {CAREER_GOAL_OPTIONS.map((goal) => (
                  <option key={goal} value={goal}>
                    {goal}
                  </option>
                ))}
              </select>
            </div>
            {errors.careerGoal && (
              <p className="mt-1 text-xs text-rose-600">{errors.careerGoal}</p>
            )}
          </div>
        </div>
      )}

      {showStep2 && (
        <div className="space-y-5">
          {mode === "edit" && (
            <div className="flex items-center gap-2 border-b border-slate-100 pb-2 pt-2 text-xs font-semibold uppercase tracking-wider text-indigo-600">
              <Code2 className="h-4 w-4" aria-hidden="true" />
              Technical Profile &amp; Target Timeline
            </div>
          )}

          <fieldset>
            <legend className="mb-2 block text-xs font-semibold text-slate-800">
              Current Technical Skill Level <span className="text-rose-600">*</span>
            </legend>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {SKILL_LEVELS.map((lvl) => {
                const selected = form.skillLevel === lvl.value;
                return (
                  <label
                    key={lvl.value}
                    className={`cursor-pointer rounded-xl border p-3 transition ${
                      selected
                        ? "border-indigo-600 bg-indigo-50/70 ring-2 ring-indigo-600/15"
                        : "border-slate-200 bg-white hover:border-indigo-200"
                    }`}
                  >
                    <input
                      type="radio"
                      name="skillLevel"
                      value={lvl.value}
                      checked={selected}
                      onChange={() =>
                        setForm((prev) => ({ ...prev, skillLevel: lvl.value }))
                      }
                      className="sr-only"
                    />
                    <span className="block text-sm font-bold text-slate-900">
                      {lvl.value}
                    </span>
                    <span className="mt-0.5 block text-xs text-slate-500">
                      {lvl.hint}
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-2 block text-xs font-semibold text-slate-800">
              Preferred Programming Language{" "}
              <span className="text-rose-600">*</span>
            </legend>
            <div className="flex flex-wrap gap-2">
              {LANGUAGES.map((lang) => {
                const selected = form.preferredLanguage === lang;
                return (
                  <label
                    key={lang}
                    className={`cursor-pointer rounded-xl border px-4 py-2 text-xs font-semibold transition ${
                      selected
                        ? "border-slate-900 bg-slate-900 text-white"
                        : "border-slate-200 bg-white text-slate-700 hover:border-indigo-200"
                    }`}
                  >
                    <input
                      type="radio"
                      name="preferredLanguage"
                      value={lang}
                      checked={selected}
                      onChange={() =>
                        setForm((prev) => ({
                          ...prev,
                          preferredLanguage: lang,
                        }))
                      }
                      className="sr-only"
                    />
                    {lang}
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div>
            <span className="mb-2 block text-xs font-semibold text-slate-800">
              Skills You Want to Improve <span className="text-rose-600">*</span>
            </span>
            <div className="flex flex-wrap gap-2">
              {SKILL_IMPROVEMENT_OPTIONS.map((skill) => {
                const selected = form.skillsToImprove.includes(skill);
                return (
                  <button
                    key={skill}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleSkill(skill)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                      selected
                        ? "border-indigo-600 bg-indigo-600 text-white"
                        : "border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-200 hover:bg-white"
                    }`}
                  >
                    {selected && <Check className="h-3 w-3" aria-hidden="true" />}
                    {skill}
                  </button>
                );
              })}
            </div>

            {/* Custom skills added by user */}
            {form.skillsToImprove.some(
              (s) =>
                !(SKILL_IMPROVEMENT_OPTIONS as readonly string[]).includes(s)
            ) && (
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {form.skillsToImprove
                  .filter(
                    (s) =>
                      !(
                        SKILL_IMPROVEMENT_OPTIONS as readonly string[]
                      ).includes(s)
                  )
                  .map((skill) => (
                    <span
                      key={skill}
                      className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-200"
                    >
                      {skill}
                      <button
                        type="button"
                        onClick={() => toggleSkill(skill)}
                        aria-label={`Remove ${skill}`}
                        className="rounded-full p-0.5 hover:bg-indigo-200/70"
                      >
                        <X className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </span>
                  ))}
              </div>
            )}

            <div className="mt-3 flex gap-2">
              <input
                id="custom-skill-input"
                type="text"
                placeholder="Add another skill (e.g. Docker, TypeScript)"
                value={customSkill}
                onChange={(e) => setCustomSkill(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addCustomSkill();
                  }
                }}
                className="min-h-10 flex-1 rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none"
              />
              <button
                type="button"
                onClick={addCustomSkill}
                className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3.5 text-xs font-semibold text-white transition hover:bg-slate-800"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add
              </button>
            </div>
            {errors.skillsToImprove && (
              <p className="mt-1.5 text-xs text-rose-600">
                {errors.skillsToImprove}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="target-timeline"
                className="mb-1.5 block text-xs font-semibold text-slate-800"
              >
                Target Internship / Placement Timeline{" "}
                <span className="text-rose-600">*</span>
              </label>
              <select
                id="target-timeline"
                name="targetTimeline"
                value={form.targetTimeline}
                onChange={(e) => {
                  clearFieldError("targetTimeline");
                  setForm((prev) => ({
                    ...prev,
                    targetTimeline: e.target.value,
                  }));
                }}
                className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
              >
                {TIMELINE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
              {errors.targetTimeline && (
                <p className="mt-1 text-xs text-rose-600">
                  {errors.targetTimeline}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="profile-daily-minutes"
                className="mb-1.5 block text-xs font-semibold text-slate-800"
              >
                Available Daily Study Time
              </label>
              <select
                id="profile-daily-minutes"
                name="dailyStudyMinutes"
                value={dailyMinutes}
                onChange={(e) => setDailyMinutes(Number(e.target.value))}
                className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
              >
                <option value={15}>15 minutes / day</option>
                <option value={30}>30 minutes / day</option>
                <option value={45}>45 minutes / day</option>
                <option value={60}>1 hour (60 min / day)</option>
                <option value={120}>2 hours (120 min / day)</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Navigation / Submit Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
        {mode === "onboarding" && step === 2 ? (
          <button
            type="button"
            onClick={() => setStep(1)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back
          </button>
        ) : (
          <span />
        )}

        {mode === "onboarding" && step === 1 ? (
          <button
            type="button"
            onClick={handleNextStep}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
          >
            Next: Skills &amp; Timeline
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : (
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting
              ? "Saving..."
              : submitLabel ??
                (mode === "onboarding"
                  ? "Save Profile & Enter Dashboard"
                  : "Save Profile Changes")}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </form>
  );
}
