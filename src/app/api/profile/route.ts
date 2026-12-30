import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedServerContext } from "@/lib/supabase/server";

const ProfileUpdateSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required.").max(120),
  collegeName: z.string().trim().min(2, "College name is required.").max(160),
  academicYear: z.enum(["1st Year", "2nd Year", "3rd Year", "4th Year"]),
  careerGoal: z.string().trim().min(2, "Career goal is required.").max(140),
  skillLevel: z.enum(["Beginner", "Intermediate", "Advanced"]),
  preferredLanguage: z.enum(["Java", "Python", "C", "C++", "JavaScript"]),
  skillsToImprove: z
    .array(z.string().trim().min(1).max(80))
    .min(1, "Select at least one skill to improve."),
  targetTimeline: z.string().trim().min(2, "Target timeline is required.").max(120),
  onboardingCompleted: z.boolean().optional().default(true),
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

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = ProfileUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message ?? "Invalid profile input.",
      },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const { data: savedRow, error } = await supabase
    .from("student_profiles")
    .upsert(
      {
        id: user.id,
        email: user.email ?? "",
        full_name: data.fullName,
        college_name: data.collegeName,
        academic_year: data.academicYear,
        career_goal: data.careerGoal,
        skill_level: data.skillLevel,
        preferred_language: data.preferredLanguage,
        skills_to_improve: data.skillsToImprove,
        target_timeline: data.targetTimeline,
        onboarding_completed: data.onboardingCompleted,
      },
      { onConflict: "id" }
    )
    .select("*")
    .single();

  if (error || !savedRow) {
    return NextResponse.json(
      { error: error?.message ?? "Failed to save profile." },
      { status: 500 }
    );
  }

  return NextResponse.json(
    {
      profile: {
        id: savedRow.id,
        email: savedRow.email,
        fullName: savedRow.full_name,
        collegeName: savedRow.college_name,
        academicYear: savedRow.academic_year,
        careerGoal: savedRow.career_goal,
        skillLevel: savedRow.skill_level,
        preferredLanguage: savedRow.preferred_language,
        skillsToImprove: savedRow.skills_to_improve,
        targetTimeline: savedRow.target_timeline,
        onboardingCompleted: savedRow.onboarding_completed,
        updatedAt: savedRow.updated_at,
      },
    },
    { status: 200 }
  );
}
