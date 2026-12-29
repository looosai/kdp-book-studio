"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Columns2,
  Eye,
  Square,
  X,
} from "lucide-react";
import { computeWrapDimensions, type BookProjectV2 } from "../lib/studio-types";

interface SpreadPage {
  label: string;
  kind: "art" | "blank" | "matter" | "front-cover" | "back-cover" | "inside-cover";
  dataUrl?: string;
  caption?: string;
  matterTitle?: string;
  matterBody?: string;
  pageNum?: number;
}

interface SpreadEntry {
  left: SpreadPage | null;
  right: SpreadPage | null;
  singleCenter?: SpreadPage;
  caption: string;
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
  const [includeCovers, setIncludeCovers] = useState(
    Boolean(project.frontCover || project.backCover)
  );
  const [viewMode, setViewMode] = useState<"spread" | "single">("spread");
  const [spreadIdx, setSpreadIdx] = useState(0);

  const wrap = useMemo(() => computeWrapDimensions(project), [project]);

  const interiorPages = useMemo<SpreadPage[]>(() => {
    const out: SpreadPage[] = [];
    let pNum = 0;
    const push = (page: Omit<SpreadPage, "pageNum">) => {
      pNum += 1;
      out.push({ ...page, pageNum: pNum });
    };

    if (!imagesOnly && project.matter.includeBelongsTo) {
      push({
        label: "Belongs To",
        kind: "matter",
        matterTitle: "This Book Belongs To",
        matterBody: "______________________________",
      });
      if (project.includeBlankBacks) {
        push({ label: "Blank", kind: "blank" });
      }
    }
    if (!imagesOnly && project.matter.includeCopyright) {
      push({
        label: "Copyright",
        kind: "matter",
        matterTitle: project.title,
        matterBody: `© ${project.matter.copyrightYear} ${project.matter.imprintName || project.author}. All rights reserved.`,
      });
    }
    if (!imagesOnly && project.matter.includeColorTest) {
      push({
        label: "Color Test",
        kind: "matter",
        matterTitle: "Color Test Page",
        matterBody: "Try markers, crayons, and pencils here!",
      });
      if (project.includeBlankBacks) {
        push({ label: "Blank", kind: "blank" });
      }
    }

    const approved = project.pages.filter((p) => p.approved);
    approved.forEach((p, idx) => {
      push({
        label: `Art #${idx + 1}`,
        kind: "art",
        dataUrl: p.dataUrl,
        caption: project.stampPageCaptions ? p.caption : undefined,
      });
      if (project.includeBlankBacks) {
        push({ label: "Blank", kind: "blank" });
      }
    });

    if (!imagesOnly && project.matter.includeThankYou) {
      push({
        label: "Thank You",
        kind: "matter",
        matterTitle: "Thank You!",
        matterBody: project.matter.thankYouNote,
      });
    }

    if (project.autoPadEvenPages && out.length % 2 !== 0) {
      push({ label: "Auto-Pad", kind: "blank" });
    }
    return out;
  }, [project, imagesOnly]);

