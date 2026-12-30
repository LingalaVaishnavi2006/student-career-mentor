"use client";

import { useEffect, useRef, useState } from "react";
import {
  Bookmark,
  BookOpen,
  Clock,
  ExternalLink,
  FileText,
  Layers,
  PlayCircle,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { SAMPLE_RESOURCES } from "@/data/mockData";
import { SOFTWARE_INTERNSHIP_ROADMAP } from "@/data/roadmapData";
import { useMentor } from "@/context/MentorContext";
import type { LearningResource } from "@/types/mentor";

type ResourceCategory = LearningResource["category"];

const CATEGORY_FILTERS: Array<"All" | ResourceCategory> = [
  "All",
  "DSA & Coding",
  "Project Build",
  "Core CS",
  "System Design",
  "Interview Prep",
];

export default function LearningResourcesPage() {
  const { savedResourceIds, toggleResourceBookmark, roadmapStages } =
    useMentor();
  const [selectedCategory, setSelectedCategory] = useState<
    "All" | ResourceCategory
  >("All");
  const [selectedStage, setSelectedStage] = useState<number | "all">("all");
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeResource, setActiveResource] =
    useState<LearningResource | null>(null);
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  const currentStage =
    roadmapStages.find((s) => s.status === "current") ?? roadmapStages[0];

  const resources = SAMPLE_RESOURCES.map((item) => ({
    ...item,
    bookmarked: savedResourceIds.includes(item.id),
  }));

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (activeResource && !dialog.open) {
      dialog.showModal();
    } else if (!activeResource && dialog.open) {
      dialog.close();
    }
  }, [activeResource]);

  function toggleBookmark(id: string) {
    void toggleResourceBookmark(id);
  }

  const filtered = resources.filter((item) => {
    const matchesCat =
      selectedCategory === "All" || item.category === selectedCategory;
    const matchesStage =
      selectedStage === "all" || item.stageNumber === selectedStage;
    const matchesBookmark = !bookmarkedOnly || item.bookmarked;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.topic.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q) ||
      item.provider.toLowerCase().includes(q);
    return matchesCat && matchesStage && matchesBookmark && matchesSearch;
  });

  return (
    <div className="space-y-6">
      {/* Stage Focus Callout */}
      {currentStage && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-200 bg-indigo-50/75 px-5 py-3.5">
          <div className="flex items-center gap-2.5 text-xs sm:text-sm">
            <Layers className="h-4 w-4 shrink-0 text-indigo-600" aria-hidden="true" />
            <p className="text-slate-700">
              Your current roadmap stage is{" "}
              <strong className="text-slate-900">
                Stage {currentStage.stageNumber}: {currentStage.title}
              </strong>
              . Filter resources directly to this stage anytime.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              setSelectedStage((prev) =>
                prev === currentStage.stageNumber
                  ? "all"
                  : currentStage.stageNumber
              )
            }
            className="rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-700"
          >
            {selectedStage === currentStage.stageNumber
              ? "Showing Current Stage (Reset)"
              : `Filter Stage ${currentStage.stageNumber} Resources`}
          </button>
        </div>
      )}

      {/* Filter & Search Toolbar */}
      <Card>
        <div className="space-y-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap gap-2">
              {CATEGORY_FILTERS.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                    selectedCategory === cat
                      ? "bg-slate-900 text-white shadow-xs"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setBookmarkedOnly((prev) => !prev)}
                aria-pressed={bookmarkedOnly}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                  bookmarkedOnly
                    ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                Saved Only ({resources.filter((r) => r.bookmarked).length})
              </button>

              <search className="relative flex-1 sm:w-64 sm:flex-none">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  aria-label="Search learning resources"
                  placeholder="Search topic, title, provider..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="min-h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:bg-white focus:outline-none"
                />
              </search>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
            <label
              htmlFor="resource-stage-filter"
              className="text-xs font-semibold text-slate-600"
            >
              Roadmap Stage:
            </label>
            <select
              id="resource-stage-filter"
              value={selectedStage}
              onChange={(e) =>
                setSelectedStage(
                  e.target.value === "all" ? "all" : Number(e.target.value)
                )
              }
              className="min-h-9 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-800 focus:border-indigo-600 focus:bg-white focus:outline-none"
            >
              <option value="all">All 8 Roadmap Stages</option>
              {SOFTWARE_INTERNSHIP_ROADMAP.map((stage) => (
                <option key={stage.id} value={stage.stageNumber}>
                  Stage {stage.stageNumber}: {stage.title}
                </option>
              ))}
            </select>
          </div>
        </div>
      </Card>

      {/* Resource Cards */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-6 w-6" aria-hidden="true" />}
          title="No learning resources match your filters"
          description="Try clearing your stage, category, or saved filter to browse all verified learning materials."
          action={
            <button
              type="button"
              onClick={() => {
                setSelectedCategory("All");
                setSelectedStage("all");
                setBookmarkedOnly(false);
                setSearchQuery("");
              }}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700"
            >
              Show All Resources
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((item) => {
            const isCurrentStageMatch =
              currentStage && item.stageNumber === currentStage.stageNumber;
            return (
              <Card
                key={item.id}
                hoverable
                className={`flex flex-col justify-between ${
                  isCurrentStageMatch ? "border-indigo-200/90" : ""
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      <Badge tone="navy">Stage {item.stageNumber}</Badge>
                      <Badge tone="indigo">{item.category}</Badge>
                      <Badge tone="slate">{item.difficulty}</Badge>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleBookmark(item.id)}
                      aria-pressed={item.bookmarked}
                      aria-label={
                        item.bookmarked
                          ? `Remove ${item.title} from saved`
                          : `Save ${item.title}`
                      }
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition ${
                        item.bookmarked
                          ? "border-indigo-200 bg-indigo-50 text-indigo-600"
                          : "border-slate-200 bg-white text-slate-400 hover:text-slate-700"
                      }`}
                    >
                      <Bookmark
                        className={`h-4 w-4 ${
                          item.bookmarked ? "fill-indigo-600" : ""
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  </div>

                  <h3 className="mt-4 text-base font-bold text-slate-900">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-xs font-medium text-indigo-600">
                    {item.provider} • Topic: {item.topic}
                  </p>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                    {item.description}
                  </p>
                </div>

                <div className="mt-5 space-y-3 border-t border-slate-100 pt-4">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      {item.duration}
                    </span>
                    <span>{item.format}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700"
                    >
                      Open Resource
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                    <button
                      type="button"
                      onClick={() => setActiveResource(item)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                    >
                      {item.format === "Video" ? (
                        <PlayCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      Summary
                    </button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Accessible Resource Detail Modal */}
      <dialog
        ref={dialogRef}
        onCancel={(e) => {
          e.preventDefault();
          setActiveResource(null);
        }}
        className="m-auto w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl backdrop:bg-slate-900/50"
      >
        {activeResource && (
          <div>
            <div className="flex items-start justify-between gap-4">
              <div className="flex flex-wrap gap-2">
                <Badge tone="navy">Stage {activeResource.stageNumber}</Badge>
                <Badge tone="indigo">{activeResource.category}</Badge>
                <Badge tone="slate">{activeResource.difficulty}</Badge>
              </div>
              <button
                type="button"
                onClick={() => setActiveResource(null)}
                aria-label="Close resource summary"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <h2 className="mt-4 text-xl font-bold text-slate-900">
              {activeResource.title}
            </h2>
            <p className="mt-1 text-xs font-medium text-slate-500">
              {activeResource.provider} • {activeResource.duration} •{" "}
              {activeResource.recommendedFor}
            </p>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              {activeResource.description}
            </p>

            <div className="mt-5 rounded-2xl bg-slate-50 p-4">
              <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-indigo-600">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Key Topics Covered
              </p>
              <ul className="mt-2.5 space-y-2 text-sm text-slate-700">
                {activeResource.highlights.map((h) => (
                  <li key={h} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-600" />
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-6 flex flex-wrap justify-end gap-3">
              <button
                type="button"
                onClick={() => toggleBookmark(activeResource.id)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                {resources.find((r) => r.id === activeResource.id)?.bookmarked
                  ? "Remove Bookmark"
                  : "Bookmark Resource"}
              </button>
              <a
                href={activeResource.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
              >
                Open Official Resource
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
