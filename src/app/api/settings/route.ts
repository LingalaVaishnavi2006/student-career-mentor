import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedServerContext } from "@/lib/supabase/server";

const SettingsSchema = z.object({
  defaultDailyMinutes: z.number().int().min(15).max(480),
  studyReminders: z.boolean(),
  milestoneDigest: z.boolean(),
  streakAlerts: z.boolean(),
  focusTimerSound: z.boolean(),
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

  const parsed = SettingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid settings values." },
      { status: 400 }
    );
  }

  const s = parsed.data;
  const { error } = await supabase.from("student_settings").upsert(
    {
      student_id: user.id,
      default_daily_minutes: s.defaultDailyMinutes,
      study_reminders: s.studyReminders,
      milestone_digest: s.milestoneDigest,
      streak_alerts: s.streakAlerts,
      focus_timer_sound: s.focusTimerSound,
    },
    { onConflict: "student_id" }
  );

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ settings: s }, { status: 200 });
}

export async function DELETE() {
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

  // Reset student's learning progress while keeping their auth account intact
  await Promise.all([
    supabase.from("daily_study_sessions").delete().eq("student_id", user.id),
    supabase.from("roadmap_progress").delete().eq("student_id", user.id),
    supabase.from("quiz_attempts").delete().eq("student_id", user.id),
    supabase.from("saved_resources").delete().eq("student_id", user.id),
    supabase.from("ai_recommendations").delete().eq("student_id", user.id),
  ]);

  return NextResponse.json({ reset: true }, { status: 200 });
}
