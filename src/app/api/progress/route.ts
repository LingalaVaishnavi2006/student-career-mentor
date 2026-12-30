import { NextResponse } from "next/server";
import { getAuthenticatedServerContext } from "@/lib/supabase/server";
import { fetchCompleteStudentWorkspace } from "@/lib/supabase/db";

export async function GET() {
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

  try {
    const workspace = await fetchCompleteStudentWorkspace(
      supabase,
      user.id,
      user.email
    );
    return NextResponse.json(workspace, { status: 200 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to load student progress.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
