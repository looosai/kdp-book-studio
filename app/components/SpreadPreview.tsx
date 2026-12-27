"use client";

import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Eye, X } from "lucide-react";
import { computeWrapDimensions, type BookProjectV2 } from "../lib/studio-types";

interface SpreadPage {
  label: string;
  kind: "art" | "blank" | "matter";
  dataUrl?: string;
  matterTitle?: string;
  matterBody?: string;
}

interface SpreadPreviewProps {
  project: BookProjectV2;
  imagesOnly: boolean;
  onClose: () => void;
}

export function SpreadPreview({
  project,
  imagesOnly,
  onClose,
}: SpreadPreviewProps) {
  const [showGuides, setShowGuides] = useState(true);
  const [spreadIdx, setSpreadIdx] = useState(0);

  const wrap = useMemo(() => computeWrapDimensions(project), [project]);

  const pages = useMemo<SpreadPage[]>(() => {
    const out: SpreadPage[] = [];
    if (!imagesOnly && project.matter.includeBelongsTo) {
      out.push({
        label: "Belongs To",
        kind: "matter",
        matterTitle: "This Book Belongs To",
        matterBody: "______________________________",
      });
      if (project.includeBlankBacks) {
        out.push({ label: "Blank", kind: "blank" });
      }
    }
    if (!imagesOnly && project.matter.includeCopyright) {
      out.push({
        label: "Copyright",
        kind: "matter",
        matterTitle: project.title,
        matterBody: `© ${project.matter.copyrightYear} ${project.matter.imprintName || project.author}. All rights reserved.`,
      });
    }
    if (!imagesOnly && project.matter.includeColorTest) {
      out.push({
        label: "Color Test",
        kind: "matter",
        matterTitle: "Color Test Page",
        matterBody: "Try markers, crayons, and pencils here!",
      });
      if (project.includeBlankBacks) {
        out.push({ label: "Blank", kind: "blank" });
      }
    }

    const approved = project.pages.filter((p) => p.approved);
    approved.forEach((p, idx) => {
      out.push({
        label: `Art #${idx + 1}`,
        kind: "art",
        dataUrl: p.dataUrl,
      });
      if (project.includeBlankBacks) {
        out.push({ label: "Blank", kind: "blank" });
      }
    });

    if (!imagesOnly && project.matter.includeThankYou) {
      out.push({
        label: "Thank You",
        kind: "matter",
        matterTitle: "Thank You!",
        matterBody: project.matter.thankYouNote,
      });
    }

    if (project.autoPadEvenPages && out.length % 2 !== 0) {
      out.push({ label: "Auto-Pad", kind: "blank" });
    }
    return out;
  }, [project, imagesOnly]);

  // First page is right-hand (recto), then pairs [left, right]
  const spreads = useMemo(() => {
    const result: [SpreadPage | null, SpreadPage | null, number, number][] = [];
    if (pages.length === 0) return result;
    result.push([null, pages[0], 0, 1]);
    for (let i = 1; i < pages.length; i += 2) {
      result.push([pages[i] || null, pages[i + 1] || null, i + 1, i + 2]);
    }
    return result;
  }, [pages]);

  const maxSpread = Math.max(0, spreads.length - 1);
  const safeIdx = Math.min(spreadIdx, maxSpread);
  const current = spreads[safeIdx];

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") setSpreadIdx((i) => Math.min(maxSpread, i + 1));
      if (e.key === "ArrowLeft") setSpreadIdx((i) => Math.max(0, i - 1));
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [maxSpread, onClose]);

  const aspectRatio = `${project.trimWidthIn} / ${project.trimHeightIn}`;
  const gutterPct = (wrap.gutterIn / project.trimWidthIn) * 100;
  const safePct = project.fullBleedArt ? 0 : (0.5 / project.trimWidthIn) * 100;

  const renderPage = (page: SpreadPage | null, side: "left" | "right", num: number) => {
    if (!page) {
      return (
        <div
          style={{ aspectRatio }}
          className="flex-1 rounded-xl border border-dashed border-slate-700/60 bg-slate-900/40 flex items-center justify-center text-xs text-slate-400"
        >
          Inside Cover
        </div>
      );
    }

    return (
      <div
        style={{ aspectRatio }}
        className={`relative flex-1 bg-white overflow-hidden shadow-lg ${
          side === "left"
            ? "rounded-l-md border-r border-slate-300"
            : "rounded-r-md border-l border-slate-300"
        }`}
      >
        {page.kind === "art" && page.dataUrl && (
          <img
            src={page.dataUrl}
            alt={page.label}
            className={`w-full h-full ${
              project.fullBleedArt ? "object-cover" : "object-contain p-[6%]"
            }`}
          />
        )}
        {page.kind === "blank" && (
          <div
            className={`w-full h-full flex flex-col items-center justify-center px-6 text-center ${
              project.blankBackStyle === "dark"
                ? "bg-slate-200 text-slate-600"
                : "bg-white text-slate-300"
            }`}
          >
            {project.blankBackStyle === "dark" ? (
              <span className="text-[10px] font-medium tracking-wide">
                Backing page to help reduce marker bleed-through
              </span>
            ) : project.blankBackStyle === "note" ? (
              <>
                <span className="text-[11px] uppercase tracking-widest text-slate-300">
                  Blank Reverse
                </span>
                <span className="absolute bottom-7 inset-x-4 text-[9px] text-slate-400">
                  Blank reverse page to help prevent marker bleed-through
                </span>
              </>
            ) : (
              <span className="text-[11px] uppercase tracking-widest">
                Blank Reverse
              </span>
            )}
          </div>
        )}
        {page.kind === "matter" && (
          <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center">
            <h4 className="text-lg font-bold text-slate-900">
              {page.matterTitle}
            </h4>
            <p className="text-xs text-slate-600 mt-3 max-w-xs leading-relaxed">
              {page.matterBody}
            </p>
          </div>
        )}

        {/* Simulated center gutter shadow */}
        <div
          className={`pointer-events-none absolute inset-y-0 w-10 ${
            side === "left"
              ? "right-0 bg-gradient-to-l from-slate-900/15 to-transparent"
              : "left-0 bg-gradient-to-r from-slate-900/15 to-transparent"
          }`}
        />

        {/* Optional KDP gutter & safe-margin guides */}
        {showGuides && (
          <>
            <div
              style={{ width: `${gutterPct}%` }}
              className={`pointer-events-none absolute inset-y-0 bg-rose-500/15 border-rose-500/50 ${
                side === "left" ? "right-0 border-l border-dashed" : "left-0 border-r border-dashed"
              }`}
              title={`Inside Gutter: ${wrap.gutterIn.toFixed(3)}"`}
            />
            {safePct > 0 && (
              <div
                style={{
                  inset: `${safePct}%`,
                }}
                className="pointer-events-none absolute border border-dashed border-emerald-500/60"
              />
            )}
          </>
        )}

        <div className="absolute bottom-2 inset-x-0 text-center text-[10px] font-medium text-slate-400">
          p.{num} • {page.label}
        </div>
      </div>
    );
  };

  return (
    <div dir="ltr" className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex flex-col items-center justify-between p-4 sm:p-6 text-left">
      <div className="w-full max-w-5xl flex flex-wrap items-center justify-between gap-3 text-white">
        <div>
          <h3 className="text-base font-bold flex items-center gap-2">
            <Eye className="h-4 w-4 text-indigo-400" />
            Spread &amp; Flipbook Preview
          </h3>
          <p className="text-xs text-slate-400">
            {pages.length} total pages • KDP gutter {wrap.gutterIn.toFixed(3)}&quot; • Use ← / → keys to flip
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label className="inline-flex items-center gap-1.5 text-xs bg-white/10 px-3 py-1.5 rounded-lg cursor-pointer">
            <input
              type="checkbox"
              checked={showGuides}
              onChange={(e) => setShowGuides(e.target.checked)}
            />
            Gutter &amp; safe guides
          </label>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg bg-white/10 hover:bg-white/20"
            aria-label="Close spread preview"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="w-full max-w-4xl flex-1 flex items-center justify-center my-4 min-h-0">
        {current ? (
          <div className="w-full max-h-[70vh] flex items-center justify-center shadow-2xl">
            {renderPage(current[0], "left", current[2])}
            {renderPage(current[1], "right", current[3])}
          </div>
        ) : (
          <p className="text-sm text-slate-300">
            Approve at least one illustration to preview book spreads.
          </p>
        )}
      </div>

      <div className="flex items-center gap-4 text-white">
        <button
          type="button"
          disabled={safeIdx <= 0}
          onClick={() => setSpreadIdx((i) => Math.max(0, i - 1))}
          className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold disabled:opacity-30"
        >
          <ChevronLeft className="h-4 w-4" />
          Prev
        </button>
        <span className="text-xs font-medium text-slate-300">
          Spread {spreads.length ? safeIdx + 1 : 0} / {spreads.length}
        </span>
        <button
          type="button"
          disabled={safeIdx >= maxSpread}
          onClick={() => setSpreadIdx((i) => Math.min(maxSpread, i + 1))}
          className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold disabled:opacity-30"
        >
          Next
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
