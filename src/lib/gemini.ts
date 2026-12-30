import { GoogleGenAI, Type, type Schema } from "@google/genai";
import { z } from "zod";
import {
  DEFAULT_GEMINI_MODEL,
  getGeminiConfig,
  isGeminiConfigured,
} from "@/lib/env";
import type {
  AiQuizQuestionFull,
  AiRecommendations,
  SkillLevel,
  TaskCategory,
  TaskDifficulty,
} from "@/types/mentor";

const FALLBACK_GEMINI_MODELS = [
  DEFAULT_GEMINI_MODEL,
  "gemini-3.5-flash",
  "gemini-3.1-flash-lite",
];

export class GeminiApiError extends Error {
  status: number;
  constructor(message: string, status = 502) {
    super(message);
    this.name = "GeminiApiError";
    this.status = status;
  }
}

function assertServerOnly() {
  if (typeof window !== "undefined") {
    throw new Error("gemini.ts must only execute on the server.");
  }
}

function getGenAiClient() {
  assertServerOnly();
  const { apiKey, model } = getGeminiConfig();
  return {
    ai: new GoogleGenAI({ apiKey }),
    model,
  };
}

function extractApiStatus(err: unknown): number | undefined {
  if (typeof err === "object" && err !== null && "status" in err) {
    const s = (err as { status?: unknown }).status;
    if (typeof s === "number") return s;
  }
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes("404") || msg.includes("NOT_FOUND")) return 404;
  if (msg.includes("503") || msg.includes("UNAVAILABLE")) return 503;
  if (msg.includes("429") || msg.includes("RESOURCE_EXHAUSTED")) return 429;
  if (msg.includes("401") || msg.includes("403") || msg.includes("API_KEY")) {
    return 401;
  }
  return undefined;
}

function formatGeminiError(err: unknown): GeminiApiError {
  const status = extractApiStatus(err);
  if (status === 401) {
    return new GeminiApiError(
      "Gemini API authentication failed. Please check your GEMINI_API_KEY in .env.local.",
      502
    );
  }
  if (status === 404) {
    return new GeminiApiError(
      "The configured Gemini model was not found or is deprecated. Update GEMINI_MODEL to gemini-3.5-flash-lite.",
      502
    );
  }
  if (status === 429) {
    return new GeminiApiError(
      "Gemini API quota or rate limit exceeded. Please wait a moment and try again.",
      429
    );
  }
  if (status === 503) {
    return new GeminiApiError(
      "Gemini AI service is temporarily experiencing high demand. Please try again shortly.",
      503
    );
  }
  const message =
    err instanceof Error ? err.message : "Unexpected Gemini API error.";
  return new GeminiApiError(message, 502);
}

/**
 * Shared server-side helper for structured Gemini JSON calls with automatic
 * fallback across supported current Flash models on 404/503 responses.
 */
async function callGeminiStructuredJson(params: {
  prompt: string;
  responseSchema: Schema;
  temperature: number;
}): Promise<{ text: string; usedModel: string }> {
  if (!isGeminiConfigured()) {
    throw new GeminiApiError("GEMINI_API_KEY is missing.", 503);
  }

  const { ai, model } = getGenAiClient();
  const candidates = Array.from(new Set([model, ...FALLBACK_GEMINI_MODELS]));

  let lastError: unknown;
  for (const candidate of candidates) {
    try {
      const response = await ai.models.generateContent({
        model: candidate,
        contents: params.prompt,
        config: {
          temperature: params.temperature,
          responseMimeType: "application/json",
          responseSchema: params.responseSchema,
        },
      });

      const text = response.text;
      if (!text) {
        throw new GeminiApiError("Gemini returned an empty response.", 502);
      }
      return { text, usedModel: candidate };
    } catch (err) {
      lastError = err;
      const status = extractApiStatus(err);
      // Retry next candidate only on model-not-found (404) or transient availability (503)
      if (status === 404 || status === 503) {
        continue;
      }
      throw formatGeminiError(err);
    }
  }

  throw formatGeminiError(lastError);
}

function stripMarkdownFences(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith("```")) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();
  }
  return trimmed;
}

// ============================================================================
// 1. AI Daily Study Planner
// ============================================================================

const AiStudyTaskSchema = z.object({
  title: z.string().min(3).max(160),
  topic: z.string().min(2).max(100),
  description: z.string().min(5).max(500),
  category: z.enum([
    "Revision",
    "Concept Learning",
    "Coding Practice",
    "Project Build",
    "Mistake Review",
    "Internship Prep",
  ]),
  estimatedDurationMinutes: z.number().int().min(5).max(240),
  difficulty: z.enum(["Easy", "Medium", "Hard"]),
  learningActivity: z.string().min(3).max(300),
  practiceActivity: z.string().min(3).max(300),
  resourceSuggestion: z.string().min(3).max(240),
});

