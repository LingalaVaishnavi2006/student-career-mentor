"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  CalendarCheck,
  Check,
  CheckCircle2,
  Circle,
  Clock,
  Code2,
  History,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
  Trash2,
} from "lucide-react";
import { Card, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { EmptyState } from "@/components/ui/EmptyState";
import { SkeletonCard } from "@/components/ui/Skeleton";
import { useMentor } from "@/context/MentorContext";

const DURATION_PRESETS = [
  { label: "15 min", minutes: 15 },
  { label: "30 min", minutes: 30 },
  { label: "45 min", minutes: 45 },
  { label: "1 hour", minutes: 60 },
  { label: "2 hours", minutes: 120 },
] as const;

export default function DailyStudyPlannerPage() {
  const {
    isHydrated,
    isLoading,
    profile,
    dailyPlan,
    studyHistory,
    settings,
    summary,
    generatePlan,
    toggleTask,
    discardDailyPlan,
    finishStudySession,
  } = useMentor();

  const [userPreset, setUserPreset] = useState<number | "custom" | null>(null);
  const [userCustomMinutes, setUserCustomMinutes] = useState<string | null>(
    null
  );
  const [durationError, setDurationError] = useState<string | null>(null);
  const [planWarning, setPlanWarning] = useState<string | null>(null);
  const [planError, setPlanError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [sessionNotes, setSessionNotes] = useState("");
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const clearDialogRef = useRef<HTMLDialogElement | null>(null);

  const baseMinutes =
    dailyPlan?.availableMinutes ?? settings.defaultDailyMinutes;
  const matchedBasePreset = DURATION_PRESETS.find(
    (p) => p.minutes === baseMinutes
  );
  const selectedPreset: number | "custom" =
    userPreset ?? (matchedBasePreset ? matchedBasePreset.minutes : "custom");
  const customMinutesInput =
    userCustomMinutes ?? (matchedBasePreset ? "90" : String(baseMinutes));

  useEffect(() => {
    const dialog = clearDialogRef.current;
    if (!dialog) return;
    if (confirmClearOpen && !dialog.open) {
      dialog.showModal();
    } else if (!confirmClearOpen && dialog.open) {
      dialog.close();
    }
  }, [confirmClearOpen]);

  if (!isHydrated || isLoading) {
    return <SkeletonCard rows={6} />;
  }

  function resolveAvailableMinutes(): number | null {
    if (selectedPreset !== "custom") {
      setDurationError(null);
      return selectedPreset;
    }
    const parsed = Number(customMinutesInput);
    if (!Number.isFinite(parsed) || parsed < 10 || parsed > 480) {
      setDurationError(
        "Please enter a custom study duration between 10 and 480 minutes."
      );
      return null;
    }
    setDurationError(null);
    return Math.round(parsed);
  }

  function showToast(msg: string) {
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage(null), 4000);
  }

  async function handleGeneratePlan(preserveCompleted: boolean) {
    const mins = resolveAvailableMinutes();
    if (mins === null) return;

    setIsGenerating(true);
    setPlanWarning(null);
    setPlanError(null);

    try {
      const res = await generatePlan(mins, preserveCompleted);
      if (res.warning) {
        setPlanWarning(res.warning);
      }
      showToast(
        res.status === "generated"
          ? `Generated a ${mins}-minute Gemini AI study plan and saved it to Supabase.`
          : `Saved a ${mins}-minute fallback study plan to Supabase.`
      );
    } catch (err) {
      setPlanError(
        err instanceof Error ? err.message : "Failed to generate study plan."
      );
    } finally {
      setIsGenerating(false);
    }
  }

  async function handleLogStudySession() {
    setPlanWarning(null);
    setPlanError(null);
    const ok = await finishStudySession(sessionNotes);
    if (ok) {
      setSessionNotes("");
      showToast("Saved completed study session to your Supabase history.");
    }
  }

  async function handleConfirmDiscard() {
    await discardDailyPlan();
    setConfirmClearOpen(false);
    setPlanWarning(null);
    showToast("Today's active study plan was cleared.");
  }

  const totalPlannedMinutes = dailyPlan
    ? dailyPlan.tasks.reduce((sum, t) => sum + t.durationMinutes, 0)
    : 0;

  return (
    <div className="space-y-6">
      {!profile?.onboardingCompleted && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-indigo-200 bg-indigo-50/80 px-5 py-4">
          <div>
            <p className="text-sm font-bold text-slate-900">
              Personalize your Gemini AI study recommendations
            </p>
            <p className="mt-0.5 text-xs text-slate-600">
              Complete your student profile so Gemini tailors tasks to your
              language, skill level, and career goal.
            </p>
          </div>
          <Link
            href="/onboarding"
            className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700"
          >
            Complete Onboarding →
          </Link>
        </div>
      )}

      {statusMessage && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
        >
          <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
          {statusMessage}
        </div>
      )}

      {planError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          {planError}
        </div>
      )}

      {planWarning && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
        >
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0 text-amber-600"
            aria-hidden="true"
          />
          <span>{planWarning}</span>
        </div>
      )}

      {/* Time Selection & Gemini Generation */}
      <Card>
        <CardHeader
          title="How much time do you have to learn today?"
          subtitle="Gemini AI creates a personalized daily plan using your profile, completed roadmap topics, unfinished tasks, and quiz history—strictly capped within your available time."
          badge={
            <Badge tone="indigo">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              Gemini AI Planner
            </Badge>
          }
        />

        {profile && (
          <div className="mb-5 flex flex-wrap items-center gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
            <span className="font-semibold text-slate-800">Active Profile:</span>
            <Badge tone="indigo">{profile.careerGoal}</Badge>
            <Badge tone="navy">{profile.preferredLanguage}</Badge>
            <Badge tone="slate">{profile.skillLevel}</Badge>
            {profile.skillsToImprove.slice(0, 3).map((skill) => (
              <Badge key={skill} tone="slate">
                {skill}
              </Badge>
            ))}
          </div>
        )}

        <div className="space-y-4">
          <div className="flex flex-wrap gap-2.5">
            {DURATION_PRESETS.map((preset) => {
              const active = selectedPreset === preset.minutes;
              return (
                <button
                  key={preset.minutes}
                  type="button"
                  onClick={() => {
                    setUserPreset(preset.minutes);
                    setDurationError(null);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-4 py-2.5 text-xs font-semibold transition ${
                    active
                      ? "border-indigo-600 bg-indigo-600 text-white shadow-xs"
                      : "border-slate-200 bg-white text-slate-700 hover:border-indigo-200 hover:bg-indigo-50/40"
                  }`}
                >
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  {preset.label}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => {
                setUserPreset("custom");
                setDurationError(null);
              }}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-4 py-2.5 text-xs font-semibold transition ${
                selectedPreset === "custom"
                  ? "border-indigo-600 bg-indigo-600 text-white shadow-xs"
                  : "border-slate-200 bg-white text-slate-700 hover:border-indigo-200 hover:bg-indigo-50/40"
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              Custom duration
            </button>
          </div>

          {selectedPreset === "custom" && (
            <div className="max-w-xs">
              <label
                htmlFor="custom-study-minutes"
                className="mb-1 block text-xs font-semibold text-slate-700"
              >
                Custom Available Time (minutes, 10–480)
              </label>
              <input
                id="custom-study-minutes"
                type="number"
                min={10}
                max={480}
                value={customMinutesInput}
                onChange={(e) => {
                  setUserCustomMinutes(e.target.value);
                  if (durationError) setDurationError(null);
                }}
                className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
              />
            </div>
          )}

          {durationError && (
            <p role="alert" className="text-xs font-medium text-rose-600">
              {durationError}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => handleGeneratePlan(false)}
              disabled={isGenerating}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              {isGenerating
                ? "Generating with Gemini AI..."
                : dailyPlan
                ? "Generate Fresh AI Plan"
                : "Generate AI Study Plan"}
            </button>

            {dailyPlan && (
              <>
                <button
                  type="button"
                  onClick={() => handleGeneratePlan(true)}
                  disabled={isGenerating}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 disabled:opacity-60"
                >
                  <RefreshCw
                    className={`h-4 w-4 ${isGenerating ? "animate-spin" : ""}`}
                    aria-hidden="true"
                  />
                  Regenerate (Keep Completed)
                </button>

                <button
                  type="button"
                  onClick={() => setConfirmClearOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-50"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Clear Plan
                </button>
              </>
            )}
          </div>
        </div>
      </Card>

      {/* Active Daily Plan */}
      {isGenerating ? (
        <SkeletonCard rows={4} />
      ) : !dailyPlan ? (
        <EmptyState
          icon={<CalendarCheck className="h-6 w-6" aria-hidden="true" />}
          title="No daily study plan generated yet"
          description="Select how much time you have available above and click Generate AI Study Plan to receive a personalized plan."
          action={
            <button
              type="button"
              onClick={() => handleGeneratePlan(false)}
              className="rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-700"
            >
              Generate Study Plan
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-8">
            <CardHeader
              title={dailyPlan.title || "Today's Study Plan"}
              subtitle={dailyPlan.planSummary}
              badge={
                <div className="flex flex-wrap gap-1.5">
                  <Badge tone="indigo">
                    {totalPlannedMinutes} / {dailyPlan.availableMinutes} min
                  </Badge>
                  <Badge
                    tone={
                      dailyPlan.aiGenerationStatus === "generated"
                        ? "emerald"
                        : "amber"
                    }
                  >
                    {dailyPlan.aiGenerationStatus === "generated"
                      ? "Gemini AI"
                      : dailyPlan.aiGenerationStatus === "migrated"
                      ? "Migrated"
                      : "Fallback"}
                  </Badge>
                </div>
              }
            />

            <ul className="space-y-3">
              {dailyPlan.tasks.map((task, idx) => (
                <li
                  key={task.id}
                  className={`rounded-2xl border p-4 transition ${
                    task.completed
                      ? "border-emerald-200 bg-emerald-50/45"
                      : "border-slate-200 bg-white hover:border-indigo-200"
                  }`}
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <button
                      type="button"
                      onClick={() => toggleTask(task.id)}
                      aria-pressed={task.completed}
                      className="flex min-w-0 flex-1 items-start gap-3 text-left"
                    >
                      {task.completed ? (
                        <CheckCircle2
                          className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600"
                          aria-hidden="true"
                        />
                      ) : (
                        <Circle
                          className="mt-0.5 h-5 w-5 shrink-0 text-slate-300"
                          aria-hidden="true"
                        />
                      )}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-bold text-slate-400">
                            #{idx + 1}
                          </span>
                          <h3
                            className={`text-sm font-bold ${
                              task.completed
                                ? "text-slate-500 line-through"
                                : "text-slate-900"
                            }`}
                          >
                            {task.title}
                          </h3>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-slate-600">
                          {task.description}
                        </p>

                        {(task.learningActivity ||
                          task.practiceActivity ||
                          task.resourceSuggestion) && (
                          <div className="mt-3 space-y-1.5 rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
                            {task.learningActivity && (
                              <p className="flex items-start gap-1.5">
                                <BookOpen
                                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-600"
                                  aria-hidden="true"
                                />
                                <span>
                                  <strong>Learn:</strong> {task.learningActivity}
                                </span>
                              </p>
                            )}
                            {task.practiceActivity && (
                              <p className="flex items-start gap-1.5">
                                <Code2
                                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-600"
                                  aria-hidden="true"
                                />
                                <span>
                                  <strong>Practice:</strong>{" "}
                                  {task.practiceActivity}
                                </span>
                              </p>
                            )}
                            {task.resourceSuggestion && (
                              <p className="text-[11px] text-slate-500">
                                <strong>Suggested Resource:</strong>{" "}
                                {task.resourceSuggestion}
                              </p>
                            )}
                          </div>
                        )}

                        <div className="mt-2.5 flex flex-wrap items-center gap-2">
                          <Badge tone="indigo">{task.topic}</Badge>
                          <Badge tone="slate">{task.category}</Badge>
                          <Badge
                            tone={
                              task.difficulty === "Easy"
                                ? "emerald"
                                : task.difficulty === "Medium"
                                ? "amber"
                                : "rose"
                            }
                          >
                            {task.difficulty}
                          </Badge>
                        </div>
                      </div>
                    </button>

                    <div className="flex shrink-0 items-center justify-between gap-3 sm:flex-col sm:items-end">
                      <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold tabular-nums text-slate-800">
                        <Clock
                          className="h-3.5 w-3.5 text-indigo-600"
                          aria-hidden="true"
                        />
                        {task.durationMinutes} min
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleTask(task.id)}
                        className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                          task.completed
                            ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                            : "bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
                        }`}
                      >
                        {task.completed ? "Completed ✓" : "Mark Complete"}
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </Card>

          <div className="space-y-6 lg:col-span-4">
            <Card>
              <CardHeader
                title="Session Progress"
                subtitle="Persisted live in Supabase."
              />

              <div className="space-y-4">
                <ProgressBar
                  value={summary.dailyCompletionPct}
                  label="Completion Percentage"
                  tone="emerald"
                />

                <div className="grid grid-cols-2 gap-3 text-center">
                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-[11px] font-semibold uppercase text-slate-500">
                      Tasks Done
                    </p>
                    <p className="mt-1 text-lg font-bold tabular-nums text-slate-900">
                      {summary.completedDailyTasks} / {summary.totalDailyTasks}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-[11px] font-semibold uppercase text-slate-500">
                      Remaining Time
                    </p>
                    <p className="mt-1 text-lg font-bold tabular-nums text-indigo-700">
                      {summary.remainingStudyMinutesToday} min
                    </p>
                  </div>
                </div>

                <div className="border-t border-slate-100 pt-4">
                  <label
                    htmlFor="session-notes"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    Session Reflection Notes (optional)
                  </label>
                  <textarea
                    id="session-notes"
                    rows={2}
                    placeholder="What did you learn or want to revisit next?"
                    value={sessionNotes}
                    onChange={(e) => setSessionNotes(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white p-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleLogStudySession}
                    className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-800"
                  >
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    Finish &amp; Save Study Session
                  </button>
                </div>
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* Previous Study Sessions */}
      <Card>
        <CardHeader
          title="Previous Study Sessions"
          subtitle="Completed sessions retrieved from PostgreSQL."
          badge={<History className="h-4 w-4 text-indigo-600" aria-hidden="true" />}
        />

        {studyHistory.length === 0 ? (
          <EmptyState
            icon={<History className="h-6 w-6" aria-hidden="true" />}
            title="No study sessions logged yet"
            description="Complete one or more tasks in today's plan and click 'Finish & Save Study Session' to record your progress."
          />
        ) : (
          <ul className="divide-y divide-slate-100">
            {studyHistory.map((session) => (
              <li
                key={session.id}
                className="flex flex-wrap items-start justify-between gap-3 py-3.5 first:pt-0 last:pb-0"
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900">
                    {session.title}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {session.dateISO} • {session.tasksCompleted}/
                    {session.totalTasks} tasks completed
                  </p>
                  {session.notes && (
                    <p className="mt-1.5 text-xs italic text-slate-600">
                      &ldquo;{session.notes}&rdquo;
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {session.topics.slice(0, 2).map((topic) => (
                    <Badge key={topic} tone="indigo">
                      {topic}
                    </Badge>
                  ))}
                  <Badge tone="emerald">{session.durationMinutes} min</Badge>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <dialog
        ref={clearDialogRef}
        onCancel={(e) => {
          e.preventDefault();
          setConfirmClearOpen(false);
        }}
        className="m-auto w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl backdrop:bg-slate-900/50"
      >
        <h2 className="text-lg font-bold text-slate-900">
          Clear today&apos;s study plan?
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          This removes your active study session and tasks for today. Completed
          sessions in your history remain intact.
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={() => setConfirmClearOpen(false)}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirmDiscard}
            className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
          >
            Clear Plan
          </button>
        </div>
      </dialog>
    </div>
  );
}
