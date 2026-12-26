"use client";

import { useEffect, useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import { processLineArtDataUrl } from "../lib/image-tools";
import type { BookAsset, LineArtCleanupSettings } from "../lib/studio-types";

interface LineArtCompareSliderProps {
  sampleAsset: BookAsset | undefined;
  cleanup: LineArtCleanupSettings;
}

export function LineArtCompareSlider({
  sampleAsset,
  cleanup,
}: LineArtCompareSliderProps) {
  const [split, setSplit] = useState(50);
  const [afterUrl, setAfterUrl] = useState<string>("");

  useEffect(() => {
    if (!sampleAsset) return;
    let active = true;
    processLineArtDataUrl(sampleAsset.dataUrl, cleanup)
      .then((url) => {
        if (active) setAfterUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [sampleAsset, cleanup]);

  if (!sampleAsset) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-xs text-slate-500">
        Upload or generate at least one illustration to preview live line-art cleanup before/after.
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-slate-800 flex items-center gap-1.5">
          <SlidersHorizontal className="h-3.5 w-3.5 text-indigo-600" />
          Live Before / After Cleanup Preview ({sampleAsset.name})
        </span>
        <span className="text-slate-500">
          {cleanup.enabled || cleanup.borderStyle !== "none" ? "Active" : "Original"}
        </span>
      </div>

      <div className="relative mx-auto w-full max-w-[300px] aspect-[3/4] bg-white border border-slate-300 rounded-xl overflow-hidden shadow-inner select-none">
        {/* Original (Before) */}
        <img
          src={sampleAsset.dataUrl}
          alt="Before cleanup"
          className="w-full h-full object-contain"
        />
        {/* Processed (After) clipped from left */}
        {afterUrl && (
          <div
            className="absolute inset-0 overflow-hidden"
            style={{ clipPath: `inset(0 0 0 ${split}%)` }}
          >
            <img
              src={afterUrl}
              alt="After cleanup"
              className="w-full h-full object-contain"
            />
          </div>
        )}
        {/* Divider */}
        <div
          className="pointer-events-none absolute inset-y-0 w-0.5 bg-indigo-600 shadow"
          style={{ left: `${split}%` }}
        />
        <span className="pointer-events-none absolute top-2 left-2 px-1.5 py-0.5 rounded bg-slate-900/75 text-white text-[10px] font-semibold">
          Before
        </span>
        <span className="pointer-events-none absolute top-2 right-2 px-1.5 py-0.5 rounded bg-indigo-600/90 text-white text-[10px] font-semibold">
          After
        </span>
      </div>

      <label className="flex items-center gap-3 text-[11px] text-slate-600">
        <span>Wipe</span>
        <input
          type="range"
          min={0}
          max={100}
          value={split}
          onChange={(e) => setSplit(Number(e.target.value))}
          className="flex-1 accent-indigo-600"
        />
        <span className="w-8 text-right tabular-nums">{split}%</span>
      </label>
    </div>
  );
}
