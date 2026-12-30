"use client";

import { useState } from "react";
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Compass,
  Layers,
} from "lucide-react";
import { Card, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { SkeletonCard } from "@/components/ui/Skeleton";
import { AiRecommendationsPanel } from "@/components/ai/AiRecommendationsPanel";
import { useMentor } from "@/context/MentorContext";

export default function CareerRoadmapPage() {
  const { isHydrated, roadmapStages, summary, toggleRoadmapTopic } =
    useMentor();
  const [expandedStageIds, setExpandedStageIds] = useState<string[]>([
    "stage-1",
    "stage-2",
  ]);
  const [filterMode, setFilterMode] = useState<
    "all" | "active" | "completed"
  >("all");

  if (!isHydrated) {
    return <SkeletonCard rows={8} />;
  }

  function toggleExpand(stageId: string) {
    setExpandedStageIds((prev) =>
      prev.includes(stageId)
        ? prev.filter((id) => id !== stageId)
        : [...prev, stageId]
    );
  }

  function expandAll() {
    setExpandedStageIds(roadmapStages.map((s) => s.id));
  }

  function collapseAll() {
    setExpandedStageIds([]);
  }

  const completedStagesCount = roadmapStages.filter(
    (s) => s.status === "completed"
  ).length;
  const currentStage = roadmapStages.find((s) => s.status === "current");

  const visibleStages = roadmapStages.filter((stage) => {
    if (filterMode === "completed") return stage.status === "completed";
    if (filterMode === "active") return stage.status !== "completed";
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Overall Roadmap Summary Card */}
      <Card>
        <CardHeader
          title="Software Development Internship Roadmap"
          subtitle="8 structured stages from programming fundamentals to internship readiness. Saved securely in Supabase."
          badge={
            <Badge tone="indigo">
              {completedStagesCount} / {roadmapStages.length} Stages Done
            </Badge>
          }
          action={
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={expandAll}
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Expand All
              </button>
              <button
                type="button"
                onClick={collapseAll}
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Collapse All
              </button>
            </div>
          }
        />

        <div className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-100 bg-slate-50 p-4 md:grid-cols-12 md:items-center">
          <div className="md:col-span-7">
            <ProgressBar
              value={summary.roadmapCompletionPct}
              label={`Overall Roadmap Progress (${summary.completedRoadmapTopics} of ${summary.totalRoadmapTopics} topics completed)`}
              tone="indigo"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 md:col-span-5 md:justify-end">
            <div className="flex items-center gap-2 rounded-xl bg-white px-3.5 py-2 text-xs ring-1 ring-slate-200">
              <Compass className="h-4 w-4 text-indigo-600" aria-hidden="true" />
              <span className="text-slate-600">
                Current Focus:{" "}
                <strong className="text-slate-900">
                  {currentStage
                    ? `Stage ${currentStage.stageNumber}: ${currentStage.title}`
                    : "All 8 Stages Complete!"}
                </strong>
              </span>
            </div>
          </div>
        </div>

        {/* Stage Status Filter */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Filter roadmap stages"
            className="inline-flex rounded-xl bg-slate-100 p-1"
          >
            {(
              [
                { id: "all", label: "All 8 Stages" },
                { id: "active", label: "Current & Upcoming" },
                { id: "completed", label: "Completed" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={filterMode === tab.id}
                onClick={() => setFilterMode(tab.id)}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                  filterMode === tab.id
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
              Completed
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-indigo-600" />
              Current
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
              Upcoming
            </span>
          </div>
        </div>
      </Card>

      {/* Step-based Vertical Timeline */}
      {visibleStages.length === 0 ? (
        <Card>
          <div className="py-8 text-center">
            <Layers
              className="mx-auto h-8 w-8 text-slate-400"
              aria-hidden="true"
            />
            <p className="mt-3 text-sm font-semibold text-slate-800">
              No stages match this filter yet
            </p>
            <button
              type="button"
              onClick={() => setFilterMode("all")}
              className="mt-3 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              Show All 8 Stages
            </button>
          </div>
        </Card>
      ) : (
        <ol className="relative space-y-5 before:absolute before:bottom-6 before:left-6 before:top-6 before:hidden before:w-0.5 before:bg-slate-200 sm:before:block">
          {visibleStages.map((stage) => {
            const expanded = expandedStageIds.includes(stage.id);
            const isCompleted = stage.status === "completed";
            const isCurrent = stage.status === "current";

            return (
              <li key={stage.id} className="relative sm:pl-14">
                {/* Timeline Node Indicator */}
                <span
                  aria-hidden="true"
                  className={`hidden sm:flex absolute left-1.5 top-6 z-10 h-9 w-9 items-center justify-center rounded-full border-4 border-slate-50 text-xs font-bold shadow-xs ${
                    isCompleted
                      ? "bg-emerald-600 text-white"
                      : isCurrent
                      ? "bg-indigo-600 text-white ring-4 ring-indigo-100"
                      : "bg-slate-200 text-slate-700"
                  }`}
                >
                  {isCompleted ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    stage.stageNumber
                  )}
                </span>

                <Card
                  hoverable
                  className={
                    isCurrent
                      ? "border-indigo-200 ring-1 ring-indigo-100"
                      : isCompleted
                      ? "border-emerald-200/80"
                      : ""
                  }
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-slate-900 text-xs font-bold text-white sm:hidden">
                          {stage.stageNumber}
                        </span>
                        <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                          Stage {stage.stageNumber}
                        </span>
                        <Badge
                          tone={
                            isCompleted
                              ? "emerald"
                              : isCurrent
                              ? "indigo"
                              : "slate"
                          }
                        >
                          {isCompleted
                            ? "Completed"
                            : isCurrent
                            ? "Current Stage"
                            : "Upcoming"}
                        </Badge>
                      </div>

                      <h2 className="mt-1.5 text-base font-bold text-slate-900 sm:text-lg">
                        {stage.title}
                      </h2>
                      <p className="mt-1 text-sm text-slate-600">
                        {stage.description}
                      </p>

                      <div className="mt-3 max-w-md">
                        <ProgressBar
                          value={stage.completionPct}
                          label={`${stage.completedCount} of ${stage.totalCount} topics`}
                          tone={isCompleted ? "emerald" : "indigo"}
                          size="sm"
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleExpand(stage.id)}
                      aria-expanded={expanded}
                      aria-controls={`topics-${stage.id}`}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                    >
                      {expanded ? "Collapse" : "Expand Topics"}
                      {expanded ? (
                        <ChevronUp className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>

                  {expanded && (
                    <ul
                      id={`topics-${stage.id}`}
                      className="mt-5 grid grid-cols-1 gap-2.5 border-t border-slate-100 pt-4 sm:grid-cols-2"
                    >
                      {stage.topics.map((topic) => (
                        <li key={topic.id}>
                          <button
                            type="button"
                            onClick={() => toggleRoadmapTopic(topic.id)}
                            aria-pressed={topic.completed}
                            className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-3 text-left transition ${
                              topic.completed
                                ? "border-emerald-200 bg-emerald-50/60"
                                : "border-slate-200 bg-slate-50/40 hover:border-indigo-200 hover:bg-white"
                            }`}
                          >
                            <span className="flex min-w-0 items-center gap-2.5">
                              {topic.completed ? (
                                <CheckCircle2
                                  className="h-5 w-5 shrink-0 text-emerald-600"
                                  aria-hidden="true"
                                />
                              ) : (
                                <Circle
                                  className="h-5 w-5 shrink-0 text-slate-300"
                                  aria-hidden="true"
                                />
                              )}
                              <span
                                className={`text-sm font-medium ${
                                  topic.completed
                                    ? "text-slate-500 line-through"
                                    : "text-slate-800"
                                }`}
                              >
                                {topic.title}
                              </span>
                            </span>
                            <span
                              className={`shrink-0 text-[11px] font-semibold ${
                                topic.completed
                                  ? "text-emerald-700"
                                  : "text-slate-400"
                              }`}
                            >
                              {topic.completed ? "Done" : "Mark done"}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </Card>
              </li>
            );
          })}
        </ol>
      )}

      {/* Gemini Career & Next-Step Recommendations (never overwrites completed roadmap progress) */}
      <AiRecommendationsPanel />
    </div>
  );
}
