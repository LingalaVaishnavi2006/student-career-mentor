"use client";

import { useState } from "react";
import {
  BookOpen,
  Compass,
  FolderGit2,
  Lightbulb,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Wrench,
} from "lucide-react";
import { Card, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { useMentor } from "@/context/MentorContext";

interface AiRecommendationsPanelProps {
  compact?: boolean;
}

export function AiRecommendationsPanel({
  compact = false,
}: AiRecommendationsPanelProps) {
  const { recommendations, generateRecommendations, isSaving } = useMentor();
  const [localLoading, setLocalLoading] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  async function handleGenerate() {
    setLocalLoading(true);
    setLocalError(null);
    try {
      await generateRecommendations();
    } catch (err) {
      setLocalError(
        err instanceof Error
          ? err.message
          : "Unable to generate Gemini recommendations right now."
      );
    } finally {
      setLocalLoading(false);
    }
  }

  const busy = localLoading || isSaving;

  return (
    <Card>
      <CardHeader
        title="Gemini AI Career & Learning Recommendations"
        subtitle="Personalized guidance based on your career goal, completed roadmap topics, study time, and quiz performance."
        badge={
          <Badge tone="indigo">
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            Gemini AI
          </Badge>
        }
        action={
          <button
            type="button"
            disabled={busy}
            onClick={handleGenerate}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${localLoading ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            {localLoading
              ? "Analyzing Progress..."
              : recommendations
              ? "Refresh AI Advice"
              : "Generate AI Advice"}
          </button>
        }
      />

      {localError && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 sm:text-sm"
        >
          {localError}
        </div>
      )}

      {!recommendations ? (
        <EmptyState
          icon={<Sparkles className="h-6 w-6" aria-hidden="true" />}
          title="No AI recommendations generated yet"
          description="Click Generate AI Advice to get personalized next topics, skill gaps, revision prompts, and portfolio project ideas from Gemini."
          action={
            <button
              type="button"
              disabled={busy}
              onClick={handleGenerate}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
            >
              {localLoading ? "Generating..." : "Generate AI Recommendations"}
            </button>
          }
        />
      ) : (
        <div className="space-y-5">
          {/* Contextual Assistant Insights */}
          {recommendations.assistantInsights.length > 0 && (
            <div className="rounded-2xl border border-indigo-100 bg-indigo-50/60 p-4">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-700">
                <Lightbulb className="h-4 w-4" aria-hidden="true" />
                Contextual Learning Assistant Notes
              </p>
              <ul className="mt-2.5 space-y-1.5 text-sm text-slate-700">
                {recommendations.assistantInsights.map((tip) => (
                  <li key={tip} className="flex items-start gap-2">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-600" />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Core Recommendation Columns */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700">
                <Compass className="h-4 w-4 text-indigo-600" aria-hidden="true" />
                What to Learn Next
              </p>
              <ul className="mt-3 space-y-2.5">
                {recommendations.nextToLearn.map((item) => (
                  <li
                    key={item.title}
                    className="rounded-xl bg-white p-3 ring-1 ring-slate-200/80"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900">
                        {item.title}
                      </span>
                      {item.priority && (
                        <Badge
                          tone={
                            item.priority === "High"
                              ? "rose"
                              : item.priority === "Medium"
                              ? "amber"
                              : "slate"
                          }
                        >
                          {item.priority}
                        </Badge>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-slate-600">{item.reason}</p>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700">
                <Wrench className="h-4 w-4 text-indigo-600" aria-hidden="true" />
                Skills to Improve
              </p>
              <ul className="mt-3 space-y-2.5">
                {recommendations.skillsToImprove.map((item) => (
                  <li
                    key={item.title}
                    className="rounded-xl bg-white p-3 ring-1 ring-slate-200/80"
                  >
                    <p className="text-xs font-bold text-slate-900">
                      {item.title}
                    </p>
                    <p className="mt-1 text-xs text-slate-600">{item.reason}</p>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 md:col-span-2 lg:col-span-1">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700">
                <RotateCcw className="h-4 w-4 text-indigo-600" aria-hidden="true" />
                Topics to Revise
              </p>
              {recommendations.topicsToRevise.length === 0 ? (
                <p className="mt-3 text-xs text-slate-500">
                  No urgent revision flags right now.
                </p>
              ) : (
                <ul className="mt-3 space-y-2.5">
                  {recommendations.topicsToRevise.map((item) => (
                    <li
                      key={item.title}
                      className="rounded-xl bg-white p-3 ring-1 ring-slate-200/80"
                    >
                      <p className="text-xs font-bold text-slate-900">
                        {item.title}
                      </p>
                      <p className="mt-1 text-xs text-slate-600">
                        {item.reason}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {!compact && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="rounded-2xl border border-slate-200 bg-white p-4 lg:col-span-8">
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700">
                  <FolderGit2 className="h-4 w-4 text-indigo-600" aria-hidden="true" />
                  Recommended Projects for Your Level
                </p>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {recommendations.suitableProjects.map((proj) => (
                    <div
                      key={proj.title}
                      className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5"
                    >
                      <p className="text-sm font-bold text-slate-900">
                        {proj.title}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">
                        {proj.description}
                      </p>
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {proj.skillsUsed.map((s) => (
                          <Badge key={s} tone="indigo">
                            {s}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4 lg:col-span-4">
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700">
                  <BookOpen className="h-4 w-4 text-indigo-600" aria-hidden="true" />
                  Key Career Goal Skills
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {recommendations.careerGoalSkills.map((skill) => (
                    <Badge key={skill} tone="navy">
                      {skill}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