  const entries = useMemo<SpreadEntry[]>(() => {
    const out: SpreadEntry[] = [];

    if (viewMode === "single") {
      if (includeCovers && project.frontCover) {
        out.push({
          left: null,
          right: null,
          singleCenter: {
            label: "Front Cover",
            kind: "front-cover",
            dataUrl: project.frontCover.dataUrl,
          },
          caption: "Front Cover",
        });
      }
      interiorPages.forEach((p) => {
        out.push({
          left: null,
          right: null,
          singleCenter: p,
          caption: `Page ${p.pageNum} of ${interiorPages.length} • ${p.label}`,
        });
      });
      if (includeCovers && project.backCover) {
        out.push({
          left: null,
          right: null,
          singleCenter: {
            label: "Back Cover",
            kind: "back-cover",
            dataUrl: project.backCover.dataUrl,
          },
          caption: "Back Cover",
        });
      }
      return out;
    }

    // Two-page real book spreads
    if (includeCovers && project.frontCover) {
      out.push({
        left: null,
        right: null,
        singleCenter: {
          label: "Front Cover",
          kind: "front-cover",
          dataUrl: project.frontCover.dataUrl,
        },
        caption: "Front Cover",
      });
    }

    if (interiorPages.length > 0) {
      out.push({
        left: { label: "Inside Front Cover", kind: "inside-cover" },
        right: interiorPages[0],
        caption: `Inside Cover | p.1`,
      });
      for (let i = 1; i < interiorPages.length; i += 2) {
        const l = interiorPages[i] || null;
        const r = interiorPages[i + 1] || {
          label: "Inside Back Cover",
          kind: "inside-cover" as const,
        };
        out.push({
          left: l,
          right: r,
          caption:
            l && r.pageNum
              ? `p.${l.pageNum} – p.${r.pageNum}`
              : l?.pageNum
                ? `p.${l.pageNum} | Inside Back Cover`
                : "Spread",
        });
      }
    }

    if (includeCovers && project.backCover) {
      out.push({
        left: null,
        right: null,
        singleCenter: {
          label: "Back Cover",
          kind: "back-cover",
          dataUrl: project.backCover.dataUrl,
        },
        caption: "Back Cover",
      });
    }
    return out;
  }, [interiorPages, includeCovers, project.frontCover, project.backCover, viewMode]);

  const maxIdx = Math.max(0, entries.length - 1);
  const safeIdx = Math.min(spreadIdx, maxIdx);
  const current = entries[safeIdx];

  function goTo(next: number) {
    setSpreadIdx(Math.max(0, Math.min(maxIdx, next)));
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight" || e.key === " ") {
        e.preventDefault();
        setSpreadIdx((i) => Math.min(maxIdx, i + 1));
      }
      if (e.key === "ArrowLeft") {
        setSpreadIdx((i) => Math.max(0, i - 1));
      }
      if (e.key === "Home") {
        setSpreadIdx(0);
      }
      if (e.key === "End") {
        setSpreadIdx(maxIdx);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [maxIdx, onClose]);

  const pageRatio = project.trimWidthIn / project.trimHeightIn;
  const spreadRatio = (project.trimWidthIn * 2) / project.trimHeightIn;
  const gutterPct = (wrap.gutterIn / project.trimWidthIn) * 100;
  const safePct = project.fullBleedArt ? 0 : (0.5 / project.trimWidthIn) * 100;

