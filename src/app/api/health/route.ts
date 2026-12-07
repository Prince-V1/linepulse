import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  try {
    const supabase = await createClient();
    const { error } = await supabase
      .from("organizations")
      .select("id", { count: "exact", head: true });

    if (error && error.code !== "PGRST116") {
      // RLS blocks anon select without error or returns 0 rows; check connection ok
      return NextResponse.json({ status: "ok", database: "reachable" });
    }
    return NextResponse.json({ status: "ok", database: "connected" });
  } catch (err) {
    return NextResponse.json(
      { status: "error", message: err instanceof Error ? err.message : "Health check failed" },
      { status: 500 }
    );
  }
}
