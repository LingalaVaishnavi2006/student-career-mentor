"use client";

import Link from "next/link";
import { Award, CheckCircle2, Clock, History, Map } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { EmptyState } from "@/components/ui/EmptyState";
import { DashboardSkeletonGrid } from "@/components/ui/Skeleton";
import {
  StageProgressChart,
  StudyTrendChart,
} from "@/components/charts/AnalyticsCharts";
import { useMentor } from "@/context/MentorContext";

export default function ProgressAnalyticsPage() {
  const {
    isHydrated,
    isLoading,
    studyHistory,
    quizAttempts,
    stageAnalytics,
    summary,
  } = useMentor();

  if (!isHydrated || isLoading) {
    return <DashboardSkeletonGrid />;
  }

  const totalWeeklyMinutes = summary.weeklyActivity.reduce(
    (sum, d) => sum + d.studyMinutes,
    0
  );

  return (
    <div className="space-y-6">
      {/* Calculated KPI Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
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
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Clock className="h-5 w-5" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-500">
            {(summary.totalLearningMinutes / 60).toFixed(1)} hrs across{" "}
            {summary.totalSessionsCount} saved session
            {summary.totalSessionsCount === 1 ? "" : "s"}
          </p>
        </Card>

        <Card hoverable>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Completed &amp; Pending Tasks
              </p>
              <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
                {summary.completedDailyTasks} done /{" "}
                {summary.unfinishedDailyTasks} pending
              </p>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            </span>
          </div>
          <div className="mt-2.5">
            <ProgressBar
              value={summary.dailyCompletionPct}
              label={`${summary.remainingStudyMinutesToday} min remaining today`}
              tone="emerald"
              size="sm"
            />
          </div>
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
                  : "—"}
              </p>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Award className="h-5 w-5" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-500">
            {summary.quizAttemptsCount} graded AI quiz attempt
            {summary.quizAttemptsCount === 1 ? "" : "s"}
          </p>
        </Card>

        <Card hoverable>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Roadmap Topics Done
              </p>
              <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
                {summary.completedRoadmapTopics} / {summary.totalRoadmapTopics}
              </p>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
              <Map className="h-5 w-5" aria-hidden="true" />
            </span>
          </div>
          <div className="mt-2.5">
            <ProgressBar
              value={summary.roadmapCompletionPct}
              tone="indigo"
              size="sm"
            />
          </div>
        </Card>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <CardHeader
            title="7-Day Study Activity"
            subtitle="Minutes studied per day derived from your saved Supabase sessions and active tasks."
            badge={<Badge tone="indigo">{totalWeeklyMinutes} min / 7d</Badge>}
          />
          <StudyTrendChart data={summary.weeklyActivity} />
        </Card>

        <Card className="lg:col-span-6">
          <CardHeader
            title="Roadmap Stage Completion"
            subtitle="Completion percentage across all 8 internship roadmap stages."
            badge={
              <Badge tone="emerald">{summary.roadmapCompletionPct}% overall</Badge>
            }
          />
          <StageProgressChart data={stageAnalytics} />
        </Card>
      </div>

      {/* Study Session History & Quiz Attempt History */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader
            title="Study Session History"
            subtitle="Completed study sessions stored in PostgreSQL."
            badge={<Badge tone="slate">{studyHistory.length} recorded</Badge>}
            action={
              <Link
                href="/dashboard/planner"
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
              >
                Study Planner →
              </Link>
            }
          />

          {studyHistory.length === 0 ? (
            <EmptyState
              icon={<History className="h-6 w-6" aria-hidden="true" />}
              title="No study sessions recorded yet"
              description="Generate a daily plan, complete tasks, and finish a study session to track your history here."
            />
          ) : (
            <ul className="divide-y divide-slate-100">
              {studyHistory.map((session) => (
                <li
                  key={session.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900">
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

        <Card className="lg:col-span-5">
          <CardHeader
            title="Quiz Performance History"
            subtitle="Server-graded AI quiz attempts."
            badge={<Badge tone="indigo">{quizAttempts.length} attempts</Badge>}
            action={
              <Link
                href="/dashboard/practice"
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
              >
                Take Quiz →
              </Link>
            }
          />

          {quizAttempts.length === 0 ? (
            <EmptyState
              icon={<Award className="h-6 w-6" aria-hidden="true" />}
              title="No quizzes completed yet"
              description="Take an AI-generated quiz in Quiz & Practice to view your topic scores."
            />
          ) : (
            <ul className="divide-y divide-slate-100">
              {quizAttempts.map((att) => (
                <li
                  key={att.id}
                  className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {att.quizTopic}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {att.difficulty} • {att.correctAnswers}/
                      {att.totalQuestions} correct
                    </p>
                  </div>
                  <Badge
                    tone={
                      (att.scorePercentage ?? 0) >= 80
                        ? "emerald"
                        : (att.scorePercentage ?? 0) >= 60
                        ? "amber"
                        : "rose"
                    }
                  >
                    {att.scorePercentage ?? 0}%
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
