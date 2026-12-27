"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Paintbrush, Pipette, RotateCcw, Sparkles, X } from "lucide-react";
import { analyzeImageDataUrl, quickHash } from "../lib/image-tools";
import type { BookAsset } from "../lib/studio-types";

interface CoverTouchUpModalProps {
  asset: BookAsset;
  label: "Front Cover" | "Back Cover";
  targetWidthPx: number;
  targetHeightPx: number;
  onSave: (updated: BookAsset) => void;
  onClose: () => void;
}

function rgbToHex(r: number, g: number, b: number): string {
  const h = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0");
  return `#${h(r)}${h(g)}${h(b)}`;
}

export function CoverTouchUpModal({
  asset,
  label,
  targetWidthPx,
  targetHeightPx,
  onSave,
  onClose,
}: CoverTouchUpModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);

  const [tool, setTool] = useState<"brush" | "eyedropper">("eyedropper");
  const [brushColor, setBrushColor] = useState("#dce6cc");
  const [brushSize, setBrushSize] = useState(34);
  const [softness, setSoftness] = useState(0.65);
  const [workingUrl, setWorkingUrl] = useState(asset.dataUrl);
  const [history, setHistory] = useState<string[]>([asset.dataUrl]);
  const [dims, setDims] = useState({ w: asset.widthPx, h: asset.heightPx });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const img = new Image();
    img.onload = () => {
      canvas.width = img.naturalWidth || 1000;
      canvas.height = img.naturalHeight || 1300;
      ctx.drawImage(img, 0, 0);
      setDims({ w: canvas.width, h: canvas.height });
    };
    img.src = workingUrl;
  }, [workingUrl]);

  function getCoords(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
      scale: canvas.width / Math.max(1, rect.width),
    };
  }

  function pickColor(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    const pt = getCoords(e);
    if (!canvas || !pt) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const px = Math.max(0, Math.min(canvas.width - 1, Math.round(pt.x)));
    const py = Math.max(0, Math.min(canvas.height - 1, Math.round(pt.y)));
    const d = ctx.getImageData(px, py, 1, 1).data;
    setBrushColor(rgbToHex(d[0], d[1], d[2]));
    setTool("brush");
  }

  function paintSoft(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    const pt = getCoords(e);
    if (!canvas || !pt) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const r = Math.max(2, (brushSize / 2) * pt.scale);
    const clean = brushColor.replace("#", "");
    const cr = Number.parseInt(clean.slice(0, 2), 16) || 255;
    const cg = Number.parseInt(clean.slice(2, 4), 16) || 255;
    const cb = Number.parseInt(clean.slice(4, 6), 16) || 255;

    if (softness > 0.05) {
      const grad = ctx.createRadialGradient(pt.x, pt.y, r * (1 - softness) * 0.4, pt.x, pt.y, r);
      grad.addColorStop(0, `rgba(${cr},${cg},${cb},1)`);
      grad.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
      ctx.fillStyle = grad;
    } else {
      ctx.fillStyle = brushColor;
    }
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  function pushSnapshot() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const nextUrl = canvas.toDataURL("image/png");
    setHistory((h) => [...h.slice(-10), nextUrl]);
  }

  function handleUpscaleTo300Dpi() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setBusy(true);
    try {
      const factor = Math.min(2.5, Math.max(targetWidthPx / canvas.width, targetHeightPx / canvas.height));
      if (factor <= 1.05) return;
      const outW = Math.min(3400, Math.round(canvas.width * factor));
      const outH = Math.min(4200, Math.round(canvas.height * factor));
      const out = document.createElement("canvas");
      out.width = outW;
      out.height = outH;
      const octx = out.getContext("2d");
      if (!octx) return;
      octx.imageSmoothingEnabled = true;
      octx.imageSmoothingQuality = "high";
      octx.drawImage(canvas, 0, 0, outW, outH);
      const nextUrl = out.toDataURL("image/png");
      setWorkingUrl(nextUrl);
      setHistory((h) => [...h.slice(-10), nextUrl]);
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

  const canUpscale =
    dims.w > 0 &&
    dims.h > 0 &&
    Math.min(targetWidthPx / dims.w, targetHeightPx / dims.h) > 1.08;

  return (
    <div dir="ltr" className="fixed inset-0 z-[60] bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-4 text-left">
      <div className="w-full max-w-5xl bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[94vh]">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Paintbrush className="h-4 w-4 text-indigo-600" />
              {label} Touch-Up Studio — {asset.name}
            </h3>
            <p className="text-[11px] text-slate-500">
              1) Click <strong>Eyedropper</strong> to sample sky/grass near an AI sparkle, then 2) softly paint over it with <strong>Brush</strong>.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100"
            aria-label="Close cover touch-up studio"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-hidden">
          <div className="lg:col-span-8 bg-slate-200/80 p-4 flex items-center justify-center overflow-auto min-h-[300px]">
            <canvas
              ref={canvasRef}
              onPointerDown={(e) => {
                if (tool === "eyedropper") {
                  pickColor(e);
                  return;
                }
                drawingRef.current = true;
                e.currentTarget.setPointerCapture(e.pointerId);
                paintSoft(e);
              }}
              onPointerMove={(e) => {
                if (tool === "brush" && drawingRef.current) {
                  paintSoft(e);
                }
              }}
              onPointerUp={() => {
                if (drawingRef.current) {
                  drawingRef.current = false;
                  pushSnapshot();
                }
              }}
              className={`max-h-[68vh] w-auto max-w-full bg-white shadow-xl border border-slate-300 touch-none ${
                tool === "eyedropper" ? "cursor-cell" : "cursor-crosshair"
              }`}
            />
          </div>

          <div className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-slate-200 p-4 space-y-4 overflow-y-auto text-xs bg-slate-50">
            <div className="space-y-2">
              <p className="font-bold text-slate-800 uppercase tracking-wider text-[10px]">
                Tool Selection
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setTool("eyedropper")}
                  className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-xl border font-semibold ${
                    tool === "eyedropper"
                      ? "bg-indigo-600 text-white border-indigo-600"
                      : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <Pipette className="h-3.5 w-3.5" />
                  Eyedropper
                </button>
                <button
                  type="button"
                  onClick={() => setTool("brush")}
                  className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-xl border font-semibold ${
                    tool === "brush"
                      ? "bg-indigo-600 text-white border-indigo-600"
                      : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <Paintbrush className="h-3.5 w-3.5" />
                  Soft Brush
                </button>
              </div>
            </div>

            <div className="space-y-2.5 pt-2 border-t border-slate-200">
              <label className="flex items-center justify-between gap-2">
                <span className="font-medium text-slate-700">Sampled Color</span>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[11px] text-slate-500">{brushColor}</span>
                  <input
                    type="color"
                    value={brushColor}
                    onChange={(e) => setBrushColor(e.target.value)}
                    className="h-7 w-10 rounded border cursor-pointer"
                  />
                </div>
              </label>

              <label className="flex items-center gap-2">
                <span className="w-16">Brush Size</span>
                <input
                  type="range"
                  min={8}
                  max={110}
                  value={brushSize}
                  onChange={(e) => setBrushSize(Number(e.target.value))}
                  className="flex-1 accent-indigo-600"
                />
                <span className="w-10 text-right tabular-nums">{brushSize}px</span>
              </label>

              <label className="flex items-center gap-2">
                <span className="w-16">Softness</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={softness}
                  onChange={(e) => setSoftness(Number(e.target.value))}
                  className="flex-1 accent-indigo-600"
                />
                <span className="w-10 text-right tabular-nums">{Math.round(softness * 100)}%</span>
              </label>
            </div>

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

            <div className="pt-3 border-t border-slate-200 space-y-2">
              <p className="font-bold text-slate-800 uppercase tracking-wider text-[10px]">
                Resolution Check
              </p>
              <p className="text-[11px] text-slate-600">
                Current: <strong>{dims.w}×{dims.h}px</strong> • Target: ~<strong>{targetWidthPx}×{targetHeightPx}px</strong> @ 300 DPI
              </p>
              <button
                type="button"
                disabled={!canUpscale || busy}
                onClick={handleUpscaleTo300Dpi}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-xl border border-indigo-200 bg-indigo-50 text-indigo-800 font-semibold hover:bg-indigo-100 disabled:opacity-45"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {canUpscale ? "Upscale to 300 DPI" : "Already High-Resolution"}
              </button>
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={() => void handleSave()}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-emerald-600 text-white font-semibold hover:bg-emerald-700 disabled:opacity-50"
            >
              <Check className="h-4 w-4" />
              {busy ? "Saving..." : `Save ${label}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
