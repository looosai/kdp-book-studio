import type { BookProjectV2 } from "./studio-types";
import { createClient, isSupabaseConfigured } from "./supabase/client";

const AI_KEY_STORAGE = "kdp_book_studio_gemini_key_v1";

export interface AiCreditStatus {
  serverKeyReady: boolean;
  credits: number | null;
  plan: string;
}

async function getAccessToken(): Promise<string | null> {
  if (!isSupabaseConfigured()) return null;
  try {
    const supabase = createClient();
    const { data } = await supabase.auth.getSession();
    return data.session?.access_token ?? null;
  } catch {
    return null;
  }
}

export async function fetchAiCreditStatus(): Promise<AiCreditStatus> {
  try {
    const token = await getAccessToken();
    const res = await fetch("/api/ai/credits", {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    });
    if (!res.ok) return { serverKeyReady: false, credits: null, plan: "free" };
    const data = (await res.json()) as Partial<AiCreditStatus>;
    return {
      serverKeyReady: Boolean(data.serverKeyReady),
      credits: typeof data.credits === "number" ? data.credits : null,
      plan: data.plan || "free",
    };
  } catch {
    return { serverKeyReady: false, credits: null, plan: "free" };
  }
}

export function loadLocalAiKey(): string {
  if (typeof window === "undefined") return "";
  return window.localStorage.getItem(AI_KEY_STORAGE) || "";
}

export function saveLocalAiKey(key: string): void {
  if (typeof window === "undefined") return;
  if (key.trim()) window.localStorage.setItem(AI_KEY_STORAGE, key.trim());
  else window.localStorage.removeItem(AI_KEY_STORAGE);
}

async function callGeminiText(apiKey: string, prompt: string): Promise<string> {
  // 1. Prefer browser BYO key when explicitly provided
  if (apiKey.trim()) {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(
        apiKey.trim()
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
      throw new Error(`Gemini API returned ${res.status}`);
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
    if (!text) throw new Error("Empty response from Gemini API.");
    return text;
  }

  // 2. Otherwise try optional server-side Next.js proxy route (/api/ai/generate)
  const token = await getAccessToken();
  const res = await fetch("/api/ai/generate", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ prompt }),
  });
  if (!res.ok) {
    throw new Error(`Server AI proxy unavailable (${res.status})`);
  }
  const data = (await res.json()) as { ok?: boolean; text?: string };
  if (!data.ok || !data.text?.trim()) {
    throw new Error("Server AI proxy returned empty response.");
  }
  return data.text.trim();
}

