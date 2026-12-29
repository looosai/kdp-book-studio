import JSZip from "jszip";
import {
  PDFDocument,
  StandardFonts,
  clip,
  degrees,
  endPath,
  popGraphicsState,
  pushGraphicsState,
  rectangle,
  rgb,
  type PDFFont,
  type PDFImage,
  type PDFPage,
} from "pdf-lib";
import { processLineArtDataUrl } from "./image-tools";
import { KDP_BARCODE_ZONE, buildKdpUploadSheetText } from "./kdp-math";
import {
  encodeEan13Bits,
  formatIsbnDisplay,
  generateQrCodeDataUrl,
  normalizeIsbn13,
} from "./qr-barcode";
import {
  computeWrapDimensions,
  getContrastTextColor,
  type BookAsset,
  type BookProjectV2,
  type CoverPanelTransform,
} from "./studio-types";

export interface InteriorPdfResult {
  bytes: Uint8Array;
  pageCount: number;
}

export type CoverExportMode = "upload" | "proof";
export type ProgressCallback = (done: number, total: number, label: string) => void;

const PT_PER_INCH = 72;

function dataUrlToBytes(dataUrl: string): Uint8Array {
  const commaIdx = dataUrl.indexOf(",");
  const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function hexToRgb(hex: string) {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return rgb(0.06, 0.09, 0.16);
  const r = Number.parseInt(clean.slice(0, 2), 16) / 255;
  const g = Number.parseInt(clean.slice(2, 4), 16) / 255;
  const b = Number.parseInt(clean.slice(4, 6), 16) / 255;
  if ([r, g, b].some((v) => Number.isNaN(v))) return rgb(0.06, 0.09, 0.16);
  return rgb(r, g, b);
}

async function embedDataUrl(
  pdf: PDFDocument,
  dataUrl: string,
  mimeType: "image/png" | "image/jpeg"
): Promise<PDFImage> {
  const bytes = dataUrlToBytes(dataUrl);
  if (mimeType === "image/png" || dataUrl.startsWith("data:image/png")) {
    return pdf.embedPng(bytes);
  }
  return pdf.embedJpg(bytes);
}

/**
 * Re-encodes a cover PNG/JPEG data URL to high-quality JPEG (default 92%) in browser
 * environments so KDP wrap PDFs shrink from ~18 MB to ~1–2 MB with no visible print loss.
 */
async function reencodeCoverDataUrl(
  dataUrl: string,
  mimeType: "image/png" | "image/jpeg",
  useJpeg92: boolean
): Promise<{ dataUrl: string; mimeType: "image/png" | "image/jpeg" }> {
  if (
    !useJpeg92 ||
    typeof document === "undefined" ||
    typeof Image === "undefined"
  ) {
    return { dataUrl, mimeType };
  }
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Cover decode failed"));
      el.src = dataUrl;
    });
    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth || 1000;
    canvas.height = img.naturalHeight || 1300;
    const ctx = canvas.getContext("2d");
    if (!ctx) return { dataUrl, mimeType };
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0);
    return {
      dataUrl: canvas.toDataURL("image/jpeg", 0.92),
      mimeType: "image/jpeg",
    };
  } catch {
    return { dataUrl, mimeType };
  }
}

function fitRect(
  boxW: number,
  boxH: number,
  imgW: number,
  imgH: number,
  mode: "contain" | "cover",
  transform?: CoverPanelTransform
): { x: number; y: number; width: number; height: number } {
  if (imgW <= 0 || imgH <= 0) {
    return { x: 0, y: 0, width: boxW, height: boxH };
  }
  const baseScale =
    mode === "cover"
      ? Math.max(boxW / imgW, boxH / imgH)
      : Math.min(boxW / imgW, boxH / imgH);
  const zoom = transform ? Math.max(0.5, Math.min(3, transform.scale || 1)) : 1;
  const width = imgW * baseScale * zoom;
  const height = imgH * baseScale * zoom;
  const dx = transform ? (transform.offsetX / 100) * boxW : 0;
  const dy = transform ? (-transform.offsetY / 100) * boxH : 0;
  return {
    x: (boxW - width) / 2 + dx,
    y: (boxH - height) / 2 + dy,
    width,
    height,
  };
}

function wrapTextLines(text: string, maxChars: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length > maxChars && current) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }
  if (current) lines.push(current);
  return lines;
}

