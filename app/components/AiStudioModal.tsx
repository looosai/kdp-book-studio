"use client";

import { useEffect, useState } from "react";
import { Check, Copy, Globe, KeyRound, Sparkles, Wand2, X } from "lucide-react";
import {
  fetchAiCreditStatus,
  generateColoringPromptsWithAi,
  generateDescriptionWithAi,
  generateKeywordsWithAi,
  loadLocalAiKey,
  localizeListingWithAi,
  saveLocalAiKey,
  type AiCreditStatus,
} from "../lib/ai-studio";
import type { BookProjectV2 } from "../lib/studio-types";

interface AiStudioModalProps {
  project: BookProjectV2;
  onApplyUpdate: (updater: (prev: BookProjectV2) => BookProjectV2) => void;
  onToast: (text: string) => void;
  onJumpToListing?: () => void;
  onClose: () => void;
}

export function AiStudioModal({
  project,
  onApplyUpdate,
  onToast,
  onJumpToListing,
  onClose,
}: AiStudioModalProps) {
  const [apiKey, setApiKey] = useState(() => loadLocalAiKey());
  const [busy, setBusy] = useState("");
  const [prompts, setPrompts] = useState<string[]>([]);
  const [promptCount, setPromptCount] = useState(40);
  const [targetLang, setTargetLang] = useState<"Spanish" | "French" | "German" | "Italian">("Spanish");
  const [copied, setCopied] = useState(false);
  const [creditStatus, setCreditStatus] = useState<AiCreditStatus | null>(null);
  const [modalNotice, setModalNotice] = useState<string>("");

  useEffect(() => {
    let active = true;
    fetchAiCreditStatus().then((st) => {
      if (active) setCreditStatus(st);
    });
    return () => {
      active = false;
    };
  }, []);

  function refreshCredits() {
    void fetchAiCreditStatus().then(setCreditStatus);
  }

  function persistKey(val: string) {
    setApiKey(val);
    saveLocalAiKey(val);
  }

  return (
    <div dir="ltr" className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 text-left">
      <div className="w-full max-w-3xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-indigo-600" />
              AI Publishing Studio (BYO Gemini Key or Built-in Templates)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Uses free server AI credits when enabled, your own Gemini key, or smart offline templates.
            </p>
            {creditStatus && (
              <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]">
                <span
                  className={`px-2 py-0.5 rounded-full font-semibold ${
                    creditStatus.serverKeyReady
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : "bg-slate-100 text-slate-600 border border-slate-200"
                  }`}
                >
                  {creditStatus.serverKeyReady ? "Free Server AI Ready" : "Server AI Key Pending"}
                </span>
                {creditStatus.credits !== null && (
                  <span className="px-2 py-0.5 rounded-full font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                    {creditStatus.credits} free credit{creditStatus.credits === 1 ? "" : "s"} left
                  </span>
                )}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100"
            aria-label="Close AI studio"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5 text-xs">
          {modalNotice && (
            <div className="rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-medium text-indigo-900 flex flex-wrap items-center justify-between gap-2">
              <span>{modalNotice}</span>
              {onJumpToListing && (
                <button
                  type="button"
                  onClick={() => {
                    onJumpToListing();
                    onClose();
                  }}
                  className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-[11px] font-semibold hover:bg-indigo-700"
                >
                  View in Listing &amp; Royalty →
                </button>
              )}
            </div>
          )}
          <label className="block space-y-1.5">
            <span className="font-semibold text-slate-700 flex items-center gap-1.5">
              <KeyRound className="h-3.5 w-3.5 text-indigo-600" />
              Optional Gemini API Key (browser-only)
            </span>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => persistKey(e.target.value)}
              placeholder="Paste AIza... key for live AI generation (leave blank for built-in templates)"
              className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              disabled={Boolean(busy)}
              onClick={async () => {
                setBusy("kw");
                try {
                  const res = await generateKeywordsWithAi(project, apiKey);
                  onApplyUpdate((p) => ({
                    ...p,
                    listing: { ...p.listing, keywords: res.keywords },
                  }));
                  const msg = res.usedFallback
                    ? "Filled 7 KDP keywords (smart template — server AI unavailable)."
                    : "Generated 7 live Gemini AI keywords!";
                  setModalNotice(msg);
                  onToast(msg);
                } finally {
                  setBusy("");
                  refreshCredits();
                }
              }}
              className="p-4 rounded-2xl border border-slate-200 bg-slate-50 hover:bg-indigo-50 hover:border-indigo-300 text-left space-y-1 transition"
            >
              <div className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
                <Wand2 className="h-4 w-4 text-indigo-600" />
                {busy === "kw" ? "Generating..." : "Generate 7 SEO Keywords"}
              </div>
              <p className="text-slate-500">
                Non-overlapping backend slots under 50 chars tailored to your theme &amp; age.
              </p>
            </button>

            <button
              type="button"
              disabled={Boolean(busy)}
              onClick={async () => {
                setBusy("desc");
                try {
                  const res = await generateDescriptionWithAi(project, apiKey);
                  onApplyUpdate((p) => ({
                    ...p,
                    listing: { ...p.listing, descriptionHtml: res.html },
                  }));
                  const msg = res.usedFallback
                    ? "Updated HTML description (smart template — server AI unavailable)."
                    : "Generated persuasive live Gemini HTML description!";
                  setModalNotice(msg);
                  onToast(msg);
                } finally {
                  setBusy("");
                  refreshCredits();
                }
              }}
              className="p-4 rounded-2xl border border-slate-200 bg-slate-50 hover:bg-indigo-50 hover:border-indigo-300 text-left space-y-1 transition"
            >
              <div className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-indigo-600" />
                {busy === "desc" ? "Writing..." : "Generate HTML Description"}
              </div>
              <p className="text-slate-500">
                Creates KDP-compliant formatted copy ready for Amazon&apos;s product page.
              </p>
            </button>
          </div>

          {/* Localize listing */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 font-semibold text-slate-800">
              <Globe className="h-4 w-4 text-indigo-600" />
              Localize Listing &amp; Back Blurb:
            </div>
            <div className="flex items-center gap-2">
              <select
                value={targetLang}
                onChange={(e) =>
                  setTargetLang(
                    e.target.value as "Spanish" | "French" | "German" | "Italian"
                  )
                }
                className="border border-slate-300 rounded-xl px-3 py-1.5 bg-white"
              >
                <option value="Spanish">Spanish</option>
                <option value="French">French</option>
                <option value="German">German</option>
                <option value="Italian">Italian</option>
              </select>
              <button
                type="button"
                disabled={Boolean(busy)}
                onClick={async () => {
                  setBusy("loc");
                  try {
                    const res = await localizeListingWithAi(project, targetLang, apiKey);
                    onApplyUpdate((p) => ({
                      ...p,
                      language: targetLang,
                      title: res.title,
                      subtitle: res.subtitle,
                      coverText: { ...p.coverText, backBlurb: res.backBlurb },
                    }));
                    onToast(
                      res.usedFallback
                        ? `Localized draft to ${targetLang} (template).`
                        : `Translated listing to ${targetLang} with Gemini!`
                    );
                  } finally {
                    setBusy("");
                    refreshCredits();
                  }
                }}
                className="px-3.5 py-1.5 rounded-xl bg-slate-900 text-white font-semibold hover:bg-slate-800"
              >
                {busy === "loc" ? "Translating..." : "Apply"}
              </button>
            </div>
          </div>

          {/* 40 Coloring Page Prompts */}
          <div className="rounded-2xl border border-slate-200 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-sm text-slate-900">
                Coloring-Page Prompt List Generator
              </span>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={5}
                  max={50}
                  value={promptCount}
                  onChange={(e) => setPromptCount(Number(e.target.value) || 40)}
                  className="w-16 border border-slate-300 rounded-lg px-2 py-1 text-center"
                />
                <button
                  type="button"
                  disabled={Boolean(busy)}
                  onClick={async () => {
                    setBusy("prompts");
                    try {
                      const res = await generateColoringPromptsWithAi(
                        project,
                        promptCount,
                        apiKey
                      );
                      setPrompts(res.prompts);
                    } finally {
                      setBusy("");
                      refreshCredits();
                    }
                  }}
                  className="px-3.5 py-1.5 rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-700"
                >
                  {busy === "prompts" ? "Generating..." : "Generate Prompts"}
                </button>
                {prompts.length > 0 && (
                  <button
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard.writeText(prompts.join("\n"));
                      setCopied(true);
                      setTimeout(() => setCopied(false), 1500);
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border bg-white hover:bg-slate-50 font-medium"
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                    Copy All
                  </button>
                )}
              </div>
            </div>
            {prompts.length > 0 && (
              <textarea
                readOnly
                rows={7}
                value={prompts.map((p, i) => `${i + 1}. ${p}`).join("\n")}
                className="w-full border border-slate-200 bg-slate-50 rounded-xl p-3 font-mono text-[11px]"
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
