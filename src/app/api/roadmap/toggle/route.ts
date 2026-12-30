import { NextResponse } from "next/server";
import { z } from "zod";
import { findRoadmapTopicMeta } from "@/lib/supabase/db";
import { getAuthenticatedServerContext } from "@/lib/supabase/server";

const RoadmapToggleSchema = z.object({
  topicId: z.string().trim().min(2).max(80),
  completed: z.boolean().optional(),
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
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = RoadmapToggleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid topicId." }, { status: 400 });
  }

  const meta = findRoadmapTopicMeta(parsed.data.topicId);
  if (!meta) {
    return NextResponse.json(
      { error: "Unknown roadmap topic ID." },
      { status: 404 }
    );
  }

  const { data: existing } = await supabase
    .from("roadmap_progress")
    .select("completed")
    .eq("student_id", user.id)
    .eq("topic_id", parsed.data.topicId)
    .maybeSingle();

  const nextCompleted =
    parsed.data.completed !== undefined
      ? parsed.data.completed
      : !Boolean(existing?.completed);

  const { error } = await supabase.from("roadmap_progress").upsert(
    {
      student_id: user.id,
      stage_number: meta.stageNumber,
      stage_title: meta.stageTitle,
      topic_id: parsed.data.topicId,
      topic_title: meta.topicTitle,
      completed: nextCompleted,
      completed_at: nextCompleted ? new Date().toISOString() : null,
    },
    { onConflict: "student_id,topic_id" }
  );

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(
    { topicId: parsed.data.topicId, completed: nextCompleted },
    { status: 200 }
  );
}