export async function generateKeywordsWithAi(
  project: BookProjectV2,
  apiKey: string
): Promise<{ keywords: string[]; usedFallback: boolean }> {
  try {
    const bannedWords = Array.from(
      new Set(
        `${project.title} ${project.subtitle}`
          .toLowerCase()
          .replace(/[^a-z0-9\s]/g, " ")
          .split(/\s+/)
          .filter((w) => w.length > 2)
      )
    );
    const prompt = `Generate EXACTLY 7 Amazon KDP backend keyword boxes for the book below.
STRICT RULES:
- Each line MUST be 38–49 characters long (maximize search space without exceeding 50 chars).
- NO commas, NO quotes, NO punctuation.
- DO NOT repeat ANY word across the 7 lines.
- DO NOT use ANY of these words (already in title/subtitle): ${bannedWords.join(", ")}
- Output ONLY 7 plain lines, nothing else.
Book theme: ${project.theme}
Age range: ${project.ageRange}
Trim size: ${project.trimWidthIn}x${project.trimHeightIn}
Language: ${project.language}`;
    const text = await callGeminiText(apiKey, prompt);
    const lines = text
      .split(/\r?\n/)
      .map((l) => l.replace(/^\s*[-*\d.)]+\s*/, "").replace(/[,."']/g, "").trim().slice(0, 50))
      .filter(Boolean)
      .slice(0, 7);
    if (lines.length === 7) return { keywords: lines, usedFallback: false };
  } catch {
    // Fallback below
  }
  const age = project.ageRange.toLowerCase().replace(/[^a-z0-9\s-]/g, "");
  const theme = project.theme.toLowerCase() || "cute";
  return {
    usedFallback: true,
    keywords: [
      `${theme} activity gift ${age}`.slice(0, 50),
      `screen free quiet time workbook`.slice(0, 50),
      `bold easy thick lines toddler`.slice(0, 50),
      `preschool kindergarten travel pad`.slice(0, 50),
      `birthday stocking stuffer kids`.slice(0, 50),
      `marker friendly single sided art`.slice(0, 50),
      `fine motor skills creative play`.slice(0, 50),
    ],
  };
}

export async function generateDescriptionWithAi(
  project: BookProjectV2,
  apiKey: string
): Promise<{ html: string; usedFallback: boolean }> {
  try {
    const prompt = `Write a persuasive Amazon KDP HTML book description using ONLY <p>, <strong>, <em>, <ul>, <li>, <br> tags. Keep it punchy and parent/gift-buyer focused.
Title: ${project.title}
Subtitle: ${project.subtitle}
Theme: ${project.theme}
Age: ${project.ageRange}
Pages: ${project.pages.filter((p) => p.approved).length} illustrations
Trim: ${project.trimWidthIn}" x ${project.trimHeightIn}"
Single-sided blank backs: ${project.includeBlankBacks ? "Yes" : "No"}`;
    const text = await callGeminiText(apiKey, prompt);
    const clean = text.replace(/```html|```/gi, "").trim();
    if (clean) return { html: clean, usedFallback: false };
  } catch {
    // Fallback below
  }
  const count = Math.max(project.pages.filter((p) => p.approved).length, 24);
  return {
    usedFallback: true,
    html: `<p><strong>Unlock hours of screen-free creativity!</strong> <em>${project.title}</em> is packed with ${count} delightful ${project.theme.toLowerCase()} illustrations tailored for ${project.ageRange}.</p>\n<ul>\n  <li><strong>Large ${project.trimWidthIn}" × ${project.trimHeightIn}" pages</strong> — comfortable for little hands and big imaginations</li>\n  <li>${project.includeBlankBacks ? "<strong>Single-sided printing</strong> with blank reverse pages to reduce marker bleed-through" : "<strong>Crisp black-and-white line art</strong> ready for crayons and colored pencils"}</li>\n  <li><strong>Thoughtful gift idea</strong> for birthdays, holidays, road trips, and rainy days</li>\n</ul>\n<p><strong>Scroll up and click Buy Now to start creating today!</strong></p>`,
  };
}

export async function generateColoringPromptsWithAi(
  project: BookProjectV2,
  count: number,
  apiKey: string
): Promise<{ prompts: string[]; usedFallback: boolean }> {
  const safeCount = Math.max(5, Math.min(50, count));
  try {
    const prompt = `Write ${safeCount} unique coloring book page image prompts for theme "${project.theme}" (${project.ageRange}). Every prompt should specify thick bold black outlines, pure white background, no shading, no grayscale, centered composition. Output ONLY a numbered list.`;
    const text = await callGeminiText(apiKey, prompt);
    const lines = text
      .split(/\r?\n/)
      .map((l) => l.replace(/^\s*\d+[.)]\s*/, "").trim())
      .filter((l) => l.length > 10)
      .slice(0, safeCount);
    if (lines.length >= 5) return { prompts: lines, usedFallback: false };
  } catch {
    // Fallback below
  }
  const subjects = [
    "happy bunny holding a flower", "smiling panda eating bamboo", "friendly lion cub roaring",
    "cute baby elephant spraying water", "playful fox jumping in leaves", "sleepy koala on a branch",
    "cheerful penguin sliding on ice", "tiny turtle wearing a bow", "bouncy frog on a lily pad",
    "curious owl on a crescent moon", "cuddly bear hugging a heart", "puppy playing with a ball",
    "kitten chasing a butterfly", "happy giraffe eating leaves", "smiling dolphin jumping waves",
    "fluffy sheep on a hill", "baby deer with butterflies", "friendly whale blowing bubbles",
    "chubby hedgehog with apples", "squirrel holding an acorn", "duckling splashing in a puddle",
    "ladybug sitting on a daisy", "bee buzzing near a sunflower", "caterpillar on a big leaf",
    "snail crawling near mushrooms", "starfish and seashells on sand", "crab waving claws happily",
    "octopus wearing a hat", "seahorse swimming through kelp", "sloth hanging upside down",
    "alpaca wearing a scarf", "llama smiling with cactus", "baby hippo in a bubble bath",
    "flamingo standing on one leg", "peacock showing simple feathers", "parrot perched on a branch",
    "hamster eating a strawberry", "mouse holding cheese", "raccoon waving hello", "seal balancing a ball",
  ];
  const prompts = Array.from({ length: safeCount }, (_, i) => {
    const subj = subjects[i % subjects.length];
    return `Children's coloring book page of a ${subj}, thick bold clean black outlines, pure white background, zero shading, no gray tones, simple shapes for ${project.ageRange}, centered, print-ready vector style`;
  });
  return { prompts, usedFallback: true };
}

export async function localizeListingWithAi(
  project: BookProjectV2,
  targetLang: "Spanish" | "French" | "German" | "Italian",
  apiKey: string
): Promise<{
  title: string;
  subtitle: string;
  backBlurb: string;
  usedFallback: boolean;
}> {
  try {
    const prompt = `Translate this Amazon KDP book listing into natural, native ${targetLang}. Reply ONLY as valid JSON with keys: title, subtitle, backBlurb.
Input:
Title: ${project.title}
Subtitle: ${project.subtitle}
Back blurb: ${project.coverText.backBlurb}`;
    const raw = await callGeminiText(apiKey, prompt);
    const jsonStr = raw.replace(/```json|```/gi, "").trim();
    const parsed = JSON.parse(jsonStr) as {
      title?: string;
      subtitle?: string;
      backBlurb?: string;
    };
    if (parsed.title) {
      return {
        title: parsed.title,
        subtitle: parsed.subtitle || project.subtitle,
        backBlurb: parsed.backBlurb || project.coverText.backBlurb,
        usedFallback: false,
      };
    }
  } catch {
    // Fallback below
  }
  const templates: Record<
    typeof targetLang,
    { title: string; subtitle: string; backBlurb: string }
  > = {
    Spanish: {
      title: `${project.title} (Edición en Español)`,
      subtitle: "Dibujos Grandes y Fáciles para Pequeños Artistas",
      backBlurb:
        "¡Horas de diversión creativa sin pantallas! Ilustraciones claras con líneas gruesas ideales para lápices, ceras y rotuladores.",
    },
    French: {
      title: `${project.title} (Édition Française)`,
      subtitle: "Dessins Grands et Faciles pour Petits Artistes",
      backBlurb:
        "Des heures de créativité sans écran ! Des illustrations simples aux traits épais idéales pour les crayons et feutres.",
    },
    German: {
      title: `${project.title} (Deutsche Ausgabe)`,
      subtitle: "Große, Einfache Ausmalbilder für Kleine Künstler",
      backBlurb:
        "Stundenlanger Malspaß ohne Bildschirm! Klare, dicke Linien – perfekt für Buntstifte, Wachsmalstifte und Filzstifte.",
    },
    Italian: {
      title: `${project.title} (Edizione Italiana)`,
      subtitle: "Disegni Grandi e Facili per Piccoli Artisti",
      backBlurb:
        "Ore di divertimento creativo senza schermi! Illustrazioni pulite con linee spesse perfette per matite e pennarelli.",
    },
  };
  return { ...templates[targetLang], usedFallback: true };
}
