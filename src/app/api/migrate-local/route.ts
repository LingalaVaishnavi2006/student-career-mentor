import { NextResponse } from "next/server";
import { z } from "zod";
import { findRoadmapTopicMeta } from "@/lib/supabase/db";
import { getAuthenticatedServerContext } from "@/lib/supabase/server";

const MigrationSchema = z.object({
  profile: z
    .object({
      fullName: z.string().max(120).optional(),
      collegeName: z.string().max(160).optional(),
      academicYear: z
        .enum(["1st Year", "2nd Year", "3rd Year", "4th Year"])
        .optional(),
      careerGoal: z.string().max(140).optional(),
      skillLevel: z.enum(["Beginner", "Intermediate", "Advanced"]).optional(),
      preferredLanguage: z
        .enum(["Java", "Python", "C", "C++", "JavaScript"])
        .optional(),
      skillsToImprove: z.array(z.string().max(80)).optional(),
      targetTimeline: z.string().max(120).optional(),
      onboardingCompleted: z.boolean().optional(),
    })
    .nullable()
    .optional(),
  roadmapProgress: z.record(z.string(), z.boolean()).optional(),
  bookmarkedResources: z.array(z.string().max(80)).optional(),
  dailyPlan: z
    .object({
      dateISO: z.string().max(20),
      availableMinutes: z.number().int().min(5).max(600),
      planSummary: z.string().max(500).optional(),
      tasks: z.array(
        z.object({
          title: z.string().max(160),
          topic: z.string().max(100),
          description: z.string().max(500),
          category: z.string().max(60),
          durationMinutes: z.number().int().min(1).max(300),
          difficulty: z.enum(["Easy", "Medium", "Hard"]),
          completed: z.boolean(),
          completedAt: z.string().optional(),
        })
      ),
    })
    .nullable()
    .optional(),
  studyHistory: z
    .array(
      z.object({
        dateISO: z.string().max(20),
        completedAt: z.string().max(60).optional(),
        title: z.string().max(160),
        durationMinutes: z.number().int().min(0).max(600),
        availableMinutes: z.number().int().min(5).max(600),
        notes: z.string().max(1000).optional(),
      })
    )
    .optional(),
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

  const parsed = MigrationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid local migration payload." },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const migratedSections: string[] = [];

  // 1. Migrate profile ONLY if Supabase profile is not yet onboarded
  if (data.profile && data.profile.onboardingCompleted) {
    const { data: existingProfile } = await supabase
      .from("student_profiles")
      .select("onboarding_completed")
      .eq("id", user.id)
      .maybeSingle();

    if (!existingProfile?.onboarding_completed) {
      await supabase.from("student_profiles").upsert(
        {
          id: user.id,
          email: user.email ?? "",
          full_name: data.profile.fullName || "",
          college_name: data.profile.collegeName || "",
          academic_year: data.profile.academicYear || "2nd Year",
          career_goal:
            data.profile.careerGoal || "Software Development Internship",
          skill_level: data.profile.skillLevel || "Beginner",
          preferred_language: data.profile.preferredLanguage || "Python",
          skills_to_improve:
            data.profile.skillsToImprove &&
            data.profile.skillsToImprove.length > 0
              ? data.profile.skillsToImprove
              : ["Data Structures & Algorithms"],
          target_timeline:
            data.profile.targetTimeline || "Within 3–4 Months",
          onboarding_completed: true,
        },
        { onConflict: "id" }
      );
      migratedSections.push("profile");
    }
  }

  // 2. Migrate roadmap progress idempotently
  if (data.roadmapProgress) {
    const completedTopicIds = Object.entries(data.roadmapProgress)
      .filter(([, done]) => Boolean(done))
      .map(([topicId]) => topicId);

    if (completedTopicIds.length > 0) {
      const rows = completedTopicIds
        .map((topicId) => {
          const meta = findRoadmapTopicMeta(topicId);
          if (!meta) return null;
          return {
            student_id: user.id,
            stage_number: meta.stageNumber,
            stage_title: meta.stageTitle,
            topic_id: topicId,
            topic_title: meta.topicTitle,
            completed: true,
            completed_at: new Date().toISOString(),
          };
        })
        .filter((r): r is NonNullable<typeof r> => r !== null);

      if (rows.length > 0) {
        await supabase
          .from("roadmap_progress")
          .upsert(rows, { onConflict: "student_id,topic_id" });
        migratedSections.push("roadmap");
      }
    }
  }

  // 3. Migrate saved resources idempotently
  if (data.bookmarkedResources && data.bookmarkedResources.length > 0) {
    const rows = data.bookmarkedResources.map((resourceId) => ({
      student_id: user.id,
      resource_id: resourceId,
    }));
    await supabase
      .from("saved_resources")
      .upsert(rows, { onConflict: "student_id,resource_id" });
    migratedSections.push("bookmarks");
  }

  // 4. Migrate active daily plan ONLY if no active session exists for that date
  if (data.dailyPlan && data.dailyPlan.tasks.length > 0) {
    const { data: existingSession } = await supabase
      .from("daily_study_sessions")
      .select("id")
      .eq("student_id", user.id)
      .eq("study_date", data.dailyPlan.dateISO)
      .limit(1)
      .maybeSingle();

    if (!existingSession) {
      const totalPlanned = data.dailyPlan.tasks.reduce(
        (s, t) => s + t.durationMinutes,
        0
      );
      const completedMins = data.dailyPlan.tasks
        .filter((t) => t.completed)
        .reduce((s, t) => s + t.durationMinutes, 0);

      const { data: sess } = await supabase
        .from("daily_study_sessions")
        .insert({
          student_id: user.id,
          study_date: data.dailyPlan.dateISO,
          available_duration_minutes: data.dailyPlan.availableMinutes,
          total_planned_minutes: totalPlanned,
          completed_duration_minutes: completedMins,
          session_status: "active",
        })
        .select("id")
        .single();

      if (sess) {
        const { data: plan } = await supabase
          .from("study_plans")
          .insert({
            student_id: user.id,
            session_id: sess.id,
            title: "Migrated Study Plan",
            description: data.dailyPlan.planSummary || "",
            generation_date: data.dailyPlan.dateISO,
            ai_generation_status: "migrated",
          })
          .select("id")
          .single();

        if (plan) {
          await supabase.from("study_tasks").insert(
            data.dailyPlan.tasks.map((t, idx) => ({
              plan_id: plan.id,
              student_id: user.id,
              title: t.title,
              topic: t.topic,
              description: t.description,
              category: t.category,
              estimated_duration_minutes: t.durationMinutes,
              difficulty: t.difficulty,
              completed: t.completed,
              completed_at: t.completedAt || null,
              position: idx,
            }))
          );
          migratedSections.push("dailyPlan");
        }
      }
    }
  }

  // 5. Migrate completed study history ONLY if student has 0 completed sessions in Supabase
  if (data.studyHistory && data.studyHistory.length > 0) {
    const { data: existingHistory } = await supabase
      .from("daily_study_sessions")
      .select("id")
      .eq("student_id", user.id)
      .eq("session_status", "completed")
      .limit(1);

    if (!existingHistory || existingHistory.length === 0) {
      for (const h of data.studyHistory.slice(0, 20)) {
        const { data: sess } = await supabase
          .from("daily_study_sessions")
          .insert({
            student_id: user.id,
            study_date: h.dateISO,
            available_duration_minutes: h.availableMinutes,
            total_planned_minutes: h.durationMinutes,
            completed_duration_minutes: h.durationMinutes,
            session_status: "completed",
            notes: h.notes || null,
            completed_at: h.completedAt || new Date().toISOString(),
          })
          .select("id")
          .single();

        if (sess) {
          await supabase.from("study_plans").insert({
            student_id: user.id,
            session_id: sess.id,
            title: h.title,
            description: "Migrated from Phase 2 browser storage",
            generation_date: h.dateISO,
            ai_generation_status: "migrated",
          });
        }
      }
      migratedSections.push("studyHistory");
    }
  }

  return NextResponse.json(
    { migrated: migratedSections.length > 0, migratedSections },
    { status: 200 }
  );
}