async function addBelongsToPage(
  pdf: PDFDocument,
  project: BookProjectV2,
  pageW: number,
  pageH: number
) {
  const page = pdf.addPage([pageW, pageH]);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const reg = await pdf.embedFont(StandardFonts.Helvetica);

  const margin = 0.7 * PT_PER_INCH;
  page.drawRectangle({
    x: margin,
    y: margin,
    width: pageW - margin * 2,
    height: pageH - margin * 2,
    borderColor: rgb(0.15, 0.15, 0.18),
    borderWidth: 2,
  });

  const heading = "This Book Belongs To";
  const hw = bold.widthOfTextAtSize(heading, 28);
  page.drawText(heading, {
    x: (pageW - hw) / 2,
    y: pageH * 0.62,
    size: 28,
    font: bold,
    color: rgb(0.1, 0.1, 0.14),
  });

  const lineW = pageW * 0.56;
  page.drawLine({
    start: { x: (pageW - lineW) / 2, y: pageH * 0.5 },
    end: { x: (pageW + lineW) / 2, y: pageH * 0.5 },
    thickness: 1.5,
    color: rgb(0.2, 0.2, 0.25),
  });

  const sub = project.title.slice(0, 60);
  const sw = reg.widthOfTextAtSize(sub, 13);
  page.drawText(sub, {
    x: (pageW - sw) / 2,
    y: pageH * 0.34,
    size: 13,
    font: reg,
    color: rgb(0.35, 0.35, 0.4),
  });
}

async function addCopyrightPage(
  pdf: PDFDocument,
  project: BookProjectV2,
  pageW: number,
  pageH: number
) {
  const page = pdf.addPage([pageW, pageH]);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const reg = await pdf.embedFont(StandardFonts.Helvetica);

  const lines = [
    project.title,
    project.subtitle || "",
    "",
    `Copyright © ${project.matter.copyrightYear || new Date().getFullYear()} ${project.matter.imprintName || project.author}`,
    "All rights reserved.",
    "",
    "No part of this publication may be reproduced, distributed, or",
    "transmitted in any form without the prior written permission",
    "of the publisher, except for personal, non-commercial use.",
    "",
    project.language ? `Language: ${project.language}` : "",
    project.ageRange ? `Recommended Age: ${project.ageRange}` : "",
  ].filter((l, i, arr) => l !== "" || (i > 0 && arr[i - 1] !== ""));

  let y = pageH * 0.34;
  for (let i = 0; i < lines.length; i += 1) {
    const text = lines[i];
    const font = i === 0 ? bold : reg;
    const size = i === 0 ? 12 : 9.5;
    if (text) {
      const tw = font.widthOfTextAtSize(text, size);
      page.drawText(text, {
        x: Math.max(48, (pageW - tw) / 2),
        y,
        size,
        font,
        color: rgb(0.25, 0.25, 0.28),
      });
    }
    y -= i === 0 ? 18 : 14;
  }
}

async function addColorTestPage(
  pdf: PDFDocument,
  pageW: number,
  pageH: number
) {
  const page = pdf.addPage([pageW, pageH]);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const reg = await pdf.embedFont(StandardFonts.Helvetica);

  const heading = "Color Test Page";
  const hw = bold.widthOfTextAtSize(heading, 24);
  page.drawText(heading, {
    x: (pageW - hw) / 2,
    y: pageH - 1.0 * PT_PER_INCH,
    size: 24,
    font: bold,
    color: rgb(0.1, 0.1, 0.12),
  });

  const tip = "Try your markers, crayons, and pencils here before coloring!";
  const tw = reg.widthOfTextAtSize(tip, 11);
  page.drawText(tip, {
    x: (pageW - tw) / 2,
    y: pageH - 1.32 * PT_PER_INCH,
    size: 11,
    font: reg,
    color: rgb(0.35, 0.35, 0.4),
  });

  const cols = 3;
  const rows = 4;
  const padX = 0.75 * PT_PER_INCH;
  const topY = pageH - 1.8 * PT_PER_INCH;
  const botY = 0.85 * PT_PER_INCH;
  const gap = 18;
  const cellW = (pageW - padX * 2 - gap * (cols - 1)) / cols;
  const cellH = (topY - botY - gap * (rows - 1)) / rows;

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const x = padX + c * (cellW + gap);
      const y = topY - (r + 1) * cellH - r * gap;
      page.drawRectangle({
        x,
        y,
        width: cellW,
        height: cellH,
        borderColor: rgb(0.15, 0.15, 0.18),
        borderWidth: 1.5,
      });
      page.drawLine({
        start: { x: x + 10, y: y + 18 },
        end: { x: x + cellW - 10, y: y + 18 },
        thickness: 0.75,
        color: rgb(0.6, 0.6, 0.65),
      });
    }
  }
}

