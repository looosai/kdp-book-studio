import { NextResponse } from "next/server";

const rateMap = new Map<string, { count: number; resetAt: number }>();
const WINDOW_MS = 60_000;
const MAX_REQ_PER_WINDOW = 15;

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

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(
        apiKey
      )}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.7 },
        }),
      }
    );
    if (!res.ok) {
      return NextResponse.json(
        { ok: false, error: `Upstream Gemini API error (${res.status}).` },
        { status: 502 }
      );
    }
    const data = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "";
    if (!text) {
      return NextResponse.json({ ok: false, error: "Empty AI response." }, { status: 502 });
    }
    return NextResponse.json({ ok: true, text });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Failed to reach Gemini API." },
      { status: 502 }
    );
  }
}
