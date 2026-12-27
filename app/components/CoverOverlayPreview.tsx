"use client";

import { useEffect, useState } from "react";
import { generateQrCodeDataUrl } from "../lib/qr-barcode";
import type { BookProjectV2 } from "../lib/studio-types";

interface CoverOverlayPreviewProps {
  project: BookProjectV2;
  panel: "front" | "back";
}

export function CoverOverlayPreview({
  project,
  panel,
}: CoverOverlayPreviewProps) {
  const [qrUrl, setQrUrl] = useState<string | null>(null);

  useEffect(() => {
    if (panel !== "back" || !project.qrSettings.includeOnBackCover || !project.matter.reviewUrl.trim()) {
      return;
    }
    let active = true;
    generateQrCodeDataUrl(project.matter.reviewUrl.trim(), 160).then((url) => {
      if (active) setQrUrl(url);
    });
    return () => {
      active = false;
    };
  }, [panel, project.qrSettings.includeOnBackCover, project.matter.reviewUrl]);

  if (!project.coverText.enabled && !(panel === "back" && qrUrl)) {
    return null;
  }

  if (panel === "front" && project.coverText.enabled) {
    const posClass =
      project.coverText.titlePosition === "center"
        ? "justify-center"
        : project.coverText.titlePosition === "bottom"
          ? "justify-end pb-10"
          : "justify-start pt-8";

    const badgePos =
      project.coverText.badgeCorner === "top-left"
        ? "top-3 left-3"
        : project.coverText.badgeCorner === "bottom-right"
          ? "bottom-3 right-3"
          : "top-3 right-3";

    return (
      <div className="pointer-events-none absolute inset-0 flex flex-col p-3">
        {project.coverText.textBackdrop && (
          <div
            className={`absolute inset-x-0 ${
              project.coverText.titlePosition === "bottom"
                ? "bottom-0 h-1/2 bg-gradient-to-t"
                : project.coverText.titlePosition === "center"
                  ? "inset-y-[22%] bg-slate-950/35"
                  : "top-0 h-1/2 bg-gradient-to-b"
            } from-slate-950/55 via-slate-950/25 to-transparent`}
          />
        )}
        {project.coverText.ageBadge.trim() && (
          <span
            className={`absolute z-10 ${badgePos} px-2 py-0.5 rounded bg-amber-400 text-slate-950 text-[8px] font-extrabold uppercase tracking-wide shadow`}
          >
            {project.coverText.ageBadge}
          </span>
        )}
        <div className={`relative z-10 flex-1 flex flex-col items-center text-center ${posClass}`}>
          {project.coverText.showTitle && (
            <div
              style={{
                color: project.coverText.textColorHex,
                fontSize: `${Math.round(13 * (project.coverText.titleScale || 1))}px`,
                textShadow: "0 1px 4px rgba(0,0,0,0.5)",
              }}
              className="font-extrabold leading-tight px-2"
            >
              {project.title}
            </div>
          )}
          {project.coverText.showSubtitle && project.subtitle && (
            <div
              style={{
                color: project.coverText.textColorHex,
                textShadow: "0 1px 3px rgba(0,0,0,0.45)",
              }}
              className="text-[8px] mt-1 px-3 opacity-95 leading-snug"
            >
              {project.subtitle}
            </div>
          )}
        </div>
        {project.coverText.showAuthor && (
          <div
            style={{
              color: project.coverText.textColorHex,
              textShadow: "0 1px 3px rgba(0,0,0,0.5)",
            }}
            className="text-center text-[8px] font-bold tracking-wide"
          >
            {project.author}
          </div>
        )}
      </div>
    );
  }

  // Back panel WYSIWYG overlay
  const sampleCount = Math.max(0, Math.min(4, project.coverText.backSampleCount || 0));
  const samples = project.pages.filter((p) => p.approved).slice(0, sampleCount);

  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-start p-4 text-center">
      {project.coverText.enabled && project.coverText.textBackdrop && project.coverText.backBlurb.trim() && (
        <div className="absolute inset-x-0 top-0 h-[44%] bg-gradient-to-b from-slate-950/55 via-slate-950/25 to-transparent" />
      )}
      {project.coverText.enabled && project.coverText.backBlurb.trim() && (
        <p
          style={{
            color: project.coverText.textColorHex,
            textShadow: "0 1px 3px rgba(0,0,0,0.45)",
          }}
          className="relative z-10 text-[8px] leading-snug max-w-[90%] mt-2"
        >
          {project.coverText.backBlurb}
        </p>
      )}
      {project.coverText.enabled && samples.length > 0 && (
        <div className="mt-3 w-full flex flex-col items-center gap-1">
          <span
            style={{ color: project.coverText.textColorHex }}
            className="text-[7px] font-bold uppercase tracking-wider"
          >
            {project.coverText.backSampleLabel || "Look Inside!"}
          </span>
          <div className="grid grid-cols-2 gap-1.5 max-w-[72%]">
            {samples.map((s) => (
              <div key={s.id} className="bg-white p-0.5 border border-slate-400 shadow-xs aspect-[3/4] w-9 overflow-hidden">
                <img src={s.dataUrl} alt={s.name} className="w-full h-full object-contain" />
              </div>
            ))}
          </div>
        </div>
      )}
      {project.qrSettings.includeOnBackCover && project.matter.reviewUrl.trim() && qrUrl && (
        <div className="absolute left-3 bottom-3 bg-white p-0.5 border border-slate-300 shadow">
          <img src={qrUrl} alt="Review QR" className="h-9 w-9" />
        </div>
      )}
    </div>
  );
}
