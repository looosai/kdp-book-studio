import { NextResponse } from "next/server";
import {
  getAuthenticatedRequestUser,
  getSupabaseAdmin,
} from "@/app/lib/supabase/server-admin";

export async function GET(request: Request) {
  const serverKeyReady = Boolean(process.env.GEMINI_API_KEY?.trim());
  const user = await getAuthenticatedRequestUser(request);

  if (!user) {
    return NextResponse.json({
      ok: true,
      signedIn: false,
      serverKeyReady,
      credits: null,
      plan: "free",
    });
  }

  const admin = getSupabaseAdmin();
  if (!admin) {
    return NextResponse.json({
      ok: true,
      signedIn: true,
      serverKeyReady,
      credits: null,
      plan: "free",
    });
  }

  const { data } = await admin
    .from("user_profiles")
    .select("plan, ai_credits")
    .eq("id", user.id)
    .maybeSingle();

  // Auto-provision row if the table exists but this user hasn't been backfilled yet
  if (!data) {
    const { data: created, error: insErr } = await admin
      .from("user_profiles")
      .upsert(
        { id: user.id, plan: "free", ai_credits: 10 },
        { onConflict: "id", ignoreDuplicates: true }
      )
      .select("plan, ai_credits")
      .maybeSingle();

    if (!insErr && created) {
      return NextResponse.json({
        ok: true,
        signedIn: true,
        serverKeyReady,
        plan: created.plan ?? "free",
        credits: typeof created.ai_credits === "number" ? created.ai_credits : null,
      });
    }
  }

  return NextResponse.json({
    ok: true,
    signedIn: true,
    serverKeyReady,
    plan: data?.plan ?? "free",
    credits: typeof data?.ai_credits === "number" ? data.ai_credits : null,
  });
}
