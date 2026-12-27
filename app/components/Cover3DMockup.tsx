"use client";

import { useState } from "react";
import { Download, Image as ImageIcon, Rotate3d } from "lucide-react";
import { CoverOverlayPreview } from "./CoverOverlayPreview";
import { export3DMockupPngBlob } from "../lib/image-tools";
import { triggerBlobDownload } from "../lib/pdf-exporter";
import {
  computeWrapDimensions,
  getContrastTextColor,
  type BookProjectV2,
} from "../lib/studio-types";

interface Cover3DMockupProps {
  project: BookProjectV2;
  onExported?: (filename: string) => void;
  onOpenAPlus?: () => void;
}

export function Cover3DMockup({
  project,
  onExported,
  onOpenAPlus,
}: Cover3DMockupProps) {
  const [angleY, setAngleY] = useState(-24);
  const [exporting, setExporting] = useState(false);

  const wrap = computeWrapDimensions(project);
  const spinePx = Math.max(16, Math.min(48, Math.round(wrap.spineIn * 110)));
  const bookW = 190;
  const bookH = Math.round(bookW * (project.trimHeightIn / project.trimWidthIn));

  async function handleExportPng() {
    setExporting(true);
    try {
      const blob = await export3DMockupPngBlob(project);
      const filename = `${project.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || "book"}-3d-mockup.png`;
      triggerBlobDownload(blob, filename);
      onExported?.(filename);
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-50 via-indigo-50/40 to-slate-100 p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
          <Rotate3d className="h-4 w-4 text-indigo-600" />
          Live 3D Paperback Mockup (A+ Content Ready)
        </h3>
        <div className="flex flex-wrap gap-2">
          {onOpenAPlus && (
            <button
              type="button"
              onClick={onOpenAPlus}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
            >
              <ImageIcon className="h-3.5 w-3.5" />
              A+ Content Banners
            </button>
          )}
          <button
            type="button"
            disabled={exporting}
            onClick={() => void handleExportPng()}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            {exporting ? "Rendering PNG..." : "Export 3D PNG"}
          </button>
        </div>
      </div>

      <div
        className="flex items-center justify-center py-8 overflow-hidden"
        style={{ perspective: "1000px" }}
      >
        <div
          className="relative transition-transform duration-200"
          style={{
            width: `${bookW}px`,
            height: `${Math.min(280, bookH)}px`,
            transformStyle: "preserve-3d",
            transform: `rotateY(${angleY}deg) rotateX(6deg)`,
          }}
        >
          {/* Front Cover */}
          <div
            className="absolute inset-0 bg-white border border-slate-200 shadow-2xl overflow-hidden flex items-center justify-center"
            style={{
              transform: `translateZ(${spinePx / 2}px)`,
            }}
          >
            {project.frontCover ? (
              <img
                src={project.frontCover.dataUrl}
                alt="3D Front"
                style={{
                  transform: `translate(${project.frontTransform.offsetX}%, ${project.frontTransform.offsetY}%) scale(${project.frontTransform.scale})`,
                }}
                className={`w-full h-full ${
                  project.coverFitMode === "cover" ? "object-cover" : "object-contain"
                }`}
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-indigo-600 to-violet-600 text-white p-4 flex items-center justify-center text-center text-xs font-bold">
                {project.title}
              </div>
            )}
            <CoverOverlayPreview project={project} panel="front" />
            <div className="pointer-events-none absolute inset-y-0 left-0 w-4 bg-gradient-to-r from-black/20 to-transparent" />
          </div>

          {/* Spine */}
          <div
            className="absolute inset-y-0 flex items-center justify-center overflow-hidden"
            style={{
              width: `${spinePx}px`,
              left: `${-spinePx / 2}px`,
              backgroundColor: project.spineColorHex || "#0f172a",
              color: getContrastTextColor(project.spineColorHex || "#0f172a"),
              transform: "rotateY(-90deg)",
            }}
          >
            <span className="-rotate-90 whitespace-nowrap text-[9px] font-bold tracking-wide px-1">
              {project.spineText.slice(0, 32)}
            </span>
          </div>

          {/* Back Cover */}
          <div
            className="absolute inset-0 bg-white border border-slate-200 overflow-hidden"
            style={{
              transform: `rotateY(180deg) translateZ(${spinePx / 2}px)`,
            }}
          >
            {project.backCover && (
              <img
                src={project.backCover.dataUrl}
                alt="3D Back"
                style={{
                  transform: `translate(${project.backTransform.offsetX}%, ${project.backTransform.offsetY}%) scale(${project.backTransform.scale})`,
                }}
                className={`w-full h-full ${
                  project.coverFitMode === "cover" ? "object-cover" : "object-contain"
                }`}
              />
            )}
            <CoverOverlayPreview project={project} panel="back" />
          </div>

          {/* Paper Edge (Right) */}
          <div
            className="absolute inset-y-[2px] bg-[repeating-linear-gradient(90deg,#f8fafc,#f8fafc_1px,#e2e8f0_1px,#e2e8f0_2px)]"
            style={{
              width: `${spinePx - 2}px`,
              right: `${-(spinePx - 2) / 2}px`,
              transform: "rotateY(90deg)",
            }}
          />
        </div>
      </div>

      <label className="flex items-center gap-3 text-xs text-slate-600">
        <span className="shrink-0 font-medium">Rotate</span>
        <input
          type="range"
          min={-180}
          max={60}
          value={angleY}
          onChange={(e) => setAngleY(Number(e.target.value))}
          className="flex-1 accent-indigo-600"
        />
        <span className="w-10 text-right tabular-nums">{angleY}°</span>
      </label>
    </div>
  );
}
