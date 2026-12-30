import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedServerContext } from "@/lib/supabase/server";

const ToggleTaskSchema = z.object({
  completed: z.boolean(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ taskId: string }> }
) {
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

  const { taskId } = await context.params;
  if (!taskId) {
    return NextResponse.json({ error: "Task ID is required." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = ToggleTaskSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "completed boolean is required." },
      { status: 400 }
    );
  }

  // Verify ownership and update task
  const { data: updatedTask, error: taskErr } = await supabase
    .from("study_tasks")
    .update({
      completed: parsed.data.completed,
      completed_at: parsed.data.completed ? new Date().toISOString() : null,
    })
    .eq("id", taskId)
    .eq("student_id", user.id)
    .select("id, plan_id, completed, completed_at")
    .maybeSingle();

  if (taskErr) {
    return NextResponse.json({ error: taskErr.message }, { status: 500 });
  }
  if (!updatedTask) {
    return NextResponse.json({ error: "Task not found." }, { status: 404 });
  }

  // Recalculate completed duration on the parent daily_study_sessions row
  const { data: plan } = await supabase
    .from("study_plans")
    .select("session_id")
    .eq("id", updatedTask.plan_id)
    .eq("student_id", user.id)
    .maybeSingle();

  if (plan?.session_id) {
    const { data: allTasks } = await supabase
      .from("study_tasks")
      .select("estimated_duration_minutes, completed")
      .eq("plan_id", updatedTask.plan_id)
      .eq("student_id", user.id);

    const completedMinutes = (allTasks ?? [])
      .filter((t) => t.completed)
      .reduce((sum, t) => sum + t.estimated_duration_minutes, 0);

    await supabase
      .from("daily_study_sessions")
      .update({ completed_duration_minutes: completedMinutes })
      .eq("id", plan.session_id)
      .eq("student_id", user.id);
  }

  return NextResponse.json({ task: updatedTask }, { status: 200 });
}
