import { NextResponse } from "next/server";
import { SOFTWARE_INTERNSHIP_ROADMAP } from "@/data/roadmapData";
import { isGeminiConfigured } from "@/lib/env";
import {
  GeminiApiError,
  generateGeminiCareerRecommendations,
} from "@/lib/gemini";
import {
  acquireActionLock,
  checkRateLimit,
  releaseActionLock,
} from "@/lib/rateLimit";
import { getAuthenticatedServerContext } from "@/lib/supabase/server";
import type { SkillLevel } from "@/types/mentor";

export async function POST() {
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
          "GEMINI_API_KEY is not configured on the server. Add it to .env.local to generate AI career recommendations.",
      },
      { status: 503 }
    );
  }

  const rate = checkRateLimit(user.id, "recommendations_generate", 6, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: `Rate limit reached. Please wait ${rate.retryAfterSeconds}s before refreshing AI recommendations.`,
      },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSeconds) },
      }
    );
  }

  if (!acquireActionLock(user.id, "recommendations_generate")) {
    return NextResponse.json(
      { error: "Career recommendations are already being generated." },
      { status: 409 }
    );
  }

  try {
    const [profileRes, roadmapRes, quizRes, sessionsRes] = await Promise.all([
      supabase
        .from("student_profiles")
        .select("*")
        .eq("id", user.id)
        .maybeSingle(),
      supabase
        .from("roadmap_progress")
        .select("topic_id, topic_title, completed")
        .eq("student_id", user.id),
      supabase
        .from("quiz_attempts")
        .select("quiz_topic, score_percentage")
        .eq("student_id", user.id)
        .not("score_percentage", "is", null)
        .order("created_at", { ascending: false })
        .limit(8),
      supabase
        .from("daily_study_sessions")
        .select("completed_duration_minutes")
        .eq("student_id", user.id),
    ]);

    const profileRow = profileRes.data;
    const completedIds = new Set(
      (roadmapRes.data ?? [])
        .filter((r) => r.completed)
        .map((r) => r.topic_id)
    );

    const completedTopics: string[] = [];
    const incompleteTopics: string[] = [];
    for (const stage of SOFTWARE_INTERNSHIP_ROADMAP) {
      for (const topic of stage.topics) {
        if (completedIds.has(topic.id)) {
          completedTopics.push(topic.title);
        } else {
          incompleteTopics.push(`${stage.title}: ${topic.title}`);
        }
      }
    }

    const totalMinutes = (sessionsRes.data ?? []).reduce(
      (sum, s) => sum + (s.completed_duration_minutes ?? 0),
      0
    );

    const recs = await generateGeminiCareerRecommendations({
      careerGoal:
        profileRow?.career_goal || "Software Development Internship",
      academicYear: profileRow?.academic_year || "2nd Year",
      skillLevel: (profileRow?.skill_level || "Beginner") as SkillLevel,
      preferredLanguage: profileRow?.preferred_language || "Python",
      skillsToImprove: Array.isArray(profileRow?.skills_to_improve)
        ? profileRow.skills_to_improve
        : ["Data Structures & Algorithms"],
      targetTimeline: profileRow?.target_timeline || "Within 3–4 Months",
      completedRoadmapTopics: completedTopics,
      incompleteRoadmapTopics: incompleteTopics,
      recentQuizPerformance: (quizRes.data ?? []).map((q) => ({
        topic: q.quiz_topic,
        scorePercentage: q.score_percentage,
      })),
      recentSessionMinutes: totalMinutes,
    });

    const { data: inserted, error: insertErr } = await supabase
      .from("ai_recommendations")
      .insert({
        student_id: user.id,
        next_to_learn: recs.nextToLearn,
        skills_to_improve: recs.skillsToImprove,
        topics_to_revise: recs.topicsToRevise,
        suitable_projects: recs.suitableProjects,
        career_goal_skills: recs.careerGoalSkills,
        assistant_insights: recs.assistantInsights,
        ai_model: recs.aiModel,
        generated_at: recs.generatedAt,
      })
      .select("id, generated_at")
      .single();

    if (insertErr) {
      throw new Error(insertErr.message);
    }

    return NextResponse.json(
      {
        recommendations: {
          ...recs,
          id: inserted?.id,
          generatedAt: inserted?.generated_at ?? recs.generatedAt,
        },
      },
      { status: 200 }
    );
  } catch (err) {
    const status = err instanceof GeminiApiError ? err.status : 500;
    const message =
      err instanceof Error
        ? err.message
        : "Failed to generate AI career recommendations.";
    return NextResponse.json({ error: message }, { status });
  } finally {
    releaseActionLock(user.id, "recommendations_generate");
  }
}