async function addThankYouPage(
  pdf: PDFDocument,
  project: BookProjectV2,
  pageW: number,
  pageH: number
) {
  const page = pdf.addPage([pageW, pageH]);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const reg = await pdf.embedFont(StandardFonts.Helvetica);

  const heading = "Thank You!";
  const hw = bold.widthOfTextAtSize(heading, 28);
  page.drawText(heading, {
    x: (pageW - hw) / 2,
    y: pageH * 0.62,
    size: 28,
    font: bold,
    color: rgb(0.1, 0.1, 0.14),
  });

  const bodyLines = wrapTextLines(
    project.matter.thankYouNote ||
      "Thank you for coloring with us! We hope these pages brought joy and creativity.",
    48
  );
  let y = pageH * 0.54;
  for (const line of bodyLines) {
    const lw = reg.widthOfTextAtSize(line, 12.5);
    page.drawText(line, {
      x: (pageW - lw) / 2,
      y,
      size: 12.5,
      font: reg,
      color: rgb(0.28, 0.28, 0.34),
    });
    y -= 20;
  }

  if (project.matter.reviewUrl.trim()) {
    const label = project.qrSettings?.label?.trim() || "Share a quick review:";
    const l1 = bold.widthOfTextAtSize(label, 11);
    page.drawText(label, {
      x: (pageW - l1) / 2,
      y: y - 24,
      size: 11,
      font: bold,
      color: rgb(0.15, 0.15, 0.2),
    });

    if (project.qrSettings?.includeOnThankYou !== false) {
      const qrDataUrl = await generateQrCodeDataUrl(project.matter.reviewUrl.trim(), 512);
      if (qrDataUrl) {
        const qrImg = await embedDataUrl(pdf, qrDataUrl, "image/png");
        const qrSize = 110;
        page.drawImage(qrImg, {
          x: (pageW - qrSize) / 2,
          y: y - 146,
          width: qrSize,
          height: qrSize,
        });
        const url = project.matter.reviewUrl.trim().slice(0, 72);
        const l2 = reg.widthOfTextAtSize(url, 9.5);
        page.drawText(url, {
          x: (pageW - l2) / 2,
          y: y - 162,
          size: 9.5,
          font: reg,
          color: rgb(0.3, 0.3, 0.45),
        });
        return;
      }
    }

    const url = project.matter.reviewUrl.trim().slice(0, 80);
    const l2 = reg.widthOfTextAtSize(url, 10);
    page.drawText(url, {
      x: (pageW - l2) / 2,
      y: y - 40,
      size: 10,
      font: reg,
      color: rgb(0.3, 0.3, 0.45),
    });
  }
}

function addReverseBackingPage(
  pdf: PDFDocument,
  project: BookProjectV2,
  pageW: number,
  pageH: number,
  noteFont?: PDFFont
) {
  const page = pdf.addPage([pageW, pageH]);
  const style = project.blankBackStyle || "plain";
  if (style === "plain") return;

  if (style === "dark") {
    page.drawRectangle({
      x: 0,
      y: 0,
      width: pageW,
      height: pageH,
      color: rgb(0.88, 0.89, 0.91),
    });
    if (noteFont) {
      const note = "Backing page to help reduce marker bleed-through";
      const nw = noteFont.widthOfTextAtSize(note, 8.5);
      page.drawText(note, {
        x: Math.max(24, (pageW - nw) / 2),
        y: pageH * 0.5,
        size: 8.5,
        font: noteFont,
        color: rgb(0.45, 0.47, 0.52),
      });
    }
    return;
  }

  if (style === "note" && noteFont) {
    const note = "Blank reverse page to help prevent marker bleed-through";
    const nw = noteFont.widthOfTextAtSize(note, 8);
    page.drawText(note, {
      x: Math.max(24, (pageW - nw) / 2),
      y: 0.55 * PT_PER_INCH,
      size: 8,
      font: noteFont,
      color: rgb(0.62, 0.64, 0.68),
    });
  }
}