const AiStudyPlanResponseSchema = z.object({
  planTitle: z.string().min(3).max(160),
  planDescription: z.string().min(5).max(500),
  tasks: z.array(AiStudyTaskSchema).min(1).max(8),
});

export interface AiStudyPlanContext {
  careerGoal: string;
  academicYear: string;
  skillLevel: SkillLevel;
  preferredLanguage: string;
  skillsToImprove: string[];
  completedTopics: string[];
  unfinishedTasks: string[];
  strugglingTopics: string[];
  previousPlanTitles: string[];
  availableMinutes: number;
  budgetMinutes: number;
}

export interface ValidatedAiStudyPlan {
  planTitle: string;
  planDescription: string;
  tasks: Array<{
    title: string;
    topic: string;
    description: string;
    category: TaskCategory;
    estimatedDurationMinutes: number;
    difficulty: TaskDifficulty;
    learningActivity: string;
    practiceActivity: string;
    resourceSuggestion: string;
  }>;
  aiModel: string;
}

/**
 * Recalculates and strictly clamps task durations in application code
 * so total task duration NEVER exceeds budgetMinutes.
 */
function enforceDurationBudget(
  tasks: z.infer<typeof AiStudyTaskSchema>[],
  budgetMinutes: number
): ValidatedAiStudyPlan["tasks"] {
  if (budgetMinutes <= 0) return [];

  const totalRaw = tasks.reduce(
    (sum, t) => sum + t.estimatedDurationMinutes,
    0
  );

  let adjusted = tasks.map((t) => ({ ...t }));

  if (totalRaw > budgetMinutes) {
    const scale = budgetMinutes / totalRaw;
    adjusted = adjusted.map((t) => ({
      ...t,
      estimatedDurationMinutes: Math.max(
        5,
        Math.floor(t.estimatedDurationMinutes * scale)
      ),
    }));
  }

  // Fit tasks sequentially within exact budgetMinutes
  const fitted: ValidatedAiStudyPlan["tasks"] = [];
  let running = 0;

  for (const task of adjusted) {
    if (running >= budgetMinutes) break;
    const remaining = budgetMinutes - running;
    if (task.estimatedDurationMinutes <= remaining) {
      fitted.push(task);
      running += task.estimatedDurationMinutes;
    } else if (remaining >= 5) {
      fitted.push({
        ...task,
        estimatedDurationMinutes: remaining,
      });
      running += remaining;
      break;
    } else if (fitted.length > 0) {
      fitted[fitted.length - 1].estimatedDurationMinutes += remaining;
      running += remaining;
      break;
    }
  }

  // If short budget left unallocated minutes and we have room, top up practice/concept task cleanly
  if (fitted.length > 0 && running < budgetMinutes && totalRaw >= budgetMinutes) {
    fitted[fitted.length - 1].estimatedDurationMinutes +=
      budgetMinutes - running;
  }

  return fitted;
}

export async function generateGeminiStudyPlan(
  ctx: AiStudyPlanContext
): Promise<ValidatedAiStudyPlan> {
  const prompt = `You are a structured academic & software career mentor planning a daily study session.
Create a personalized daily learning plan using ONLY the student context below (no personal identifiers are sent):

- Career Goal: ${ctx.careerGoal}
- Academic Year: ${ctx.academicYear}
- Current Skill Level: ${ctx.skillLevel}
- Preferred Programming Language: ${ctx.preferredLanguage}
- Skills to Improve: ${ctx.skillsToImprove.join(", ") || "Core programming & DSA"}
- Previously Completed Roadmap Topics: ${ctx.completedTopics.slice(0, 20).join(", ") || "None yet"}
- Unfinished Tasks to Consider Prioritizing: ${ctx.unfinishedTasks.slice(0, 5).join("; ") || "None"}
- Topics Needing Revision (struggled in quizzes): ${ctx.strugglingTopics.join(", ") || "None identified"}
- Recent Plan Titles (avoid repeating identically): ${ctx.previousPlanTitles.slice(0, 4).join(" | ") || "None"}
- Remaining Available Study Time Today: ${ctx.budgetMinutes} minutes (out of ${ctx.availableMinutes} min total)

STRICT RULES:
1. Total sum of estimatedDurationMinutes across ALL tasks MUST be <= ${ctx.budgetMinutes} minutes (aim for exact ${ctx.budgetMinutes} minutes).
2. Do NOT recommend topics already mastered unless revision is needed for struggling topics.
3. Prioritize unfinished tasks when appropriate.
4. Include revision for struggling topics when present.
5. Match task difficulty and language examples to ${ctx.skillLevel} level and ${ctx.preferredLanguage}.
6. If skill level is Beginner, keep activities beginner-friendly (Easy/Medium).
7. Every task must include concrete learningActivity, practiceActivity, and resourceSuggestion.`;

  const { text, usedModel } = await callGeminiStructuredJson({
    prompt,
    temperature: 0.7,
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        planTitle: { type: Type.STRING },
        planDescription: { type: Type.STRING },
        tasks: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              topic: { type: Type.STRING },
              description: { type: Type.STRING },
              category: {
                type: Type.STRING,
                enum: [
                  "Revision",
                  "Concept Learning",
                  "Coding Practice",
                  "Project Build",
                  "Mistake Review",
                  "Internship Prep",
                ],
              },
              estimatedDurationMinutes: { type: Type.INTEGER },
              difficulty: {
                type: Type.STRING,
                enum: ["Easy", "Medium", "Hard"],
              },
              learningActivity: { type: Type.STRING },
              practiceActivity: { type: Type.STRING },
              resourceSuggestion: { type: Type.STRING },
            },
            required: [
              "title",
              "topic",
              "description",
              "category",
              "estimatedDurationMinutes",
              "difficulty",
              "learningActivity",
              "practiceActivity",
              "resourceSuggestion",
            ],
          },
        },
      },
      required: ["planTitle", "planDescription", "tasks"],
    },
  });

  const parsedJson: unknown = JSON.parse(stripMarkdownFences(text));
  const validated = AiStudyPlanResponseSchema.parse(parsedJson);
  const clampedTasks = enforceDurationBudget(
    validated.tasks,
    ctx.budgetMinutes
  );

  if (clampedTasks.length === 0) {
    throw new Error("Generated tasks did not fit the available study budget.");
  }

  return {
    planTitle: validated.planTitle,
    planDescription: validated.planDescription,
    tasks: clampedTasks,
    aiModel: usedModel,
  };
}