  const renderPageFace = (
    page: SpreadPage,
    side: "left" | "right" | "single"
  ) => {
    const isCover = page.kind === "front-cover" || page.kind === "back-cover";
    const isInside = page.kind === "inside-cover";
    const isBlank = page.kind === "blank";

    const paperBg = isInside
      ? "#f4f1ea"
      : isBlank && project.blankBackStyle === "dark"
        ? "#e2e5ea"
        : "#ffffff";

    return (
      <div className="flex flex-col items-center h-full min-h-0 flex-1">
        <div
          style={{
            backgroundColor: paperBg,
            aspectRatio: `${project.trimWidthIn} / ${project.trimHeightIn}`,
          }}
          onClick={() => {
            if (side === "left") goTo(safeIdx - 1);
            else if (side === "right") goTo(safeIdx + 1);
            else if (page.kind === "front-cover") goTo(safeIdx + 1);
            else if (page.kind === "back-cover") goTo(safeIdx - 1);
          }}
          title={
            side === "left"
              ? "Click to flip back"
              : side === "right"
                ? "Click to flip forward"
                : page.kind === "front-cover"
                  ? "Click to open book"
                  : undefined
          }
          className={`relative h-full w-auto max-w-full overflow-hidden select-none transition-transform duration-200 ${
            isCover
              ? "rounded-r-lg shadow-2xl border border-slate-300/60 cursor-pointer hover:scale-[1.008]"
              : side === "left"
                ? "rounded-l-md shadow-xl border-y border-l border-slate-300/70 cursor-pointer"
                : side === "right"
                  ? "rounded-r-md shadow-xl border-y border-r border-slate-300/70 cursor-pointer"
                  : "rounded-md shadow-2xl border border-slate-300/70"
          }`}
        >
          {isCover && page.dataUrl && (
            <>
              <img
                src={page.dataUrl}
                alt={page.label}
                className="w-full h-full object-cover"
              />
              {/* Subtle hardcover/paperback hinge sheen */}
              <div
                className={`pointer-events-none absolute inset-y-0 w-6 ${
                  page.kind === "front-cover"
                    ? "left-0 bg-gradient-to-r from-black/25 via-white/15 to-transparent"
                    : "right-0 bg-gradient-to-l from-black/25 via-white/15 to-transparent"
                }`}
              />
              {page.kind === "back-cover" && project.showBarcodeGuide && (
                <div
                  style={{
                    width: `${(2.0 / project.trimWidthIn) * 100}%`,
                    height: `${(1.2 / project.trimHeightIn) * 100}%`,
                    right: `${(0.25 / project.trimWidthIn) * 100}%`,
                    bottom: `${(0.25 / project.trimHeightIn) * 100}%`,
                  }}
                  className="pointer-events-none absolute border border-dashed border-rose-500 bg-white/80 flex items-center justify-center text-[8px] font-bold text-rose-700 text-center px-1"
                >
                  ISBN BARCODE
                </div>
              )}
            </>
          )}

          {isInside && (
            <div className="w-full h-full flex items-center justify-center px-4 text-center">
              <span className="text-[11px] font-medium uppercase tracking-widest text-slate-400">
                {page.label}
              </span>
            </div>
          )}

          {page.kind === "art" && page.dataUrl && (
            <div
              style={{ padding: project.fullBleedArt ? 0 : `${safePct}%` }}
              className="w-full h-full flex flex-col items-center justify-center box-border"
            >
              <img
                src={page.dataUrl}
                alt={page.label}
                className={`w-full min-h-0 flex-1 ${
                  project.fullBleedArt ? "object-cover" : "object-contain"
                }`}
              />
              {page.caption?.trim() && (
                <div className="shrink-0 pt-1 text-[11px] sm:text-xs font-extrabold uppercase tracking-wider text-slate-900">
                  {page.caption}
                </div>
              )}
            </div>
          )}

          {isBlank && (
            <div
              className={`w-full h-full flex flex-col items-center justify-center px-6 text-center ${
                project.blankBackStyle === "dark"
                  ? "text-slate-600"
                  : "text-slate-300"
              }`}
            >
              {project.blankBackStyle === "dark" ? (
                <span className="text-[10px] font-medium tracking-wide">
                  Backing page to help reduce marker bleed-through
                </span>
              ) : project.blankBackStyle === "note" ? (
                <>
                  <span className="text-[11px] uppercase tracking-widest">
                    Blank Reverse
                  </span>
                  <span className="absolute bottom-[5%] inset-x-4 text-[9px] text-slate-400">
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
            <div className="w-full h-full flex flex-col items-center justify-center p-[10%] text-center">
              <h4 className="text-base sm:text-lg font-bold text-slate-900">
                {page.matterTitle}
              </h4>
              <p className="text-xs text-slate-600 mt-3 max-w-xs leading-relaxed">
                {page.matterBody}
              </p>
            </div>
          )}

          {/* Simulated center gutter shadow for open spreads */}
          {!isCover && side !== "single" && (
            <div
              className={`pointer-events-none absolute inset-y-0 w-9 ${
                side === "left"
                  ? "right-0 bg-gradient-to-l from-slate-900/20 via-slate-900/5 to-transparent"
                  : "left-0 bg-gradient-to-r from-slate-900/20 via-slate-900/5 to-transparent"
              }`}
            />
          )}

          {/* KDP Gutter & Safe-Margin Guides */}
          {showGuides && !isCover && !isInside && (
            <>
              {side !== "single" && (
                <div
                  style={{ width: `${gutterPct}%` }}
                  className={`pointer-events-none absolute inset-y-0 bg-rose-500/12 border-rose-500/60 ${
                    side === "left"
                      ? "right-0 border-l border-dashed"
                      : "left-0 border-r border-dashed"
                  }`}
                />
              )}
              {safePct > 0 && (
                <div
                  style={{ inset: `${safePct}%` }}
                  className="pointer-events-none absolute border border-dashed border-emerald-500/65"
                />
              )}
            </>
          )}
        </div>

        {/* Clean label placed OUTSIDE the book page so it never overlaps borders */}
        <span className="shrink-0 mt-1.5 px-2 py-0.5 rounded-full bg-white/10 text-[10px] font-medium text-slate-200 tracking-wide">
          {page.pageNum ? `p.${page.pageNum} • ${page.label}` : page.label}
        </span>
      </div>
    );
  };

  return (
    <div
      dir="ltr"
      className="fixed inset-0 z-50 h-dvh w-screen overflow-hidden bg-slate-950/92 backdrop-blur-md flex flex-col text-left"
    >
      {/* Top Toolbar — always visible, never pushed off-screen */}
      <div className="shrink-0 w-full px-4 sm:px-6 py-3 border-b border-white/10 flex flex-wrap items-center justify-between gap-2 text-white bg-slate-950/70">
        <div className="min-w-0">
          <h3 className="text-sm sm:text-base font-bold flex items-center gap-2 truncate">
            <Eye className="h-4 w-4 text-indigo-400 shrink-0" />
            <span className="truncate">Flipbook &amp; Spread Preview</span>
          </h3>
          <p className="text-[11px] text-slate-400">
            {interiorPages.length} interior pages • {project.trimWidthIn}&quot;×{project.trimHeightIn}&quot; • Gutter {wrap.gutterIn.toFixed(3)}&quot; • Click page or use ← / →
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {(project.frontCover || project.backCover) && (
            <button
              type="button"
              onClick={() => {
                setIncludeCovers((v) => !v);
                setSpreadIdx(0);
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border font-medium transition ${
                includeCovers
                  ? "bg-indigo-600/90 border-indigo-400/60 text-white"
                  : "bg-white/10 border-white/10 text-slate-200 hover:bg-white/15"
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              Covers
            </button>
          )}
          <div className="inline-flex rounded-lg border border-white/15 overflow-hidden bg-white/5">
            <button
              type="button"
              onClick={() => {
                setViewMode("spread");
                setSpreadIdx(0);
              }}
              title="Two-page open book spread"
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 font-medium ${
                viewMode === "spread"
                  ? "bg-indigo-600 text-white"
                  : "text-slate-300 hover:bg-white/10"
              }`}
            >
              <Columns2 className="h-3.5 w-3.5" />
              Spread
            </button>
            <button
              type="button"
              onClick={() => {
                setViewMode("single");
                setSpreadIdx(0);
              }}
              title="Single large page view"
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 font-medium ${
                viewMode === "single"
                  ? "bg-indigo-600 text-white"
                  : "text-slate-300 hover:bg-white/10"
              }`}
            >
              <Square className="h-3.5 w-3.5" />
              Single
            </button>
          </div>
          <label className="inline-flex items-center gap-1.5 bg-white/10 border border-white/10 px-2.5 py-1.5 rounded-lg cursor-pointer select-none">
            <input
              type="checkbox"
              checked={showGuides}
              onChange={(e) => setShowGuides(e.target.checked)}
              className="accent-indigo-500"
            />
            Guides
          </label>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/15 hover:bg-rose-500/80 border border-white/15 font-semibold transition"
            aria-label="Close flipbook preview"
          >
            <X className="h-4 w-4" />
            <span className="hidden sm:inline">Close</span>
          </button>
        </div>
      </div>

      {/* Centered Book Stage — strictly sized within available viewport height */}
      <div className="flex-1 min-h-0 w-full flex items-center justify-center p-3 sm:p-6 overflow-hidden relative">
        <button
          type="button"
          disabled={safeIdx <= 0}
          onClick={() => goTo(safeIdx - 1)}
          aria-label="Previous spread"
          className="hidden sm:flex shrink-0 items-center justify-center h-11 w-11 mr-3 rounded-full bg-white/10 hover:bg-white/20 text-white disabled:opacity-20 transition"
        >
          <ChevronLeft className="h-6 w-6" />
        </button>

        <div className="flex-1 h-full min-h-0 flex items-center justify-center overflow-hidden">
          {current ? (
            current.singleCenter ? (
              <div
                key={`single-${safeIdx}`}
                style={{
                  aspectRatio: `${pageRatio}`,
                  maxHeight: "100%",
                  maxWidth: "100%",
                }}
                className="h-full max-h-[76vh] flex items-center justify-center transition-all duration-200"
              >
                {renderPageFace(current.singleCenter, "single")}
              </div>
            ) : (
              <div
                key={`spread-${safeIdx}`}
                style={{
                  aspectRatio: `${spreadRatio}`,
                  maxHeight: "100%",
                  maxWidth: "100%",
                }}
                className="relative h-full max-h-[76vh] flex items-stretch justify-center gap-0"
              >
                {current.left && renderPageFace(current.left, "left")}
                {/* Crisp physical spine crease line */}
                <div className="w-[2px] bg-slate-900/40 shrink-0 my-0.5 mb-7 z-10" />
                {current.right && renderPageFace(current.right, "right")}
              </div>
            )
          ) : (
            <p className="text-sm text-slate-300">
              Approve at least one illustration to preview book spreads.
            </p>
          )}
        </div>

        <button
          type="button"
          disabled={safeIdx >= maxIdx}
          onClick={() => goTo(safeIdx + 1)}
          aria-label="Next spread"
          className="hidden sm:flex shrink-0 items-center justify-center h-11 w-11 ml-3 rounded-full bg-white/10 hover:bg-white/20 text-white disabled:opacity-20 transition"
        >
          <ChevronRight className="h-6 w-6" />
        </button>
      </div>

      {/* Bottom Scrubber & Legend Dock — always visible */}
      <div className="shrink-0 w-full px-4 sm:px-6 py-3 border-t border-white/10 bg-slate-950/75 text-white">
        <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safeIdx <= 0}
              onClick={() => goTo(safeIdx - 1)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold disabled:opacity-30"
            >
              <ChevronLeft className="h-4 w-4" />
              Prev
            </button>
            <button
              type="button"
              disabled={safeIdx >= maxIdx}
              onClick={() => goTo(safeIdx + 1)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold disabled:opacity-30"
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 min-w-[160px] flex items-center gap-3">
            <input
              type="range"
              min={0}
              max={maxIdx}
              value={safeIdx}
              onChange={(e) => goTo(Number(e.target.value))}
              aria-label="Jump to spread"
              className="flex-1 accent-indigo-500 cursor-pointer"
            />
            <span className="text-xs font-medium text-slate-200 whitespace-nowrap tabular-nums">
              {current ? current.caption : "0 / 0"} • {safeIdx + 1}/{entries.length || 1}
            </span>
          </div>

          {showGuides && (
            <div className="hidden md:flex items-center gap-3 text-[10px] text-slate-400">
              <span className="inline-flex items-center gap-1">
                <span className="inline-block w-2.5 h-2.5 rounded-xs bg-rose-500/35 border border-rose-500/70" />
                Gutter
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="inline-block w-2.5 border-t border-dashed border-emerald-400" />
                0.5&quot; Safe
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