function yieldToUi(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

function stampPdfMetadata(pdf: PDFDocument, project: BookProjectV2, suffix: string) {
  pdf.setTitle(`${project.title}${suffix ? ` — ${suffix}` : ""}`);
  pdf.setAuthor(project.author || "KDP Book Studio");
  if (project.subtitle) pdf.setSubject(project.subtitle);
  const kws = (project.listing?.keywords || []).filter(Boolean);
  if (kws.length > 0) pdf.setKeywords(kws);
  pdf.setCreator("KDP Book Studio v6");
  pdf.setProducer("KDP Book Studio (pdf-lib)");
}

export async function buildInteriorPdfBytes(
  project: BookProjectV2,
  options?: {
    imagesOnly?: boolean;
    onProgress?: ProgressCallback;
    signal?: AbortSignal;
  }
): Promise<InteriorPdfResult> {
  const imagesOnly = options?.imagesOnly ?? false;
  const onProgress = options?.onProgress;
  const signal = options?.signal;
  const pagesToRender = project.pages.filter((p) => p.approved);
  if (pagesToRender.length === 0) {
    throw new Error(
      "Approve at least one illustration before exporting the interior PDF."
    );
  }

  const pdf = await PDFDocument.create();
  stampPdfMetadata(pdf, project, "Interior");
  const bleedIn = project.fullBleedArt ? Math.max(0, project.bleedIn || 0) : 0;
  const pageW = (project.trimWidthIn + bleedIn * 2) * PT_PER_INCH;
  const pageH = (project.trimHeightIn + bleedIn * 2) * PT_PER_INCH;
  const marginPt = project.fullBleedArt ? 0 : 0.5 * PT_PER_INCH;

  const totalSteps =
    pagesToRender.length +
    (imagesOnly ? 0 : 4);
  let step = 0;

  const reverseNoteFont =
    project.includeBlankBacks && project.blankBackStyle && project.blankBackStyle !== "plain"
      ? await pdf.embedFont(StandardFonts.Helvetica)
      : undefined;
  const captionFont = project.stampPageCaptions
    ? await pdf.embedFont(StandardFonts.HelveticaBold)
    : undefined;

  if (!imagesOnly && project.matter?.includeBelongsTo) {
    onProgress?.(++step, totalSteps, "Adding 'This Book Belongs To' page...");
    await addBelongsToPage(pdf, project, pageW, pageH);
    if (project.includeBlankBacks) {
      addReverseBackingPage(pdf, project, pageW, pageH, reverseNoteFont);
    }
  }

  if (!imagesOnly && project.matter?.includeCopyright) {
    onProgress?.(++step, totalSteps, "Adding copyright page...");
    await addCopyrightPage(pdf, project, pageW, pageH);
  }

  if (!imagesOnly && project.matter?.includeColorTest) {
    onProgress?.(++step, totalSteps, "Adding color test swatch page...");
    await addColorTestPage(pdf, pageW, pageH);
    if (project.includeBlankBacks) {
      addReverseBackingPage(pdf, project, pageW, pageH, reverseNoteFont);
    }
  }

  for (let i = 0; i < pagesToRender.length; i += 1) {
    if (signal?.aborted) {
      throw new Error("Export canceled.");
    }
    const asset: BookAsset = pagesToRender[i];
    onProgress?.(
      ++step,
      totalSteps,
      `Rendering page ${i + 1} of ${pagesToRender.length}...`
    );
    await yieldToUi();

    const processedUrl =
      project.cleanup?.enabled ||
      project.cleanup?.removeCornerWatermark ||
      (project.cleanup?.borderStyle && project.cleanup.borderStyle !== "none")
        ? await processLineArtDataUrl(asset.dataUrl, project.cleanup)
        : asset.dataUrl;

    const page: PDFPage = pdf.addPage([pageW, pageH]);
    const embedded = await embedDataUrl(pdf, processedUrl, asset.mimeType);
    const boxW = Math.max(1, pageW - marginPt * 2);
    const captionText = project.stampPageCaptions ? (asset.caption || "").trim() : "";
    const captionSpace = captionText ? 26 : 0;
    const boxH = Math.max(1, pageH - marginPt * 2 - captionSpace);
    const rect = fitRect(boxW, boxH, embedded.width, embedded.height, "contain");

    page.drawImage(embedded, {
      x: marginPt + rect.x,
      y: marginPt + captionSpace + rect.y,
      width: rect.width,
      height: rect.height,
    });

    if (captionText && captionFont) {
      const label = captionText.toUpperCase().slice(0, 42);
      const size = 13;
      const lw = captionFont.widthOfTextAtSize(label, size);
      page.drawText(label, {
        x: Math.max(marginPt, (pageW - lw) / 2),
        y: Math.max(18, marginPt + 6),
        size,
        font: captionFont,
        color: rgb(0.08, 0.08, 0.1),
      });
    }

    if (project.includeBlankBacks) {
      addReverseBackingPage(pdf, project, pageW, pageH, reverseNoteFont);
    }
  }

  if (!imagesOnly && project.matter?.includeThankYou) {
    onProgress?.(++step, totalSteps, "Adding Thank You page...");
    await addThankYouPage(pdf, project, pageW, pageH);
  }

  if (project.autoPadEvenPages && pdf.getPageCount() % 2 !== 0) {
    pdf.addPage([pageW, pageH]);
  }

  onProgress?.(totalSteps, totalSteps, "Finalizing PDF file...");
  const bytes = await pdf.save();
  return { bytes, pageCount: pdf.getPageCount() };
}

export async function buildWrapCoverPdfBytes(
  project: BookProjectV2,
  mode: CoverExportMode = "upload",
  onProgress?: ProgressCallback
): Promise<Uint8Array> {
  onProgress?.(1, 3, "Preparing wrap canvas...");
  const wrap = computeWrapDimensions(project);
  const wrapW = wrap.widthIn * PT_PER_INCH;
  const wrapH = wrap.heightIn * PT_PER_INCH;

  const pdf = await PDFDocument.create();
  stampPdfMetadata(pdf, project, mode === "proof" ? "Cover Proof" : "Full-Wrap Cover");
  const page = pdf.addPage([wrapW, wrapH]);

  const bleedPt = wrap.bleedIn * PT_PER_INCH;
  const trimW = project.trimWidthIn * PT_PER_INCH;
  const trimH = project.trimHeightIn * PT_PER_INCH;
  const spineW = wrap.spineIn * PT_PER_INCH;

  const backBoxX = bleedPt;
  const spineBoxX = bleedPt + trimW;
  const frontBoxX = bleedPt + trimW + spineW;
  const backPanelW = bleedPt + trimW;
  const frontPanelW = bleedPt + trimW;

  const useJpeg92 = (project.coverPdfQuality || "jpeg92") !== "png";

  // Back cover extends across left, top, and bottom bleed edges and is clipped at the spine
  if (project.backCover) {
    onProgress?.(1, 3, "Embedding back cover (full bleed)...");
    const preparedBack = await reencodeCoverDataUrl(
      project.backCover.dataUrl,
      project.backCover.mimeType,
      useJpeg92
    );
    const backImg = await embedDataUrl(
      pdf,
      preparedBack.dataUrl,
      preparedBack.mimeType
    );
    const rect = fitRect(
      backPanelW,
      wrapH,
      backImg.width,
      backImg.height,
      project.coverFitMode,
      project.backTransform
    );
    page.pushOperators(
      pushGraphicsState(),
      rectangle(0, 0, backPanelW, wrapH),
      clip(),
      endPath()
    );
    page.drawImage(backImg, {
      x: rect.x,
      y: rect.y,
      width: rect.width,
      height: rect.height,
    });
    page.pushOperators(popGraphicsState());
  }

  // Front cover extends across right, top, and bottom bleed edges and is clipped at the spine
  if (project.frontCover) {
    onProgress?.(2, 3, "Embedding front cover (full bleed)...");
    const preparedFront = await reencodeCoverDataUrl(
      project.frontCover.dataUrl,
      project.frontCover.mimeType,
      useJpeg92
    );
    const frontImg = await embedDataUrl(
      pdf,
      preparedFront.dataUrl,
      preparedFront.mimeType
    );
    const rect = fitRect(
      frontPanelW,
      wrapH,
      frontImg.width,
      frontImg.height,
      project.coverFitMode,
      project.frontTransform
    );
    page.pushOperators(
      pushGraphicsState(),
      rectangle(frontBoxX, 0, frontPanelW, wrapH),
      clip(),
      endPath()
    );
    page.drawImage(frontImg, {
      x: frontBoxX + rect.x,
      y: rect.y,
      width: rect.width,
      height: rect.height,
    });
    page.pushOperators(popGraphicsState());
  }

  // Spine spans the entire wrap height (including top/bottom bleed) with 0.5pt seam overlap
  if (spineW > 0) {
    page.drawRectangle({
      x: spineBoxX - 0.5,
      y: 0,
      width: spineW + 1,
      height: wrapH,
      color: hexToRgb(project.spineColorHex || "#0f172a"),
    });

    const text = (project.spineText || "").trim();
    if (project.drawSpineText && wrap.spineEligibleForText && text) {
      const font = await pdf.embedFont(StandardFonts.HelveticaBold);
      const fontSize = Math.max(6, Math.min(11, spineW * 0.65));
      const spineTextRgb = hexToRgb(
        getContrastTextColor(project.spineColorHex || "#0f172a")
      );
      page.drawText(text.slice(0, 80), {
        x: spineBoxX + spineW / 2 + fontSize * 0.35,
        y: bleedPt + trimH * 0.18,
        size: fontSize,
        font,
        color: spineTextRgb,
        rotate: degrees(90),
      });
    }
  }

  // Optional KDP-ready typography & badge overlays baked cleanly onto front/back panels
  if (project.coverText?.enabled) {
    const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
    const reg = await pdf.embedFont(StandardFonts.Helvetica);
    const textCol = hexToRgb(project.coverText.textColorHex || "#ffffff");

    if (project.coverText.textBackdrop) {
      if (project.coverText.showTitle && project.title.trim()) {
        const bandY =
          project.coverText.titlePosition === "center"
            ? bleedPt + trimH * 0.34
            : project.coverText.titlePosition === "bottom"
              ? bleedPt + trimH * 0.08
              : bleedPt + trimH * 0.62;
        page.drawRectangle({
          x: frontBoxX,
          y: bandY,
          width: trimW,
          height: trimH * 0.32,
          color: rgb(0.06, 0.09, 0.16),
          opacity: 0.42,
        });
      }
      if (project.coverText.backBlurb.trim()) {
        page.drawRectangle({
          x: backBoxX,
          y: bleedPt + trimH * 0.6,
          width: trimW,
          height: trimH * 0.32,
          color: rgb(0.06, 0.09, 0.16),
          opacity: 0.42,
        });
      }
    }

    if (project.coverText.showTitle && project.title.trim()) {
      const scale = Math.max(0.7, Math.min(1.4, project.coverText.titleScale || 1));
      const size = Math.round(28 * scale);
      const lineStep = Math.round(size * 1.22);
      const titleLines = wrapTextLines(project.title.trim(), 24).slice(0, 3);
      let ty =
        project.coverText.titlePosition === "center"
          ? bleedPt + trimH * 0.54
          : project.coverText.titlePosition === "bottom"
            ? bleedPt + trimH * 0.28
            : bleedPt + trimH * 0.82;
      for (const line of titleLines) {
        const lw = bold.widthOfTextAtSize(line, size);
        // Subtle shadow for legibility
        page.drawText(line, {
          x: frontBoxX + (trimW - lw) / 2 + 1.5,
          y: ty - 1.5,
          size,
          font: bold,
          color: rgb(0, 0, 0),
          opacity: 0.45,
        });
        page.drawText(line, {
          x: frontBoxX + (trimW - lw) / 2,
          y: ty,
          size,
          font: bold,
          color: textCol,
        });
        ty -= lineStep;
      }
      if (project.coverText.showSubtitle && project.subtitle.trim()) {
        const subLines = wrapTextLines(project.subtitle.trim(), 38).slice(0, 2);
        for (const sLine of subLines) {
          const sw = reg.widthOfTextAtSize(sLine, 13);
          page.drawText(sLine, {
            x: frontBoxX + (trimW - sw) / 2,
            y: ty + 6,
            size: 13,
            font: reg,
            color: textCol,
          });
          ty -= 17;
        }
      }
    }

    if (project.coverText.ageBadge.trim()) {
      const badgeText = project.coverText.ageBadge.trim().toUpperCase().slice(0, 16);
      const bw = bold.widthOfTextAtSize(badgeText, 11) + 22;
      const bh = 24;
      const bx =
        project.coverText.badgeCorner === "top-left"
          ? frontBoxX + 28
          : frontBoxX + trimW - bw - 28;
      const by =
        project.coverText.badgeCorner === "bottom-right"
          ? bleedPt + 28
          : bleedPt + trimH - bh - 28;
      page.drawRectangle({
        x: bx,
        y: by,
        width: bw,
        height: bh,
        color: rgb(0.96, 0.62, 0.04),
      });
      page.drawText(badgeText, {
        x: bx + 11,
        y: by + 8,
        size: 11,
        font: bold,
        color: rgb(0.08, 0.08, 0.1),
      });
    }

    if (project.coverText.showAuthor && project.author.trim()) {
      const authorLine = project.author.trim().slice(0, 48);
      const aw = bold.widthOfTextAtSize(authorLine, 13);
      page.drawText(authorLine, {
        x: frontBoxX + (trimW - aw) / 2,
        y: bleedPt + 38,
        size: 13,
        font: bold,
        color: textCol,
      });
    }

    if (project.coverText.backBlurb.trim()) {
      const blurbLines = wrapTextLines(project.coverText.backBlurb.trim(), 46).slice(0, 7);
      let by = bleedPt + trimH * 0.8;
      for (const bl of blurbLines) {
        const bw = reg.widthOfTextAtSize(bl, 12.5);
        page.drawText(bl, {
          x: backBoxX + (trimW - bw) / 2,
          y: by,
          size: 12.5,
          font: reg,
          color: textCol,
        });
        by -= 18;
      }
    }

    // Back-cover "Look Inside" sample interior thumbnails
    const sampleCount = Math.max(0, Math.min(4, project.coverText.backSampleCount || 0));
    if (sampleCount > 0) {
      const samplePages = project.pages.filter((p) => p.approved).slice(0, sampleCount);
      if (samplePages.length > 0) {
        const label = project.coverText.backSampleLabel || "Look Inside!";
        const lw = bold.widthOfTextAtSize(label, 12);
        const gridTop = bleedPt + trimH * 0.56;
        page.drawText(label, {
          x: backBoxX + (trimW - lw) / 2,
          y: gridTop + 14,
          size: 12,
          font: bold,
          color: textCol,
        });
        const cols = samplePages.length <= 2 ? samplePages.length : 2;
        const rows = Math.ceil(samplePages.length / cols);
        const gap = 14;
        const cellW = Math.min(132, (trimW - 96 - gap * (cols - 1)) / cols);
        const cellH = Math.min(148, cellW * (project.trimHeightIn / project.trimWidthIn));
        const totalGridW = cols * cellW + (cols - 1) * gap;
        const gx0 = backBoxX + (trimW - totalGridW) / 2;

        for (let i = 0; i < samplePages.length; i += 1) {
          const col = i % cols;
          const row = Math.floor(i / cols);
          const x = gx0 + col * (cellW + gap);
          const y = gridTop - (row + 1) * cellH - row * gap;
          page.drawRectangle({
            x: x - 3,
            y: y - 3,
            width: cellW + 6,
            height: cellH + 6,
            color: rgb(1, 1, 1),
            borderColor: rgb(0.2, 0.2, 0.25),
            borderWidth: 1,
          });
          const emb = await embedDataUrl(pdf, samplePages[i].dataUrl, samplePages[i].mimeType);
          const r = fitRect(cellW, cellH, emb.width, emb.height, "contain");
          page.drawImage(emb, { x: x + r.x, y: y + r.y, width: r.width, height: r.height });
        }
        // Keep clear note when rows=2 so nothing overlaps barcode box
        void rows;
      }
    }
  }

  // Optional QR code on Back Cover bottom-left
  if (project.qrSettings?.includeOnBackCover && project.matter.reviewUrl.trim()) {
    const qrDataUrl = await generateQrCodeDataUrl(project.matter.reviewUrl.trim(), 512);
    if (qrDataUrl) {
      const qrImg = await embedDataUrl(pdf, qrDataUrl, "image/png");
      const qrSize = 0.85 * PT_PER_INCH;
      const qx = backBoxX + 0.35 * PT_PER_INCH;
      const qy = bleedPt + 0.35 * PT_PER_INCH;
      page.drawRectangle({
        x: qx - 4,
        y: qy - 4,
        width: qrSize + 8,
        height: qrSize + 8,
        color: rgb(1, 1, 1),
      });
      page.drawImage(qrImg, { x: qx, y: qy, width: qrSize, height: qrSize });
    }
  }

  // Custom Vector EAN-13 ISBN Barcode inside KDP barcode box (upload & proof modes)
  if (project.customIsbn?.enabled && project.customIsbn.isbn13.trim()) {
    const encoded = encodeEan13Bits(project.customIsbn.isbn13);
    if (encoded) {
      const digits = normalizeIsbn13(project.customIsbn.isbn13);
      const bcW = KDP_BARCODE_ZONE.widthIn * PT_PER_INCH;
      const bcH = KDP_BARCODE_ZONE.heightIn * PT_PER_INCH;
      const bcX = backBoxX + trimW - KDP_BARCODE_ZONE.offsetRightIn * PT_PER_INCH - bcW;
      const bcY = bleedPt + KDP_BARCODE_ZONE.offsetBottomIn * PT_PER_INCH;
      const font = await pdf.embedFont(StandardFonts.CourierBold);

      page.drawRectangle({
        x: bcX,
        y: bcY,
        width: bcW,
        height: bcH,
        color: rgb(1, 1, 1),
      });

      const headerText = `ISBN ${formatIsbnDisplay(digits)}`;
      const hw = font.widthOfTextAtSize(headerText, 7.5);
      page.drawText(headerText, {
        x: bcX + (bcW - hw) / 2,
        y: bcY + bcH - 13,
        size: 7.5,
        font,
        color: rgb(0, 0, 0),
      });

      const quietL = 14;
      const quietR = 8;
      const modW = (bcW - quietL - quietR) / encoded.bits.length;
      const barY = bcY + 18;
      const barH = bcH - 36;
      for (let i = 0; i < encoded.bits.length; i += 1) {
        if (encoded.bits[i] === "1") {
          const isG = encoded.isGuard[i];
          page.drawRectangle({
            x: bcX + quietL + i * modW,
            y: isG ? barY - 6 : barY,
            width: modW + 0.05,
            height: isG ? barH + 6 : barH,
            color: rgb(0, 0, 0),
          });
        }
      }

      page.drawText(`${digits[0]}  ${digits.slice(1, 7)}  ${digits.slice(7, 13)}`, {
        x: bcX + 8,
        y: bcY + 6,
        size: 8.5,
        font,
        color: rgb(0, 0, 0),
      });
    }
  }

  if (mode === "proof") {
    const guideColor = rgb(0.31, 0.27, 0.9);
    const safeColor = rgb(0.06, 0.65, 0.45);
    const barcodeColor = rgb(0.88, 0.2, 0.32);
    const font = await pdf.embedFont(StandardFonts.HelveticaBold);

    // Outer trim rectangle
    page.drawRectangle({
      x: bleedPt,
      y: bleedPt,
      width: trimW * 2 + spineW,
      height: trimH,
      borderColor: guideColor,
      borderWidth: 1,
    });
    // Spine creases
    page.drawLine({
      start: { x: spineBoxX, y: 0 },
      end: { x: spineBoxX, y: wrapH },
      color: guideColor,
      thickness: 0.75,
    });
    page.drawLine({
      start: { x: frontBoxX, y: 0 },
      end: { x: frontBoxX, y: wrapH },
      color: guideColor,
      thickness: 0.75,
    });
    // 0.25" safe margin guides on front & back
    const safePt = 0.25 * PT_PER_INCH;
    page.drawRectangle({
      x: backBoxX + safePt,
      y: bleedPt + safePt,
      width: trimW - safePt * 2,
      height: trimH - safePt * 2,
      borderColor: safeColor,
      borderWidth: 0.75,
    });
    page.drawRectangle({
      x: frontBoxX + safePt,
      y: bleedPt + safePt,
      width: trimW - safePt * 2,
      height: trimH - safePt * 2,
      borderColor: safeColor,
      borderWidth: 0.75,
    });
    // Exact KDP ISBN Barcode reserve box (bottom-right of back cover)
    const bcW = KDP_BARCODE_ZONE.widthIn * PT_PER_INCH;
    const bcH = KDP_BARCODE_ZONE.heightIn * PT_PER_INCH;
    const bcX = backBoxX + trimW - (KDP_BARCODE_ZONE.offsetRightIn * PT_PER_INCH) - bcW;
    const bcY = bleedPt + KDP_BARCODE_ZONE.offsetBottomIn * PT_PER_INCH;
    page.drawRectangle({
      x: bcX,
      y: bcY,
      width: bcW,
      height: bcH,
      color: rgb(1, 0.96, 0.96),
      borderColor: barcodeColor,
      borderWidth: 1.25,
      opacity: 0.88,
    });
    page.drawText("KDP ISBN BARCODE ZONE", {
      x: bcX + 10,
      y: bcY + bcH / 2 - 4,
      size: 8.5,
      font,
      color: barcodeColor,
    });
  }

  onProgress?.(3, 3, "Finalizing wrap cover PDF...");
  return pdf.save();
}

export async function buildBackupZipBlob(
  project: BookProjectV2,
  onProgress?: ProgressCallback
): Promise<Blob> {
  const zip = new JSZip();
  const folder = zip.folder("illustrations") ?? zip;

  const manifest = {
    projectId: project.id,
    title: project.title,
    subtitle: project.subtitle,
    author: project.author,
    trimIn: { width: project.trimWidthIn, height: project.trimHeightIn },
    paperStock: project.paperStock,
    bleedIn: project.bleedIn,
    includeBlankBacks: project.includeBlankBacks,
    blankBackStyle: project.blankBackStyle || "plain",
    fullBleedArt: project.fullBleedArt,
    spineColorHex: project.spineColorHex,
    cleanup: project.cleanup,
    matter: project.matter,
    aiDisclosureNotes: project.aiDisclosureNotes,
    exportedAt: new Date().toISOString(),
    pages: project.pages.map((p, idx) => ({
      page: idx + 1,
      filename: `page-${String(idx + 1).padStart(2, "0")}.${
        p.mimeType === "image/png" ? "png" : "jpg"
      }`,
      approved: p.approved,
      widthPx: p.widthPx,
      heightPx: p.heightPx,
      hash: p.hash,
      dHash: p.dHash,
      aiDisclosed: p.aiDisclosed,
      promptNote: p.promptNote,
    })),
  };

  zip.file("manifest.json", JSON.stringify(manifest, null, 2));
  zip.file("listing-seo.json", JSON.stringify(project.listing, null, 2));
  zip.file("kdp-upload-sheet.txt", buildKdpUploadSheetText(project));

  const total = Math.max(1, project.pages.length);
  project.pages.forEach((p, idx) => {
    onProgress?.(idx + 1, total, `Packing illustration ${idx + 1}/${total}...`);
    const ext = p.mimeType === "image/png" ? "png" : "jpg";
    folder.file(
      `page-${String(idx + 1).padStart(2, "0")}.${ext}`,
      dataUrlToBytes(p.dataUrl)
    );
  });

  onProgress?.(total, total, "Compressing ZIP archive...");
  return zip.generateAsync({ type: "blob" });
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
