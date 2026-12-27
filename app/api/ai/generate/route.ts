import { NextResponse } from "next/server";
import {
  getAuthenticatedRequestUser,
  getSupabaseAdmin,
} from "@/app/lib/supabase/server-admin";

const rateMap = new Map<string, { count: number; resetAt: number }>();
const WINDOW_MS = 60_000;
const MAX_REQ_PER_WINDOW = 10;

export async function POST(request: Request) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(
      { ok: false, error: "Server GEMINI_API_KEY is not configured." },
      { status: 503 }
    );
  }

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const now = Date.now();
  const entry = rateMap.get(ip);
  if (!entry || now > entry.resetAt) {
    rateMap.set(ip, { count: 1, resetAt: now + WINDOW_MS });
  } else {
    if (entry.count >= MAX_REQ_PER_WINDOW) {
      return NextResponse.json(
        { ok: false, error: "Rate limit exceeded. Try again in a minute." },
        { status: 429 }
      );
    }
    entry.count += 1;
  }

  let body: { prompt?: string };
  try {
    body = (await request.json()) as { prompt?: string };
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body." }, { status: 400 });
  }

  const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
  if (!prompt || prompt.length > 4000) {
    return NextResponse.json(
      { ok: false, error: "Prompt must be 1–4000 characters." },
      { status: 400 }
    );
  }

  const user = await getAuthenticatedRequestUser(request);
  const admin = getSupabaseAdmin();
  let consumedUserId: string | null = null;
  let remainingCredits: number | null = null;

  // Enforce atomic credit deduction when service_role + user_profiles are active
  if (admin) {
    if (!user) {
      return NextResponse.json(
        { ok: false, error: "Please sign in to use free AI credits." },
        { status: 401 }
      );
    }
    const { data, error: rpcErr } = await admin.rpc("consume_ai_credit", {
      p_user_id: user.id,
    });
    if (!rpcErr && Array.isArray(data) && data.length > 0) {
      const row = data[0] as { allowed?: boolean; remaining?: number };
      remainingCredits = typeof row.remaining === "number" ? row.remaining : 0;
      if (!row.allowed) {
        return NextResponse.json(
          {
            ok: false,
            error: "No free AI credits left. Paste your own Gemini key or upgrade.",
            remainingCredits,
            outOfCredits: true,
          },
          { status: 402 }
        );
      }
      consumedUserId = user.id;
    }
  }

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(
        apiKey
      )}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
        }),
      }
    );
    if (!res.ok) {
      const errBody = await res.text().catch(() => "");
      if (admin && consumedUserId) {
        await admin.rpc("refund_ai_credit", { p_user_id: consumedUserId });
      }
      return NextResponse.json(
        {
          ok: false,
          error: `Upstream Gemini API error (${res.status}). ${errBody.slice(0, 180)}`.trim(),
        },
        { status: 502 }
      );
    }
    const data = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[];
    };
    const parts = data.candidates?.[0]?.content?.parts ?? [];
    const text = parts
      .filter((p) => !p.thought && typeof p.text === "string")
      .map((p) => p.text)
      .join("")
      .trim();
    if (!text) {
      if (admin && consumedUserId) {
        await admin.rpc("refund_ai_credit", { p_user_id: consumedUserId });
      }
      return NextResponse.json({ ok: false, error: "Empty AI response." }, { status: 502 });
    }
    return NextResponse.json({ ok: true, text, remainingCredits });
  } catch {
    if (admin && consumedUserId) {
      await admin.rpc("refund_ai_credit", { p_user_id: consumedUserId });
    }
    return NextResponse.json(
      { ok: false, error: "Failed to reach Gemini API." },
      { status: 502 }
    );
  }
}
