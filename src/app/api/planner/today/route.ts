import { NextResponse } from "next/server";
import { getLocalDateISO } from "@/lib/storage";
import { getAuthenticatedServerContext } from "@/lib/supabase/server";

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

  const todayISO = getLocalDateISO();
  const { error } = await supabase
    .from("daily_study_sessions")
    .delete()
    .eq("student_id", user.id)
    .eq("study_date", todayISO)
    .eq("session_status", "active");

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ cleared: true }, { status: 200 });
}
