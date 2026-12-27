"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eraser,
  RotateCw,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from "lucide-react";
import {
  autoRepairBookAsset,
  processLineArtDataUrl,
  rotateBookAsset,
} from "../lib/image-tools";
import {
  getEffectiveDpi,
  type BookAsset,
  type BookProjectV2,
} from "../lib/studio-types";

interface TriageModalProps {
  project: BookProjectV2;
  startIndex: number;
  onToggleApprove: (pageId: string, approved: boolean) => void;
  onReplaceAsset: (pageId: string, nextAsset: BookAsset) => void;
  onOpenRepairStudio?: (asset: BookAsset) => void;
  onDelete: (pageId: string) => void;
  onClose: () => void;
}

export function TriageModal({
  project,
  startIndex,
  onToggleApprove,
  onReplaceAsset,
  onOpenRepairStudio,
  onDelete,
  onClose,
}: TriageModalProps) {
  const [index, setIndex] = useState(
    Math.max(0, Math.min(startIndex, Math.max(0, project.pages.length - 1)))
  );
  const [showCleaned, setShowCleaned] = useState(false);
  const [rotating, setRotating] = useState(false);
  const [repairing, setRepairing] = useState(false);
  const [repairNote, setRepairNote] = useState("");
  const [cleanedCache, setCleanedCache] = useState<Record<string, string>>({});

  const safeIndex = Math.min(index, Math.max(0, project.pages.length - 1));
  const asset: BookAsset | undefined = project.pages[safeIndex];

  useEffect(() => {
    if (!showCleaned || !asset) return;
    if (cleanedCache[asset.id]) return;
    let cancelled = false;
    processLineArtDataUrl(asset.dataUrl, {
      ...project.cleanup,
      enabled: true,
    }).then((url) => {
      if (cancelled) return;
      setCleanedCache((prev) => ({ ...prev, [asset.id]: url }));
    });
    return () => {
      cancelled = true;
    };
  }, [showCleaned, asset, cleanedCache, project.cleanup]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (!asset) {
        if (e.key === "Escape") onClose();
        return;
      }
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") {
        setIndex((i) => Math.min(project.pages.length - 1, i + 1));
      }
      if (e.key === "ArrowLeft") {
        setIndex((i) => Math.max(0, i - 1));
      }
      if (e.key.toLowerCase() === "a") {
        onToggleApprove(asset.id, true);
        setIndex((i) => Math.min(project.pages.length - 1, i + 1));
      }
      if (e.key.toLowerCase() === "r") {
        onToggleApprove(asset.id, false);
        setIndex((i) => Math.min(project.pages.length - 1, i + 1));
      }
      if (e.key.toLowerCase() === "c") {
        setShowCleaned((prev) => !prev);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [asset, project.pages.length, onToggleApprove, onClose]);

  if (!asset) return null;

  const dpi = getEffectiveDpi(
    asset,
    project.trimWidthIn,
    project.trimHeightIn,
    project.fullBleedArt,
    project.bleedIn
  );
  const displayUrl = showCleaned ? cleanedCache[asset.id] || asset.dataUrl : asset.dataUrl;

  return (
    <div dir="ltr" className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4 text-left">
      <div className="w-full max-w-4xl bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Rapid Triage — Page {safeIndex + 1} of {project.pages.length}
            </h3>
            <p className="text-[11px] text-slate-500">
              {asset.name} • {asset.widthPx}×{asset.heightPx}px • ~{dpi} DPI •
              Keys: <kbd className="px-1 bg-slate-100 rounded">A</kbd> Approve,{" "}
              <kbd className="px-1 bg-slate-100 rounded">R</kbd> Skip,{" "}
              <kbd className="px-1 bg-slate-100 rounded">C</kbd> Cleaned Preview,{" "}
              <kbd className="px-1 bg-slate-100 rounded">←/→</kbd> Navigate
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100"
            aria-label="Close triage"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 bg-slate-100 p-5 flex items-center justify-center min-h-[300px] overflow-hidden">
          <div className="relative h-full max-h-[60vh] aspect-[3/4] bg-white shadow-lg border border-slate-300 overflow-hidden">
            <img
              src={displayUrl}
              alt={asset.name}
              className="w-full h-full object-contain"
            />
            {asset.marginScan?.hasSafeMarginIntrusion && !project.fullBleedArt && (
              <div className="pointer-events-none absolute inset-[4%] border-2 border-dashed border-rose-500/80" />
            )}
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span
              className={`px-2.5 py-1 rounded-lg font-semibold ${
                asset.approved
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-slate-200 text-slate-600"
              }`}
            >
              {asset.approved ? "Approved" : "Skipped"}
            </span>
            {asset.marginScan?.hasSafeMarginIntrusion && !project.fullBleedArt && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 font-medium">
                <AlertTriangle className="h-3.5 w-3.5" />
                Lines near edge
              </span>
            )}
            {asset.marginScan?.hasCornerMark && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-fuchsia-50 text-fuchsia-800 font-medium">
                Corner mark
              </span>
            )}
            <button
              type="button"
              onClick={() => setShowCleaned((v) => !v)}
              className={`inline-flex items-center gap-1 px-3 py-1 rounded-lg border font-medium ${
                showCleaned
                  ? "bg-indigo-50 border-indigo-300 text-indigo-700"
                  : "bg-white border-slate-300 text-slate-700"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              {showCleaned ? "Showing Cleaned" : "Preview Cleaned"}
            </button>
            <button
              type="button"
              disabled={rotating || repairing}
              onClick={async () => {
                setRotating(true);
                try {
                  const rotated = await rotateBookAsset(asset, 90);
                  onReplaceAsset(asset.id, rotated);
                  setCleanedCache((prev) => {
                    const next = { ...prev };
                    delete next[asset.id];
                    return next;
                  });
                } finally {
                  setRotating(false);
                }
              }}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-lg border border-slate-300 bg-white text-slate-700 font-medium hover:bg-slate-50 disabled:opacity-40"
            >
              <RotateCw className="h-3.5 w-3.5" />
              {rotating ? "Rotating..." : "Rotate 90°"}
            </button>
            <button
              type="button"
              disabled={rotating || repairing}
              onClick={async () => {
                setRepairing(true);
                setRepairNote("");
                try {
                  const repaired = await autoRepairBookAsset(asset, {
                    targetWidthPx: Math.round(project.trimWidthIn * 300),
                    targetHeightPx: Math.round(project.trimHeightIn * 300),
                    cleanGrayBackground: true,
                    removeCornerMark: true,
                    addSafeMargin: Boolean(
                      asset.marginScan?.hasSafeMarginIntrusion && !project.fullBleedArt
                    ),
                    upscaleIfLowRes: true,
                  });
                  onReplaceAsset(asset.id, repaired);
                  setCleanedCache((prev) => {
                    const next = { ...prev };
                    delete next[asset.id];
                    return next;
                  });
                  setRepairNote(`Fixed! ${repaired.widthPx}×${repaired.heightPx}px`);
                } finally {
                  setRepairing(false);
                }
              }}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-indigo-600 text-white font-semibold hover:bg-indigo-700 disabled:opacity-40"
            >
              <Wand2 className="h-3.5 w-3.5" />
              {repairing ? "Fixing..." : "Auto-Fix Image"}
            </button>
            {onOpenRepairStudio && (
              <button
                type="button"
                onClick={() => onOpenRepairStudio(asset)}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-lg border border-indigo-300 bg-indigo-50 text-indigo-800 font-semibold hover:bg-indigo-100"
              >
                <Eraser className="h-3.5 w-3.5" />
                Touch-Up Studio
              </button>
            )}
            {repairNote && (
              <span className="text-emerald-700 font-semibold">{repairNote}</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safeIndex === 0}
              onClick={() => setIndex((i) => Math.max(0, i - 1))}
              className="p-2 rounded-lg border hover:bg-slate-50 disabled:opacity-30"
              aria-label="Previous"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                onToggleApprove(asset.id, true);
                setIndex((i) => Math.min(project.pages.length - 1, i + 1));
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Approve (A)
            </button>
            <button
              type="button"
              onClick={() => {
                onToggleApprove(asset.id, false);
                setIndex((i) => Math.min(project.pages.length - 1, i + 1));
              }}
              className="px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold hover:bg-slate-50"
            >
              Skip (R)
            </button>
            <button
              type="button"
              onClick={() => {
                onDelete(asset.id);
                if (project.pages.length <= 1) onClose();
              }}
              className="p-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50"
              aria-label="Delete page"
            >
              <Trash2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              disabled={safeIndex >= project.pages.length - 1}
              onClick={() =>
                setIndex((i) => Math.min(project.pages.length - 1, i + 1))
              }
              className="p-2 rounded-lg border hover:bg-slate-50 disabled:opacity-30"
              aria-label="Next"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center gap-3 text-xs">
          <input
            value={asset.promptNote || ""}
            onChange={(e) =>
              onReplaceAsset(asset.id, { ...asset, promptNote: e.target.value })
            }
            placeholder="Optional prompt / source note for AI disclosure log..."
            className="flex-1 min-w-[220px] border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
          />
          <label className="inline-flex items-center gap-1.5 font-medium text-slate-700 cursor-pointer shrink-0">
            <input
              type="checkbox"
              checked={asset.aiDisclosed}
              onChange={(e) =>
                onReplaceAsset(asset.id, {
                  ...asset,
                  aiDisclosed: e.target.checked,
                })
              }
            />
            AI-Generated / Disclosed
          </label>
        </div>
      </div>
    </div>
  );
}