// ============================================================================
// 2. AI Career & Contextual Assistant Recommendations
// ============================================================================

const AiRecommendationsSchema = z.object({
  nextToLearn: z
    .array(
      z.object({
        title: z.string().min(2).max(140),
        reason: z.string().min(5).max(320),
        priority: z.enum(["High", "Medium", "Low"]),
      })
    )
    .min(1)
    .max(5),
  skillsToImprove: z
    .array(
      z.object({
        title: z.string().min(2).max(140),
        reason: z.string().min(5).max(320),
        priority: z.enum(["High", "Medium", "Low"]),
      })
    )
    .min(1)
    .max(5),
  topicsToRevise: z
    .array(
      z.object({
        title: z.string().min(2).max(140),
        reason: z.string().min(5).max(320),
      })
    )
    .max(5),
  suitableProjects: z
    .array(
      z.object({
        title: z.string().min(3).max(140),
        description: z.string().min(8).max(360),
        skillsUsed: z.array(z.string().min(1).max(60)).min(1).max(6),
      })
    )
    .min(1)
    .max(4),
  careerGoalSkills: z.array(z.string().min(2).max(80)).min(2).max(8),
  assistantInsights: z.array(z.string().min(8).max(280)).min(1).max(4),
});

export interface AiRecommendationContext {
  careerGoal: string;
  academicYear: string;
  skillLevel: SkillLevel;
  preferredLanguage: string;
  skillsToImprove: string[];
  targetTimeline: string;
  completedRoadmapTopics: string[];
  incompleteRoadmapTopics: string[];
  recentQuizPerformance: Array<{
    topic: string;
    scorePercentage: number | null;
  }>;
  recentSessionMinutes: number;
}

