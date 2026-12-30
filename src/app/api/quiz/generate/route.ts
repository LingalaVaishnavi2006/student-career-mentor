import { NextResponse } from "next/server";
import { z } from "zod";
import { isGeminiConfigured } from "@/lib/env";
import { GeminiApiError, generateGeminiQuiz } from "@/lib/gemini";
import {
  acquireActionLock,
  checkRateLimit,
  releaseActionLock,
} from "@/lib/rateLimit";
import { getAuthenticatedServerContext } from "@/lib/supabase/server";
import type { ClientQuizQuestion } from "@/types/mentor";

const GenerateQuizSchema = z.object({
  topic: z.string().trim().min(2, "Quiz topic is required.").max(100),
  programmingLanguage: z.string().trim().max(40).optional(),
  difficulty: z.enum(["Beginner", "Intermediate", "Advanced"]),
  questionCount: z.number().int().min(3).max(10),
});

export async function POST(request: Request) {
  const { supabase, user, configured } = await getAuthenticatedServerContext();

  if (!configured || !supabase) {
    return NextResponse.json(
      { error: "Supabase is not configured." },
      { status: 503 }
    );
  }

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isGeminiConfigured()) {
    return NextResponse.json(
      {
        error:
          "GEMINI_API_KEY is not configured on the server. Add it to .env.local to generate AI quizzes.",
      },
      { status: 503 }
    );
  }

  const rate = checkRateLimit(user.id, "quiz_generate", 8, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: `Too many quiz requests. Please wait ${rate.retryAfterSeconds}s and try again.`,
      },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSeconds) },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = GenerateQuizSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid quiz parameters." },
      { status: 400 }
    );
  }

  if (!acquireActionLock(user.id, "quiz_generate")) {
    return NextResponse.json(
      { error: "A quiz is already being generated." },
      { status: 409 }
    );
  }

  try {
    const { topic, programmingLanguage, difficulty, questionCount } =
      parsed.data;

    const { questions } = await generateGeminiQuiz({
      topic,
      programmingLanguage,
      difficulty,
      questionCount,
    });

    const { data: attemptRow, error: insertErr } = await supabase
      .from("quiz_attempts")
      .insert({
        student_id: user.id,
        quiz_topic: topic,
        programming_language: programmingLanguage || null,
        difficulty,
        total_questions: questions.length,
        questions_payload: questions,
      })
      .select("id")
      .single();

    if (insertErr || !attemptRow) {
      throw new Error(insertErr?.message ?? "Failed to store quiz attempt.");
    }

    // NEVER send correctIndex or explanation before submission!
    const clientQuestions: ClientQuizQuestion[] = questions.map((q) => ({
      id: q.id,
      questionText: q.questionText,
      options: q.options,
      topic: q.topic,
      difficulty: q.difficulty,
    }));

    return NextResponse.json(
      {
        attemptId: attemptRow.id,
        topic,
        difficulty,
        programmingLanguage: programmingLanguage || null,
        questions: clientQuestions,
      },
      { status: 200 }
    );
  } catch (err) {
    const status = err instanceof GeminiApiError ? err.status : 500;
    const message =
      err instanceof Error ? err.message : "Failed to generate AI quiz.";
    return NextResponse.json({ error: message }, { status });
  } finally {
    releaseActionLock(user.id, "quiz_generate");
  }
}
