import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedServerContext } from "@/lib/supabase/server";
import type { AiQuizQuestionFull, QuizReviewItem } from "@/types/mentor";

const SubmitQuizSchema = z.object({
  attemptId: z.string().uuid("Invalid quiz attempt ID."),
  answers: z.array(z.number().int().min(0).max(3)).min(1).max(15),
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

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = SubmitQuizSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid quiz submission." },
      { status: 400 }
    );
  }

  const { attemptId, answers } = parsed.data;

  const { data: attemptRow, error: fetchErr } = await supabase
    .from("quiz_attempts")
    .select("*")
    .eq("id", attemptId)
    .eq("student_id", user.id)
    .maybeSingle();

  if (fetchErr) {
    return NextResponse.json({ error: fetchErr.message }, { status: 500 });
  }
  if (!attemptRow) {
    return NextResponse.json(
      { error: "Quiz attempt not found." },
      { status: 404 }
    );
  }
  if (attemptRow.score_percentage !== null) {
    return NextResponse.json(
      { error: "This quiz attempt has already been submitted and graded." },
      { status: 409 }
    );
  }

  const questions = (attemptRow.questions_payload ?? []) as AiQuizQuestionFull[];
  if (answers.length !== questions.length) {
    return NextResponse.json(
      {
        error: `Expected ${questions.length} answers, received ${answers.length}.`,
      },
      { status: 400 }
    );
  }

  // Grade strictly on the server in TypeScript
  let correctAnswers = 0;
  const review: QuizReviewItem[] = questions.map((q, idx) => {
    const selectedIndex = answers[idx];
    const isCorrect = selectedIndex === q.correctIndex;
    if (isCorrect) correctAnswers += 1;
    return {
      questionId: q.id,
      questionText: q.questionText,
      options: q.options,
      selectedIndex,
      correctIndex: q.correctIndex,
      isCorrect,
      explanation: q.explanation,
    };
  });

  const scorePercentage = Math.round(
    (correctAnswers / questions.length) * 100
  );
  const attemptedAt = new Date().toISOString();

  const { error: updateErr } = await supabase
    .from("quiz_attempts")
    .update({
      correct_answers: correctAnswers,
      score_percentage: scorePercentage,
      user_answers: answers,
      attempted_at: attemptedAt,
    })
    .eq("id", attemptId)
    .eq("student_id", user.id);

  if (updateErr) {
    return NextResponse.json({ error: updateErr.message }, { status: 500 });
  }

  return NextResponse.json(
    {
      attempt: {
        id: attemptRow.id,
        quizTopic: attemptRow.quiz_topic,
        programmingLanguage: attemptRow.programming_language,
        difficulty: attemptRow.difficulty,
        totalQuestions: questions.length,
        correctAnswers,
        scorePercentage,
        attemptedAt,
        createdAt: attemptRow.created_at,
      },
      review,
    },
    { status: 200 }
  );
}