export async function generateGeminiCareerRecommendations(
  ctx: AiRecommendationContext
): Promise<AiRecommendations> {
  const quizSummary =
    ctx.recentQuizPerformance.length > 0
      ? ctx.recentQuizPerformance
          .map((q) => `${q.topic} (${q.scorePercentage ?? 0}%)`)
          .join(", ")
      : "No quizzes taken yet";

  const prompt = `You are a structured student career mentor providing concise, actionable career & study recommendations (NOT a general chatbot).
Analyze the student's actual progress context (no PII is shared):

- Career Goal: ${ctx.careerGoal}
- Academic Year: ${ctx.academicYear}
- Skill Level: ${ctx.skillLevel}
- Preferred Language: ${ctx.preferredLanguage}
- Target Timeline: ${ctx.targetTimeline}
- Focus Skills Requested: ${ctx.skillsToImprove.join(", ")}
- Completed Roadmap Topics: ${ctx.completedRoadmapTopics.join(", ") || "None yet"}
- Next Incomplete Roadmap Topics: ${ctx.incompleteRoadmapTopics.slice(0, 12).join(", ") || "All complete"}
- Recent Quiz Performance: ${quizSummary}
- Total Logged Study Time: ${ctx.recentSessionMinutes} minutes

Provide:
1. nextToLearn: Next 2-4 concrete topics based on completed vs incomplete roadmap topics.
2. skillsToImprove: 2-4 technical skills to strengthen for ${ctx.careerGoal}.
3. topicsToRevise: 1-3 topics to revise (especially any quiz topics below 70%, or foundational review).
4. suitableProjects: 2-3 practical portfolio projects appropriate for ${ctx.skillLevel} level using ${ctx.preferredLanguage}.
5. careerGoalSkills: 4-7 core skills expected for ${ctx.careerGoal}.
6. assistantInsights: 2-3 short contextual learning tips reacting directly to their completed topics, quiz scores, and study time.`;

  const { text, usedModel } = await callGeminiStructuredJson({
    prompt,
    temperature: 0.6,
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        nextToLearn: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              reason: { type: Type.STRING },
              priority: { type: Type.STRING, enum: ["High", "Medium", "Low"] },
            },
            required: ["title", "reason", "priority"],
          },
        },
        skillsToImprove: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              reason: { type: Type.STRING },
              priority: { type: Type.STRING, enum: ["High", "Medium", "Low"] },
            },
            required: ["title", "reason", "priority"],
          },
        },
        topicsToRevise: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              reason: { type: Type.STRING },
            },
            required: ["title", "reason"],
          },
        },
        suitableProjects: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              description: { type: Type.STRING },
              skillsUsed: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ["title", "description", "skillsUsed"],
          },
        },
        careerGoalSkills: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
        assistantInsights: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
      },
      required: [
        "nextToLearn",
        "skillsToImprove",
        "topicsToRevise",
        "suitableProjects",
        "careerGoalSkills",
        "assistantInsights",
      ],
    },
  });

  const parsed: unknown = JSON.parse(stripMarkdownFences(text));
  const validated = AiRecommendationsSchema.parse(parsed);

  return {
    ...validated,
    aiModel: usedModel,
    generatedAt: new Date().toISOString(),
  };
}

// ============================================================================
// 3. AI-Generated Quizzes
// ============================================================================

const AiQuizQuestionSchema = z.object({
  questionText: z.string().min(8).max(600),
  options: z.tuple([
    z.string().min(1).max(240),
    z.string().min(1).max(240),
    z.string().min(1).max(240),
    z.string().min(1).max(240),
  ]),
  correctIndex: z.number().int().min(0).max(3),
  explanation: z.string().min(5).max(500),
  topic: z.string().min(2).max(100),
  difficulty: z.enum(["Beginner", "Intermediate", "Advanced"]),
});

const AiQuizResponseSchema = z.object({
  questions: z.array(AiQuizQuestionSchema).min(1).max(15),
});

export interface AiQuizRequestContext {
  topic: string;
  programmingLanguage?: string;
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  questionCount: number;
}

export async function generateGeminiQuiz(
  ctx: AiQuizRequestContext
): Promise<{ questions: AiQuizQuestionFull[]; aiModel: string }> {
  const count = Math.max(3, Math.min(10, Math.round(ctx.questionCount)));

  const prompt = `Generate exactly ${count} multiple-choice technical quiz questions for a computer science / software engineering student.

Parameters:
- Topic: ${ctx.topic}
- Programming Language Context: ${ctx.programmingLanguage || "Language-agnostic / General CS"}
- Difficulty: ${ctx.difficulty}

Requirements:
- Each question must have clear wording, exactly 4 distinct answer options, 1 unambiguous correctIndex (0-3), and a concise educational explanation.
- Ensure questions reflect ${ctx.difficulty} difficulty accurately.`;

  const { text, usedModel } = await callGeminiStructuredJson({
    prompt,
    temperature: 0.65,
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        questions: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              questionText: { type: Type.STRING },
              options: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              correctIndex: { type: Type.INTEGER },
              explanation: { type: Type.STRING },
              topic: { type: Type.STRING },
              difficulty: {
                type: Type.STRING,
                enum: ["Beginner", "Intermediate", "Advanced"],
              },
            },
            required: [
              "questionText",
              "options",
              "correctIndex",
              "explanation",
              "topic",
              "difficulty",
            ],
          },
        },
      },
      required: ["questions"],
    },
  });

  const parsed: unknown = JSON.parse(stripMarkdownFences(text));
  const validated = AiQuizResponseSchema.parse(parsed);

  const questions: AiQuizQuestionFull[] = validated.questions
    .slice(0, count)
    .map((q, idx) => ({
      id: `q-${Date.now()}-${idx}`,
      questionText: q.questionText,
      options: q.options,
      correctIndex: q.correctIndex,
      explanation: q.explanation,
      topic: q.topic || ctx.topic,
      difficulty: q.difficulty || ctx.difficulty,
    }));

  if (questions.length === 0) {
    throw new Error("Gemini returned zero valid quiz questions.");
  }

  return { questions, aiModel: usedModel };
}
