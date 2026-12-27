"use client";

import { useMemo } from "react";
import { CheckCircle2, CopyCheck, Trash2, X } from "lucide-react";
import {
  findDuplicatePairs,
  getEffectiveDpi,
  type BookProjectV2,
} from "../lib/studio-types";

interface DuplicateInspectorModalProps {
  project: BookProjectV2;
  onSkipPage: (pageId: string) => void;
  onDeletePage: (pageId: string) => void;
  onAutoSkipExact: () => void;
  onClose: () => void;
}

export function DuplicateInspectorModal({
  project,
  onSkipPage,
  onDeletePage,
  onAutoSkipExact,
  onClose,
}: DuplicateInspectorModalProps) {
  const pairs = useMemo(
    () => findDuplicatePairs(project.pages),
    [project.pages]
  );
  const exactCount = pairs.filter((p) => p.kind === "exact").length;

  return (
    <div dir="ltr" className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4 text-left">
      <div className="w-full max-w-4xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[88vh]">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <CopyCheck className="h-5 w-5 text-indigo-600" />
              Duplicate &amp; Near-Duplicate Inspector ({pairs.length} pairs)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Compare byte-identical and perceptually similar illustrations side by side.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {exactCount > 0 && (
              <button
                type="button"
                onClick={onAutoSkipExact}
                className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
              >
                Auto-Skip Exact ({exactCount})
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-slate-100"
              aria-label="Close duplicate inspector"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {pairs.length === 0 ? (
            <div className="text-center py-12 space-y-2">
              <CheckCircle2 className="h-10 w-10 text-emerald-500 mx-auto" />
              <p className="text-sm font-semibold text-slate-900">
                All approved illustrations are unique!
              </p>
              <p className="text-xs text-slate-500">
                No exact or perceptual near-duplicate pairs detected.
              </p>
            </div>
          ) : (
            pairs.map((pair) => {
              const a = project.pages[pair.indexA];
              const b = project.pages[pair.indexB];
              if (!a || !b) return null;
              const dpiA = getEffectiveDpi(
                a,
                project.trimWidthIn,
                project.trimHeightIn,
                project.fullBleedArt,
                project.bleedIn
              );
              const dpiB = getEffectiveDpi(
                b,
                project.trimWidthIn,
                project.trimHeightIn,
                project.fullBleedArt,
                project.bleedIn
              );

              return (
                <div
                  key={`${a.id}-${b.id}`}
                  className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-semibold ${
                        pair.kind === "exact"
                          ? "bg-rose-100 text-rose-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {pair.kind === "exact"
                        ? "Exact Duplicate"
                        : `Near-Duplicate (dHash distance ${pair.distance}/64)`}
                    </span>
                    <span className="text-slate-500">
                      P.{pair.indexA + 1} vs P.{pair.indexB + 1}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {[
                      { asset: a, idx: pair.indexA, dpi: dpiA },
                      { asset: b, idx: pair.indexB, dpi: dpiB },
                    ].map(({ asset, idx, dpi }) => (
                      <div
                        key={asset.id}
                        className="rounded-xl bg-white border border-slate-200 p-3 space-y-2"
                      >
                        <div className="aspect-[4/3] bg-slate-100 rounded-lg overflow-hidden">
                          <img
                            src={asset.dataUrl}
                            alt={asset.name}
                            className="w-full h-full object-contain"
                          />
                        </div>
                        <div className="text-[11px] text-slate-600 flex justify-between gap-2">
                          <span className="font-semibold truncate">
                            P.{idx + 1}: {asset.name}
                          </span>
                          <span className="shrink-0">~{dpi} DPI</span>
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => onSkipPage(asset.id)}
                            className="flex-1 py-1.5 rounded-lg border border-slate-300 text-xs font-medium hover:bg-slate-50"
                          >
                            Skip Page
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeletePage(asset.id)}
                            className="px-3 py-1.5 rounded-lg border border-rose-200 text-rose-700 text-xs font-medium hover:bg-rose-50"
                            aria-label="Delete page"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
