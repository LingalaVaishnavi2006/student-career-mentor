import { NextResponse } from "next/server";
import { z } from "zod";
import { SOFTWARE_INTERNSHIP_ROADMAP } from "@/data/roadmapData";
import { isGeminiConfigured } from "@/lib/env";
import { generateGeminiStudyPlan } from "@/lib/gemini";
import { generateRuleBasedStudyPlan } from "@/lib/plannerEngine";
import {
  acquireActionLock,
  checkRateLimit,
  releaseActionLock,
} from "@/lib/rateLimit";
import { getLocalDateISO } from "@/lib/storage";
import { getAuthenticatedServerContext } from "@/lib/supabase/server";
import type { StudentProfile, StudyTask } from "@/types/mentor";

const GeneratePlanSchema = z.object({
  availableMinutes: z.number().int().min(10).max(480),
  preserveCompleted: z.boolean().optional().default(true),
});

export async function POST(request: Request) {
  const { supabase, user, configured } = await getAuthenticatedServerContext();

  if (!configured || !supabase) {
    return NextResponse.json(
      { error: "Supabase is not configured on this server." },
      { status: 503 }
    );
  }

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rate = checkRateLimit(user.id, "planner_generate", 8, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: `Too many plan generations. Please wait ${rate.retryAfterSeconds}s and try again.`,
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

  const parsed = GeneratePlanSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ??
          "Available time must be between 10 and 480 minutes.",
      },
      { status: 400 }
    );
  }

  if (!acquireActionLock(user.id, "planner_generate")) {
    return NextResponse.json(
      { error: "A study plan is already being generated for you." },
      { status: 409 }
    );
  }

  try {
    const { availableMinutes, preserveCompleted } = parsed.data;
    const todayISO = getLocalDateISO();

    // Fetch profile, active session, roadmap progress, recent plans, and quiz struggles
    const [profileRes, activeSessionRes, roadmapRes, recentPlansRes, quizRes] =
      await Promise.all([
        supabase
          .from("student_profiles")
          .select("*")
          .eq("id", user.id)
          .maybeSingle(),
        supabase
          .from("daily_study_sessions")
          .select("*")
          .eq("student_id", user.id)
          .eq("study_date", todayISO)
          .eq("session_status", "active")
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle(),
        supabase
          .from("roadmap_progress")
          .select("topic_id, topic_title, completed")
          .eq("student_id", user.id)
          .eq("completed", true),
        supabase
          .from("study_plans")
          .select("id, title")
          .eq("student_id", user.id)
          .order("created_at", { ascending: false })
          .limit(5),
        supabase
          .from("quiz_attempts")
          .select("quiz_topic, score_percentage")
          .eq("student_id", user.id)
          .not("score_percentage", "is", null)
          .lt("score_percentage", 70)
          .order("created_at", { ascending: false })
          .limit(5),
      ]);

    const profileRow = profileRes.data;
    const profile: StudentProfile = profileRow
      ? {
          id: profileRow.id,
          fullName: profileRow.full_name || "Student",
          collegeName: profileRow.college_name || "",
          academicYear: profileRow.academic_year || "2nd Year",
          careerGoal:
            profileRow.career_goal || "Software Development Internship",
          skillLevel: profileRow.skill_level || "Intermediate",
          preferredLanguage: profileRow.preferred_language || "Python",
          skillsToImprove: Array.isArray(profileRow.skills_to_improve)
            ? profileRow.skills_to_improve
            : ["Data Structures & Algorithms"],
          targetTimeline: profileRow.target_timeline || "Within 3–4 Months",
          onboardingCompleted: Boolean(profileRow.onboarding_completed),
          updatedAt: profileRow.updated_at || "",
        }
      : {
          fullName: "Student",
          collegeName: "",
          academicYear: "2nd Year",
          careerGoal: "Software Development Internship",
          skillLevel: "Intermediate",
          preferredLanguage: "Python",
          skillsToImprove: ["Data Structures & Algorithms"],
          targetTimeline: "Within 3–4 Months",
          onboardingCompleted: false,
          updatedAt: "",
        };

    // Inspect existing tasks in today's active session
    let existingCompletedTasks: StudyTask[] = [];
    let existingUnfinishedTasks: StudyTask[] = [];
    let activePlanId: string | null = null;
    const activeSessionId: string | null = activeSessionRes.data?.id ?? null;

    if (activeSessionId) {
      const { data: currentPlan } = await supabase
        .from("study_plans")
        .select("id")
        .eq("student_id", user.id)
        .eq("session_id", activeSessionId)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (currentPlan) {
        activePlanId = currentPlan.id;
        const { data: currentTasks } = await supabase
          .from("study_tasks")
          .select("*")
          .eq("student_id", user.id)
          .eq("plan_id", currentPlan.id)
          .order("position", { ascending: true });

        const mapped: StudyTask[] = (currentTasks ?? []).map((row) => ({
          id: row.id,
          planId: row.plan_id,
          title: row.title,
          topic: row.topic,
          description: row.description,
          category: row.category,
          durationMinutes: row.estimated_duration_minutes,
          difficulty: row.difficulty,
          learningActivity: row.learning_activity,
          practiceActivity: row.practice_activity,
          resourceSuggestion: row.resource_suggestion,
          completed: Boolean(row.completed),
          completedAt: row.completed_at || undefined,
          position: row.position,
        }));

        existingCompletedTasks = preserveCompleted
          ? mapped.filter((t) => t.completed)
          : [];
        existingUnfinishedTasks = mapped.filter((t) => !t.completed);
      }
    }

    const completedMinutes = existingCompletedTasks.reduce(
      (sum, t) => sum + t.durationMinutes,
      0
    );
    const remainingBudget = Math.max(0, availableMinutes - completedMinutes);

    const completedTopics = (roadmapRes.data ?? []).map((r) => r.topic_title);
    const strugglingTopics = Array.from(
      new Set((quizRes.data ?? []).map((q) => q.quiz_topic))
    );
    const previousPlanTitles = (recentPlansRes.data ?? []).map((p) => p.title);

    // Also include roadmap topics not yet started as context if needed
    const allTopicTitles = SOFTWARE_INTERNSHIP_ROADMAP.flatMap((s) =>
      s.topics.map((t) => t.title)
    );
    const masteredSet = new Set(completedTopics);
    const notMasteredCount = allTopicTitles.filter((t) => !masteredSet.has(t));
    void notMasteredCount;

    let generatedTitle = `${availableMinutes}-Min Study Plan`;
    let generatedDescription = "";
    let aiGenerationStatus: "generated" | "fallback" = "generated";
    let aiModel: string | null = null;
    let warning: string | undefined;

    let newTasksToInsert: Array<{
      title: string;
      topic: string;
      description: string;
      category: string;
      estimatedDurationMinutes: number;
      difficulty: string;
      learningActivity: string;
      practiceActivity: string;
      resourceSuggestion: string;
    }> = [];

    if (remainingBudget === 0 && existingCompletedTasks.length > 0) {
      aiGenerationStatus = "generated";
      generatedTitle = `Today's Completed Study Plan (${availableMinutes}m)`;
      generatedDescription =
        "All available study time is covered by your completed tasks.";
      if (completedMinutes > availableMinutes) {
        warning = `Your ${existingCompletedTasks.length} completed task(s) already total ${completedMinutes} min, which exceeds ${availableMinutes} min. No additional tasks were added.`;
      }
    } else if (isGeminiConfigured()) {
      try {
        const aiResult = await generateGeminiStudyPlan({
          careerGoal: profile.careerGoal,
          academicYear: profile.academicYear,
          skillLevel: profile.skillLevel,
          preferredLanguage: profile.preferredLanguage,
          skillsToImprove: profile.skillsToImprove,
          completedTopics,
          unfinishedTasks: existingUnfinishedTasks.map(
            (t) => `${t.title} (${t.topic})`
          ),
          strugglingTopics,
          previousPlanTitles,
          availableMinutes,
          budgetMinutes: remainingBudget,
        });

        generatedTitle = aiResult.planTitle;
        generatedDescription = aiResult.planDescription;
        aiModel = aiResult.aiModel;
        aiGenerationStatus = "generated";
        newTasksToInsert = aiResult.tasks;
      } catch (aiErr) {
        const fallback = generateRuleBasedStudyPlan({
          profile,
          availableMinutes,
          previousCompletedTasks: existingCompletedTasks,
          unfinishedTasks: existingUnfinishedTasks,
          preservedCompletedTasks: existingCompletedTasks,
        });
        aiGenerationStatus = "fallback";
        generatedTitle = `Fallback Study Plan (${availableMinutes} min)`;
        generatedDescription = fallback.plan.planSummary;
        newTasksToInsert = fallback.plan.tasks
          .filter((t) => !t.completed)
          .map((t) => ({
            title: t.title,
            topic: t.topic,
            description: t.description,
            category: t.category,
            estimatedDurationMinutes: t.durationMinutes,
            difficulty: t.difficulty,
            learningActivity: `Review core ${t.topic} concepts`,
            practiceActivity: t.description,
            resourceSuggestion: `${profile.preferredLanguage} official docs & practice drills`,
          }));
        const reason =
          aiErr instanceof Error ? aiErr.message : "Gemini API error";
        warning = `Gemini AI could not generate right now (${reason}). Saved a safe structured fallback plan within your ${availableMinutes}-min budget.`;
      }
    } else {
      const fallback = generateRuleBasedStudyPlan({
        profile,
        availableMinutes,
        previousCompletedTasks: existingCompletedTasks,
        unfinishedTasks: existingUnfinishedTasks,
        preservedCompletedTasks: existingCompletedTasks,
      });
      aiGenerationStatus = "fallback";
      generatedTitle = `Fallback Study Plan (${availableMinutes} min)`;
      generatedDescription = fallback.plan.planSummary;
      newTasksToInsert = fallback.plan.tasks
        .filter((t) => !t.completed)
        .map((t) => ({
          title: t.title,
          topic: t.topic,
          description: t.description,
          category: t.category,
          estimatedDurationMinutes: t.durationMinutes,
          difficulty: t.difficulty,
          learningActivity: `Study ${t.topic} fundamentals`,
          practiceActivity: t.description,
          resourceSuggestion: `${profile.preferredLanguage} documentation & exercises`,
        }));
      warning =
        "GEMINI_API_KEY is not configured yet on the server. Saved a safe fallback plan; add GEMINI_API_KEY in .env.local to enable Gemini AI recommendations.";
    }

    // Recalculate total planned minutes strictly <= availableMinutes (when possible)
    const newTasksTotal = newTasksToInsert.reduce(
      (sum, t) => sum + t.estimatedDurationMinutes,
      0
    );
    const totalPlannedMinutes = completedMinutes + newTasksTotal;

    // Persist session + plan + tasks in Supabase
    let sessionId = activeSessionId;
    if (!sessionId) {
      const { data: newSession, error: sessErr } = await supabase
        .from("daily_study_sessions")
        .insert({
          student_id: user.id,
          study_date: todayISO,
          available_duration_minutes: availableMinutes,
          total_planned_minutes: totalPlannedMinutes,
          completed_duration_minutes: completedMinutes,
          session_status: "active",
        })
        .select("id")
        .single();

      if (sessErr || !newSession) {
        throw new Error(sessErr?.message ?? "Failed to create study session.");
      }
      sessionId = newSession.id;
    } else {
      await supabase
        .from("daily_study_sessions")
        .update({
          available_duration_minutes: availableMinutes,
          total_planned_minutes: totalPlannedMinutes,
          completed_duration_minutes: completedMinutes,
        })
        .eq("id", sessionId)
        .eq("student_id", user.id);
    }

    let planId = activePlanId;
    if (!planId) {
      const { data: newPlan, error: planErr } = await supabase
        .from("study_plans")
        .insert({
          student_id: user.id,
          session_id: sessionId,
          title: generatedTitle,
          description: generatedDescription,
          generation_date: todayISO,
          ai_generation_status: aiGenerationStatus,
          ai_model: aiModel,
        })
        .select("id")
        .single();

      if (planErr || !newPlan) {
        throw new Error(planErr?.message ?? "Failed to save study plan.");
      }
      planId = newPlan.id;
    } else {
      await supabase
        .from("study_plans")
        .update({
          title: generatedTitle,
          description: generatedDescription,
          ai_generation_status: aiGenerationStatus,
          ai_model: aiModel,
        })
        .eq("id", planId)
        .eq("student_id", user.id);

      // Delete only unfinished tasks (or all if preserveCompleted is false)
      const deleteQuery = supabase
        .from("study_tasks")
        .delete()
        .eq("plan_id", planId)
        .eq("student_id", user.id);

      if (preserveCompleted) {
        await deleteQuery.eq("completed", false);
      } else {
        await deleteQuery;
      }
    }

    if (newTasksToInsert.length > 0) {
      const startPos = existingCompletedTasks.length;
      const rows = newTasksToInsert.map((t, idx) => ({
        plan_id: planId,
        student_id: user.id,
        title: t.title,
        topic: t.topic,
        description: t.description,
        category: t.category,
        estimated_duration_minutes: t.estimatedDurationMinutes,
        difficulty: t.difficulty,
        learning_activity: t.learningActivity,
        practice_activity: t.practiceActivity,
        resource_suggestion: t.resourceSuggestion,
        completed: false,
        position: startPos + idx,
      }));

      const { error: insertErr } = await supabase
        .from("study_tasks")
        .insert(rows);

      if (insertErr) {
        throw new Error(insertErr.message);
      }
    }

    return NextResponse.json(
      {
        status: aiGenerationStatus,
        warning,
      },
      { status: 200 }
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to generate study plan.";
    return NextResponse.json({ error: message }, { status: 500 });
  } finally {
    releaseActionLock(user.id, "planner_generate");
  }
}
