"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Eraser, RotateCcw, Wand2, X } from "lucide-react";
import {
  analyzeImageDataUrl,
  autoRepairBookAsset,
  quickHash,
} from "../lib/image-tools";
import type { BookAsset, BorderFrameStyle } from "../lib/studio-types";

interface ImageRepairModalProps {
  asset: BookAsset;
  trimWidthIn: number;
  trimHeightIn: number;
  onSave: (repaired: BookAsset) => void;
  onClose: () => void;
}

export function ImageRepairModal({
  asset,
  trimWidthIn,
  trimHeightIn,
  onSave,
  onClose,
}: ImageRepairModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);

  const [brushSize, setBrushSize] = useState(28);
  const [workingUrl, setWorkingUrl] = useState(asset.dataUrl);
  const [history, setHistory] = useState<string[]>([asset.dataUrl]);
  const [busy, setBusy] = useState(false);

  const [cleanGray, setCleanGray] = useState(true);
  const [removeCorner, setRemoveCorner] = useState(true);
  const [stripBorder, setStripBorder] = useState(false);
  const [thicken, setThicken] = useState(false);
  const [safeMargin, setSafeMargin] = useState(false);
  const [upscale, setUpscale] = useState(false);
  const [borderStyle, setBorderStyle] = useState<BorderFrameStyle>("none");

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const img = new Image();
    img.onload = () => {
      canvas.width = img.naturalWidth || 1000;
      canvas.height = img.naturalHeight || 1300;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);
    };
    img.src = workingUrl;
  }, [workingUrl]);

  function getCanvasCoords(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
      scale: canvas.width / Math.max(1, rect.width),
    };
  }

  function paintWhite(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    const pt = getCanvasCoords(e);
    if (!canvas || !pt) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, (brushSize / 2) * pt.scale, 0, Math.PI * 2);
    ctx.fill();
  }

  function pushSnapshot() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const nextUrl = canvas.toDataURL("image/png");
    setHistory((h) => [...h.slice(-10), nextUrl]);
  }

  async function applyAutoPipeline() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setBusy(true);
    try {
      const currentDataUrl = canvas.toDataURL("image/png");
      const temp: BookAsset = { ...asset, dataUrl: currentDataUrl, mimeType: "image/png" };
      const repaired = await autoRepairBookAsset(temp, {
        targetWidthPx: Math.round(trimWidthIn * 300),
        targetHeightPx: Math.round(trimHeightIn * 300),
        cleanGrayBackground: cleanGray,
        removeCornerMark: removeCorner,
        stripOuterBorder: stripBorder,
        thickenLines: thicken,
        addSafeMargin: safeMargin,
        upscaleIfLowRes: upscale,
        uniformBorderStyle: borderStyle,
      });
      setWorkingUrl(repaired.dataUrl);
      setHistory((h) => [...h.slice(-10), repaired.dataUrl]);
    } finally {
      setBusy(false);
    }
  }

  async function handleSave() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setBusy(true);
    try {
      const finalUrl = canvas.toDataURL("image/png");
      const analysis = await analyzeImageDataUrl(finalUrl).catch(() => ({
        widthPx: canvas.width,
        heightPx: canvas.height,
        dHash: asset.dHash || "",
        marginScan: asset.marginScan,
      }));
      onSave({
        ...asset,
        dataUrl: finalUrl,
        mimeType: "image/png",
        widthPx: analysis.widthPx,
        heightPx: analysis.heightPx,
        hash: `${analysis.widthPx}x${analysis.heightPx}:${quickHash(finalUrl)}`,
        dHash: analysis.dHash,
        marginScan: analysis.marginScan,
      });
      onClose();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div dir="ltr" className="fixed inset-0 z-[60] bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-4 text-left">
      <div className="w-full max-w-5xl bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[94vh]">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Eraser className="h-4 w-4 text-indigo-600" />
              Touch-Up &amp; Repair Studio — {asset.name}
            </h3>
            <p className="text-[11px] text-slate-500">
              Drag on the canvas to erase stray marks/watermarks in pure white, or run targeted auto-repairs on the right.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100"
            aria-label="Close repair studio"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-hidden">
          {/* Interactive Eraser Canvas */}
          <div className="lg:col-span-8 bg-slate-200/80 p-4 flex items-center justify-center overflow-auto min-h-[300px]">
            <canvas
              ref={canvasRef}
              onPointerDown={(e) => {
                drawingRef.current = true;
                e.currentTarget.setPointerCapture(e.pointerId);
                paintWhite(e);
              }}
              onPointerMove={(e) => {
                if (drawingRef.current) paintWhite(e);
              }}
              onPointerUp={() => {
                if (drawingRef.current) {
                  drawingRef.current = false;
                  pushSnapshot();
                }
              }}
              className="max-h-[68vh] w-auto max-w-full bg-white shadow-xl border border-slate-300 cursor-crosshair touch-none"
            />
          </div>

          {/* Repair Controls */}
          <div className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-slate-200 p-4 space-y-4 overflow-y-auto text-xs bg-slate-50">
            <div className="space-y-2">
              <p className="font-bold text-slate-800 uppercase tracking-wider text-[10px]">
                Manual White Eraser Brush
              </p>
              <label className="flex items-center gap-2">
                <span>Size</span>
                <input
                  type="range"
                  min={8}
                  max={90}
                  value={brushSize}
                  onChange={(e) => setBrushSize(Number(e.target.value))}
                  className="flex-1 accent-indigo-600"
                />
                <span className="w-8 text-right tabular-nums">{brushSize}px</span>
              </label>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={history.length <= 1}
                  onClick={() => {
                    const prev = history[history.length - 2];
                    if (!prev) return;
                    setHistory((h) => h.slice(0, -1));
                    setWorkingUrl(prev);
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-lg border bg-white font-semibold hover:bg-slate-50 disabled:opacity-40"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Undo Stroke
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setWorkingUrl(asset.dataUrl);
                    setHistory([asset.dataUrl]);
                  }}
                  className="px-3 py-1.5 rounded-lg border bg-white font-semibold hover:bg-slate-50"
                >
                  Reset
                </button>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200 space-y-2">
              <p className="font-bold text-slate-800 uppercase tracking-wider text-[10px]">
                Pro Auto-Repair Pipeline
              </p>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={cleanGray} onChange={(e) => setCleanGray(e.target.checked)} />
                Snap gray tint to pure #FFFFFF
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={removeCorner} onChange={(e) => setRemoveCorner(e.target.checked)} />
                Erase bottom-right faint AI watermark
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={stripBorder} onChange={(e) => setStripBorder(e.target.checked)} />
                Strip uneven outer source border
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={thicken} onChange={(e) => setThicken(e.target.checked)} />
                Thicken thin lines (Bold Kids mode)
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={safeMargin} onChange={(e) => setSafeMargin(e.target.checked)} />
                Add 6% white safe margin
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={upscale} onChange={(e) => setUpscale(e.target.checked)} />
                Upscale low-res toward 300 DPI
              </label>

              <label className="block space-y-1 pt-1">
                <span className="font-medium text-slate-600">Uniform New Frame</span>
                <select
                  value={borderStyle}
                  onChange={(e) => setBorderStyle(e.target.value as BorderFrameStyle)}
                  className="w-full border border-slate-300 rounded-lg px-2 py-1.5 bg-white"
                >
                  <option value="none">None</option>
                  <option value="thin">Thin Classic Frame</option>
                  <option value="double">Double Line Frame</option>
                  <option value="rounded">Rounded Corner Frame</option>
                  <option value="bold">Bold Kids Frame</option>
                </select>
              </label>

              <button
                type="button"
                disabled={busy}
                onClick={() => void applyAutoPipeline()}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-slate-900 text-white font-semibold hover:bg-slate-800 disabled:opacity-50"
              >
                <Wand2 className="h-3.5 w-3.5" />
                {busy ? "Applying..." : "Apply Selected Repairs"}
              </button>
            </div>
          </div>
        </div>

        <div className="px-5 py-3 border-t border-slate-200 flex items-center justify-end gap-2 bg-white">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleSave()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-50"
          >
            <Check className="h-3.5 w-3.5" />
            Save Repaired Image
          </button>
        </div>
      </div>
    </div>
  );
}
