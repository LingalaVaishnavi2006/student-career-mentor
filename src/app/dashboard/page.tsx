"use client";

import Link from "next/link";
import {
  ArrowRight,
  Award,
  CalendarClock,
  CheckCircle2,
  Circle,
  Clock,
  GraduationCap,
  Map,
  Sparkles,
  Target,
} from "lucide-react";
import { Card, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { EmptyState } from "@/components/ui/EmptyState";
import { DashboardSkeletonGrid } from "@/components/ui/Skeleton";
import { WeeklyActivityChart } from "@/components/charts/WeeklyActivityChart";
import { AiRecommendationsPanel } from "@/components/ai/AiRecommendationsPanel";
import { useMentor } from "@/context/MentorContext";

export default function DashboardPage() {
  const {
    isHydrated,
    isLoading,
    profile,
    dailyPlan,
    roadmapStages,
    studyHistory,
    summary,
    toggleTask,
    generatePlan,
  } = useMentor();

  if (!isHydrated || isLoading) {
    return <DashboardSkeletonGrid />;
  }

  const firstName = profile?.fullName
    ? profile.fullName.split(" ")[0]
    : "Student";

  const activeStage =
    roadmapStages.find((s) => s.status === "current") ?? roadmapStages[0];
  const displayStages = roadmapStages.slice(0, 4);

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-900 via-slate-900 to-indigo-900 p-6 text-white shadow-md sm:p-8">
        <div className="relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-indigo-200">
              <Sparkles className="h-3.5 w-3.5 text-indigo-300" aria-hidden="true" />
              {profile?.onboardingCompleted
                ? `${profile.academicYear} • ${profile.preferredLanguage} • ${profile.skillLevel}`
                : "Welcome to Student Career Mentor"}
            </div>
            <h2 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
              {profile?.onboardingCompleted
                ? `Welcome back, ${firstName}!`
                : `Welcome, ${firstName}! Let's set up your learning path.`}
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm text-slate-300 sm:text-base">
              {profile?.careerGoal ? (
                <>
                  Preparing for{" "}
                  <span className="font-semibold text-white">
                    {profile.careerGoal}
                  </span>{" "}
                  ({profile.targetTimeline}). All metrics below reflect your live
                  Supabase records.
                </>
              ) : (
                "Complete onboarding so Gemini AI can tailor daily study plans, quizzes, and career recommendations to you."
              )}
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            {!profile?.onboardingCompleted ? (
              <Link
                href="/onboarding"
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-500 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-400"
              >
                Complete Onboarding
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            ) : (
              <Link
                href="/dashboard/planner"
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-500 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-400"
              >
                Open Study Planner
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            )}
            <Link
              href="/dashboard/practice"
              className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/15"
            >
              Take AI Quiz
            </Link>
          </div>
        </div>
      </section>

      {/* Top Live KPI Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card hoverable>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Daily Completion
              </p>
              <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
                {summary.completedDailyTasks} / {summary.totalDailyTasks} tasks
              </p>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            </span>
          </div>
          <div className="mt-3">
            <ProgressBar
              value={summary.dailyCompletionPct}
              tone="emerald"
              size="sm"
            />
          </div>
        </Card>

        <Card hoverable>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Career Roadmap
              </p>
              <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
                {summary.roadmapCompletionPct}%
              </p>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Map className="h-5 w-5" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 text-xs text-slate-500">
            {summary.completedRoadmapTopics} of {summary.totalRoadmapTopics}{" "}
            topics completed
          </p>
        </Card>

        <Card hoverable>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Quiz Performance
              </p>
              <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
                {summary.averageQuizScore !== null
                  ? `${summary.averageQuizScore}% avg`
                  : "No quizzes yet"}
              </p>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Award className="h-5 w-5" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 text-xs text-slate-500">
            {summary.quizAttemptsCount} graded attempt
            {summary.quizAttemptsCount === 1 ? "" : "s"}
          </p>
        </Card>

        <Card hoverable>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Total Learning Time
              </p>
              <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
                {summary.totalLearningMinutes} min
              </p>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
              <Clock className="h-5 w-5" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 text-xs text-slate-500">
            {summary.totalSessionsCount} completed session
            {summary.totalSessionsCount === 1 ? "" : "s"}
          </p>
        </Card>
      </div>

      {/* Main Content: Today's Study Plan + Student Profile Summary */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader
            title="Today's Study Plan"
            subtitle={
              dailyPlan
                ? `${summary.completedDailyTasks} completed, ${summary.unfinishedDailyTasks} remaining (${summary.remainingStudyMinutesToday} min left)`
                : "Generate a Gemini AI study plan based on your available time today."
            }
            badge={
              dailyPlan ? (
                <Badge tone="indigo">{dailyPlan.availableMinutes} min</Badge>
              ) : undefined
            }
            action={
              <Link
                href="/dashboard/planner"
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
              >
                Open Planner →
              </Link>
            }
          />

          {!dailyPlan ? (
            <EmptyState
              icon={<CalendarClock className="h-6 w-6" aria-hidden="true" />}
              title="No active study plan for today"
              description="Quick-generate an AI study plan right here or open the Daily Study Planner for custom durations."
              action={
                <div className="flex flex-wrap justify-center gap-2">
                  {[30, 45, 60].map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => void generatePlan(mins, true)}
                      className="rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700"
                    >
                      Generate {mins}m Plan
                    </button>
                  ))}
                </div>
              }
            />
          ) : (
            <ul className="space-y-3">
              {dailyPlan.tasks.map((task) => (
                <li key={task.id}>
                  <button
                    type="button"
                    onClick={() => void toggleTask(task.id)}
                    aria-pressed={task.completed}
                    className={`flex w-full items-start justify-between gap-3 rounded-2xl border p-4 text-left transition ${
                      task.completed
                        ? "border-emerald-200/80 bg-emerald-50/40"
                        : "border-slate-200 bg-white hover:border-indigo-200 hover:bg-indigo-50/20"
                    }`}
                  >
                    <div className="flex min-w-0 items-start gap-3">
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
                        <p
                          className={`text-sm font-semibold ${
                            task.completed
                              ? "text-slate-500 line-through"
                              : "text-slate-900"
                          }`}
                        >
                          {task.title}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span>{task.topic}</span>
                          <span>•</span>
                          <span>{task.category}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1.5">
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
                      <span className="text-xs font-medium tabular-nums text-slate-500">
                        {task.durationMinutes} min
                      </span>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>

        {/* Right Column: Profile Summary & Roadmap */}
        <div className="space-y-6 lg:col-span-5">
          <Card>
            <CardHeader
              title="Student Profile Summary"
              badge={
                <Badge tone={profile?.onboardingCompleted ? "emerald" : "amber"}>
                  {profile?.onboardingCompleted ? "Active" : "Incomplete"}
                </Badge>
              }
              action={
                <Link
                  href={
                    profile?.onboardingCompleted
                      ? "/dashboard/profile"
                      : "/onboarding"
                  }
                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  {profile?.onboardingCompleted ? "Edit →" : "Setup →"}
                </Link>
              }
            />

            {!profile?.onboardingCompleted ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-4 text-center">
                <p className="text-sm font-semibold text-slate-800">
                  Student profile not set up yet
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Add your college, career goal, language, and target skills.
                </p>
                <Link
                  href="/onboarding"
                  className="mt-3 inline-flex rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  Start Onboarding
                </Link>
              </div>
            ) : (
              <>
                <div className="flex items-start gap-3.5">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-slate-900 text-base font-bold text-white">
                    {profile.fullName
                      .split(" ")
                      .filter(Boolean)
                      .slice(0, 2)
                      .map((n) => n[0]?.toUpperCase())
                      .join("")}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-base font-bold text-slate-900">
                      {profile.fullName}
                    </h3>
                    <p className="text-xs text-slate-600">
                      {profile.collegeName} • {profile.academicYear}
                    </p>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                      <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
                      {profile.skillLevel} • {profile.preferredLanguage}
                    </p>
                  </div>
                </div>

                <div className="mt-4 rounded-xl bg-slate-50 p-3.5">
                  <p className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                    <Target
                      className="h-4 w-4 text-indigo-600"
                      aria-hidden="true"
                    />
                    {profile.careerGoal} ({profile.targetTimeline})
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {profile.skillsToImprove.map((skill) => (
                      <Badge key={skill} tone="indigo">
                        {skill}
                      </Badge>
                    ))}
                  </div>
                </div>
              </>
            )}
          </Card>

          <Card>
            <CardHeader
              title="Career Roadmap Progress"
              subtitle={
                activeStage
                  ? `Current Stage ${activeStage.stageNumber}: ${activeStage.title}`
                  : "All 8 stages completed!"
              }
              action={
                <Link
                  href="/dashboard/roadmap"
                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  All 8 Stages →
                </Link>
              }
            />
            <ProgressBar
              value={summary.roadmapCompletionPct}
              label={`${summary.completedRoadmapTopics} of ${summary.totalRoadmapTopics} topics done`}
            />
            <ul className="mt-4 space-y-2">
              {displayStages.map((stage) => (
                <li
                  key={stage.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2 text-xs"
                >
                  <span className="truncate font-semibold text-slate-800">
                    {stage.stageNumber}. {stage.title}
                  </span>
                  <Badge
                    tone={
                      stage.status === "completed"
                        ? "emerald"
                        : stage.status === "current"
                        ? "indigo"
                        : "slate"
                    }
                  >
                    {stage.completedCount}/{stage.totalCount}
                  </Badge>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>

      {/* Gemini AI Career & Learning Assistant Recommendations */}
      <AiRecommendationsPanel compact />

      {/* Bottom Row: Weekly Learning Activity Chart + Recent Saved Study Sessions */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader
            title="Weekly Learning Activity"
            subtitle="Actual study minutes recorded across the last 7 days."
            badge={<Badge tone="indigo">Live Database</Badge>}
            action={
              <Link
                href="/dashboard/analytics"
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
              >
                Full Analytics →
              </Link>
            }
          />
          <WeeklyActivityChart data={summary.weeklyActivity} />
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader
            title="Recent Study Sessions"
            subtitle="Completed sessions saved in Supabase."
            action={
              <Link
                href="/dashboard/planner"
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
              >
                Log Session →
              </Link>
            }
          />
          {studyHistory.length === 0 ? (
            <EmptyState
              icon={<Clock className="h-5 w-5" aria-hidden="true" />}
              title="No sessions saved yet"
              description="Complete tasks in the Daily Study Planner and save your session to build your study log."
            />
          ) : (
            <ul className="space-y-3">
              {studyHistory.slice(0, 4).map((session) => (
                <li
                  key={session.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {session.title}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {session.dateISO} • {session.tasksCompleted}/
                      {session.totalTasks} tasks
                    </p>
                  </div>
                  <Badge tone="emerald">{session.durationMinutes} min</Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
