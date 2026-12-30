"use client";

import { useState, useSyncExternalStore } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Code2,
  ExternalLink,
  HelpCircle,
  History,
  Sparkles,
  XCircle,
} from "lucide-react";
import { Card, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { EmptyState } from "@/components/ui/EmptyState";
import { SAMPLE_CODING_CHALLENGES } from "@/data/mockData";
import { useMentor } from "@/context/MentorContext";
import { getChallengeStatuses, saveChallengeStatuses } from "@/lib/storage";
import type {
  ClientQuizQuestion,
  CodingChallenge,
  QuizAttemptRecord,
  QuizReviewItem,
} from "@/types/mentor";

const TOPIC_SUGGESTIONS = [
  "Arrays & Sliding Window",
  "Trees & Graphs",
  "Object-Oriented Programming",
  "React & Frontend State",
  "SQL & Database Indexing",
  "REST APIs & Authentication",
];

const LANGUAGE_OPTIONS = [
  "Language-Agnostic",
  "Java",
  "Python",
  "C",
  "C++",
  "JavaScript",
];

const emptySubscribe = () => () => {};

export default function QuizAndPracticePage() {
  const { profile, quizAttempts, refreshProgress, summary, roadmapStages } =
    useMentor();
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  // Quiz generator config (falls back to hydrated profile preferences until user overrides)
  const [topic, setTopic] = useState("Arrays & Sliding Window");
  const [languageOverride, setLanguageOverride] = useState<string | null>(null);
  const [difficultyOverride, setDifficultyOverride] = useState<
    "Beginner" | "Intermediate" | "Advanced" | null
  >(null);
  const [questionCount, setQuestionCount] = useState(5);

  const language = languageOverride ?? profile?.preferredLanguage ?? "Python";
  const difficulty = difficultyOverride ?? profile?.skillLevel ?? "Intermediate";

  // Active AI quiz state
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [questions, setQuestions] = useState<ClientQuizQuestion[]>([]);
  const [answers, setAnswers] = useState<Array<number | null>>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [generating, setGenerating] = useState(false);
  const [submittingQuiz, setSubmittingQuiz] = useState(false);
  const [quizError, setQuizError] = useState<string | null>(null);
  const [gradedResult, setGradedResult] = useState<{
    attempt: QuizAttemptRecord;
    review: QuizReviewItem[];
  } | null>(null);

  // Coding practice queue (self-tracked local checklist; no code execution claimed)
  const [challengeStatusOverride, setChallengeStatusOverride] = useState<
    Record<string, CodingChallenge["status"]> | null
  >(null);
  const [difficultyFilter, setDifficultyFilter] = useState<
    "All" | "Easy" | "Medium" | "Hard"
  >("All");
  const [stageScope, setStageScope] = useState<"current" | "all">("current");

  const currentStage =
    roadmapStages.find((s) => s.status === "current") ?? roadmapStages[0];

  const challengeStatuses =
    challengeStatusOverride ?? (isClient ? getChallengeStatuses() : {});

  const challenges = SAMPLE_CODING_CHALLENGES.map((c) => ({
    ...c,
    status: challengeStatuses[c.id] ?? c.status,
  }));

  async function handleGenerateQuiz(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (topic.trim().length < 2) {
      setQuizError("Please enter or select a quiz topic.");
      return;
    }

    setGenerating(true);
    setQuizError(null);
    setGradedResult(null);

    try {
      const res = await fetch("/api/quiz/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: topic.trim(),
          programmingLanguage:
            language === "Language-Agnostic" ? undefined : language,
          difficulty,
          questionCount,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to generate AI quiz.");
      }

      setAttemptId(data.attemptId);
      setQuestions(data.questions);
      setAnswers(new Array(data.questions.length).fill(null));
      setCurrentIndex(0);
    } catch (err) {
      setQuizError(
        err instanceof Error ? err.message : "Failed to generate AI quiz."
      );
    } finally {
      setGenerating(false);
    }
  }

  function selectOption(optionIdx: number) {
    setAnswers((prev) =>
      prev.map((val, idx) => (idx === currentIndex ? optionIdx : val))
    );
  }

  async function handleSubmitQuiz() {
    if (!attemptId) return;
    if (answers.some((a) => a === null)) {
      setQuizError(
        "Please answer every question before submitting your quiz for grading."
      );
      return;
    }

    setSubmittingQuiz(true);
    setQuizError(null);
    try {
      const res = await fetch("/api/quiz/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          attemptId,
          answers,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to grade quiz.");
      }

      setGradedResult({
        attempt: data.attempt,
        review: data.review,
      });
      await refreshProgress();
    } catch (err) {
      setQuizError(
        err instanceof Error ? err.message : "Failed to submit quiz."
      );
    } finally {
      setSubmittingQuiz(false);
    }
  }

  function cycleChallengeStatus(id: string) {
    const order: CodingChallenge["status"][] = ["Todo", "Attempted", "Solved"];
    const nextMap: Record<string, CodingChallenge["status"]> = {
      ...challengeStatuses,
    };
    const current =
      nextMap[id] ??
      SAMPLE_CODING_CHALLENGES.find((c) => c.id === id)?.status ??
      "Todo";
    nextMap[id] = order[(order.indexOf(current) + 1) % order.length];
    saveChallengeStatuses(nextMap);
    setChallengeStatusOverride(nextMap);
  }

  const filteredChallenges = challenges.filter((c) => {
    const matchesDiff =
      difficultyFilter === "All" || c.difficulty === difficultyFilter;
    const matchesStage =
      stageScope === "all" ||
      !currentStage ||
      c.stageNumber === currentStage.stageNumber;
    return matchesDiff && matchesStage;
  });

  const currentQuestion = questions[currentIndex];
  const answeredCount = answers.filter((a) => a !== null).length;

  return (
    <div className="space-y-6">
      {/* Gemini Quiz Configuration */}
      <Card>
        <CardHeader
          title="Gemini AI Technical Quiz Generator"
          subtitle="Select a topic, language, difficulty, and length. Correct answers stay hidden on the server until you submit."
          badge={
            <Badge tone="indigo">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              Server-Graded AI Quiz
            </Badge>
          }
          action={
            summary.averageQuizScore !== null ? (
              <Badge tone="emerald">
                Avg Score: {summary.averageQuizScore}% ({summary.quizAttemptsCount}{" "}
                attempt{summary.quizAttemptsCount === 1 ? "" : "s"})
              </Badge>
            ) : undefined
          }
        />

        {quizError && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
          >
            {quizError}
          </div>
        )}

        <form onSubmit={handleGenerateQuiz} className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {TOPIC_SUGGESTIONS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setTopic(preset)}
                className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                  topic === preset
                    ? "border-indigo-600 bg-indigo-600 text-white"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-200"
                }`}
              >
                {preset}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label
                htmlFor="quiz-topic"
                className="mb-1 block text-xs font-semibold text-slate-700"
              >
                Quiz Topic
              </label>
              <input
                id="quiz-topic"
                type="text"
                required
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g. Binary Trees"
                className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="quiz-language"
                className="mb-1 block text-xs font-semibold text-slate-700"
              >
                Programming Language
              </label>
              <select
                id="quiz-language"
                value={language}
                onChange={(e) => setLanguageOverride(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
              >
                {LANGUAGE_OPTIONS.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="quiz-difficulty"
                className="mb-1 block text-xs font-semibold text-slate-700"
              >
                Difficulty Level
              </label>
              <select
                id="quiz-difficulty"
                value={difficulty}
                onChange={(e) =>
                  setDifficultyOverride(
                    e.target.value as "Beginner" | "Intermediate" | "Advanced"
                  )
                }
                className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="quiz-count"
                className="mb-1 block text-xs font-semibold text-slate-700"
              >
                Number of Questions
              </label>
              <select
                id="quiz-count"
                value={questionCount}
                onChange={(e) => setQuestionCount(Number(e.target.value))}
                className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
              >
                {[3, 5, 8, 10].map((num) => (
                  <option key={num} value={num}>
                    {num} Questions
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={generating}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              {generating ? "Generating Questions..." : "Generate AI Quiz"}
            </button>
          </div>
        </form>
      </Card>

      {/* Active Quiz Runner OR Graded Review */}
      {gradedResult ? (
        <Card>
          <div className="mb-6 rounded-2xl border border-indigo-100 bg-indigo-50/50 p-6 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-600 text-white">
              <Award className="h-7 w-7" aria-hidden="true" />
            </div>
            <h2 className="mt-4 text-xl font-bold text-slate-900">
              Quiz Graded &amp; Saved!
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              You answered{" "}
              <strong className="text-indigo-700">
                {gradedResult.attempt.correctAnswers} /{" "}
                {gradedResult.attempt.totalQuestions}
              </strong>{" "}
              correctly ({gradedResult.attempt.scorePercentage}%).
            </p>
          </div>

          <div className="space-y-4">
            {gradedResult.review.map((item, idx) => (
              <div
                key={item.questionId}
                className={`rounded-2xl border p-4 ${
                  item.isCorrect
                    ? "border-emerald-200 bg-emerald-50/35"
                    : "border-rose-200 bg-rose-50/35"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-bold text-slate-900">
                    {idx + 1}. {item.questionText}
                  </p>
                  {item.isCorrect ? (
                    <CheckCircle2
                      className="h-5 w-5 shrink-0 text-emerald-600"
                      aria-hidden="true"
                    />
                  ) : (
                    <XCircle
                      className="h-5 w-5 shrink-0 text-rose-600"
                      aria-hidden="true"
                    />
                  )}
                </div>
                <p className="mt-2 text-xs text-slate-700">
                  <strong>Your answer:</strong>{" "}
                  {item.options[item.selectedIndex]}
                  {!item.isCorrect && (
                    <>
                      {" "}
                      • <strong className="text-emerald-700">Correct:</strong>{" "}
                      {item.options[item.correctIndex]}
                    </>
                  )}
                </p>
                <p className="mt-1.5 text-xs text-slate-600">
                  <strong>Explanation:</strong> {item.explanation}
                </p>
              </div>
            ))}
          </div>
        </Card>
      ) : questions.length > 0 && currentQuestion ? (
        <Card>
          <CardHeader
            title={`Quiz: ${topic}`}
            subtitle="Answers are graded securely on the server after you submit all questions."
            badge={
              <Badge tone="indigo">
                {answeredCount} / {questions.length} answered
              </Badge>
            }
          />

          <div className="mb-4">
            <ProgressBar
              value={(answeredCount / questions.length) * 100}
              label={`Question ${currentIndex + 1} of ${questions.length}`}
              size="sm"
            />
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-5">
            <p className="flex items-start gap-2.5 text-base font-semibold text-slate-900">
              <HelpCircle
                className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600"
                aria-hidden="true"
              />
              <span>{currentQuestion.questionText}</span>
            </p>

            <div className="mt-4 grid grid-cols-1 gap-2.5">
              {currentQuestion.options.map((option, idx) => {
                const isSelected = answers[currentIndex] === idx;
                return (
                  <button
                    key={`${currentQuestion.id}-${idx}`}
                    type="button"
                    onClick={() => selectOption(idx)}
                    className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left text-sm font-medium transition ${
                      isSelected
                        ? "border-indigo-600 bg-indigo-50 text-indigo-900 ring-2 ring-indigo-600/15"
                        : "border-slate-200 bg-white text-slate-800 hover:border-indigo-300"
                    }`}
                  >
                    <span>{option}</span>
                  </button>
                );
              })}
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                disabled={currentIndex === 0}
                onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Previous
              </button>

              <div className="flex gap-2.5">
                {currentIndex + 1 < questions.length ? (
                  <button
                    type="button"
                    onClick={() =>
                      setCurrentIndex((prev) =>
                        Math.min(questions.length - 1, prev + 1)
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-5 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
                  >
                    Next Question
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={submittingQuiz}
                    onClick={handleSubmitQuiz}
                    className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
                  >
                    {submittingQuiz ? "Grading Quiz..." : "Submit Quiz for Score"}
                  </button>
                )}
              </div>
            </div>
          </div>
        </Card>
      ) : null}

      {/* Previous Quiz Attempts from Supabase */}
      <Card>
        <CardHeader
          title="Previous Quiz Attempts"
          subtitle="All graded quiz attempts saved in your Supabase account."
          badge={<History className="h-4 w-4 text-indigo-600" aria-hidden="true" />}
        />

        {quizAttempts.length === 0 ? (
          <EmptyState
            icon={<Award className="h-6 w-6" aria-hidden="true" />}
            title="No quiz attempts recorded yet"
            description="Generate an AI quiz above and submit your answers to track your accuracy over time."
          />
        ) : (
          <ul className="divide-y divide-slate-100">
            {quizAttempts.map((att) => (
              <li
                key={att.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0"
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900">
                    {att.quizTopic}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {att.difficulty}
                    {att.programmingLanguage
                      ? ` • ${att.programmingLanguage}`
                      : ""}{" "}
                    • {att.correctAnswers}/{att.totalQuestions} correct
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

      {/* Stage-Matched Coding Practice Recommendations */}
      <Card>
        <CardHeader
          title="Recommended Coding Practice"
          subtitle={
            currentStage
              ? `Tailored to Stage ${currentStage.stageNumber}: ${currentStage.title} (${language}). Self-tracked checklist — code execution is not run in-browser.`
              : "Self-tracked coding practice prompts. Click a status badge to track your progress."
          }
          badge={<Code2 className="h-4 w-4 text-indigo-600" aria-hidden="true" />}
          action={
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-xl bg-slate-100 p-0.5">
                <button
                  type="button"
                  onClick={() => setStageScope("current")}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                    stageScope === "current"
                      ? "bg-white text-slate-900 shadow-2xs"
                      : "text-slate-600"
                  }`}
                >
                  Current Stage
                </button>
                <button
                  type="button"
                  onClick={() => setStageScope("all")}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                    stageScope === "all"
                      ? "bg-white text-slate-900 shadow-2xs"
                      : "text-slate-600"
                  }`}
                >
                  All Stages
                </button>
              </div>
              <div className="flex flex-wrap gap-1">
                {(["All", "Easy", "Medium", "Hard"] as const).map((diff) => (
                  <button
                    key={diff}
                    type="button"
                    onClick={() => setDifficultyFilter(diff)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                      difficultyFilter === diff
                        ? "bg-slate-900 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {diff}
                  </button>
                ))}
              </div>
            </div>
          }
        />

        {filteredChallenges.length === 0 ? (
          <EmptyState
            icon={<Code2 className="h-6 w-6" aria-hidden="true" />}
            title="No practice prompts match this filter"
            description="Try switching to All Stages or clearing the difficulty filter to view all recommended coding exercises."
            action={
              <button
                type="button"
                onClick={() => {
                  setStageScope("all");
                  setDifficultyFilter("All");
                }}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                Show All Practice Prompts
              </button>
            }
          />
        ) : (
          <ul className="divide-y divide-slate-100">
            {filteredChallenges.map((challenge) => (
              <li
                key={challenge.id}
                className="flex flex-col justify-between gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="navy">Stage {challenge.stageNumber}</Badge>
                    <p className="text-sm font-semibold text-slate-900">
                      {challenge.title}
                    </p>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    {challenge.practiceNote}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {challenge.topic} • ~{challenge.estimatedMinutes} min •{" "}
                    {challenge.companyTag}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <a
                    href={challenge.referenceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                  >
                    Guide
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                  <Badge
                    tone={
                      challenge.difficulty === "Easy"
                        ? "emerald"
                        : challenge.difficulty === "Medium"
                        ? "amber"
                        : "rose"
                    }
                  >
                    {challenge.difficulty}
                  </Badge>
                  <button
                    type="button"
                    onClick={() => cycleChallengeStatus(challenge.id)}
                    title="Click to update self-tracked status"
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                      challenge.status === "Solved"
                        ? "bg-emerald-600 text-white"
                        : challenge.status === "Attempted"
                        ? "bg-indigo-100 text-indigo-800"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    {challenge.status}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
