import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedServerContext } from "@/lib/supabase/server";

const BookmarkSchema = z.object({
  resourceId: z.string().trim().min(1).max(80),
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

  const parsed = BookmarkSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid resourceId." }, { status: 400 });
  }

  const { resourceId } = parsed.data;
  const { data: existing } = await supabase
    .from("saved_resources")
    .select("id")
    .eq("student_id", user.id)
    .eq("resource_id", resourceId)
    .maybeSingle();

  if (existing) {
    const { error } = await supabase
      .from("saved_resources")
      .delete()
      .eq("id", existing.id)
      .eq("student_id", user.id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ resourceId, bookmarked: false }, { status: 200 });
  }

  const { error } = await supabase.from("saved_resources").insert({
    student_id: user.id,
    resource_id: resourceId,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ resourceId, bookmarked: true }, { status: 200 });
}
