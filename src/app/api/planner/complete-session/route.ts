import { NextResponse } from "next/server";
import { z } from "zod";
import { getLocalDateISO } from "@/lib/storage";
import { getAuthenticatedServerContext } from "@/lib/supabase/server";

const CompleteSessionSchema = z.object({
  notes: z.string().max(1000).optional(),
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

  let body: unknown = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const parsed = CompleteSessionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid notes payload." }, { status: 400 });
  }

  const todayISO = getLocalDateISO();
  const { data: activeSession } = await supabase
    .from("daily_study_sessions")
    .select("*")
    .eq("student_id", user.id)
    .eq("study_date", todayISO)
    .eq("session_status", "active")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!activeSession) {
    return NextResponse.json(
      { error: "No active study session found for today." },
      { status: 404 }
    );
  }

  const { data: plan } = await supabase
    .from("study_plans")
    .select("id")
    .eq("session_id", activeSession.id)
    .eq("student_id", user.id)
    .maybeSingle();

  let completedMinutes = 0;
  let completedCount = 0;
  if (plan) {
    const { data: tasks } = await supabase
      .from("study_tasks")
      .select("estimated_duration_minutes, completed")
      .eq("plan_id", plan.id)
      .eq("student_id", user.id);

    const done = (tasks ?? []).filter((t) => t.completed);
    completedCount = done.length;
    completedMinutes = done.reduce(
      (sum, t) => sum + t.estimated_duration_minutes,
      0
    );
  }

  if (completedCount === 0) {
    return NextResponse.json(
      {
        error:
          "Mark at least one task as completed before finishing your study session.",
      },
      { status: 400 }
    );
  }

  const { data: updatedSession, error: updateErr } = await supabase
    .from("daily_study_sessions")
    .update({
      session_status: "completed",
      completed_duration_minutes: completedMinutes,
      notes: parsed.data.notes?.trim() || null,
      completed_at: new Date().toISOString(),
    })
    .eq("id", activeSession.id)
    .eq("student_id", user.id)
    .select("*")
    .single();

  if (updateErr || !updatedSession) {
    return NextResponse.json(
      { error: updateErr?.message ?? "Failed to save study session." },
      { status: 500 }
    );
  }

  return NextResponse.json({ session: updatedSession }, { status: 200 });
}
