import JSZip from "jszip";
import {
  getContrastTextColor,
  normalizeProject,
  type BookAsset,
  type BookProjectV2,
  type BorderFrameStyle,
  type LineArtCleanupSettings,
  type MarginScanResult,
} from "./studio-types";

export function naturalCompare(a: string, b: string): number {
  return a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });
}

export function quickHash(input: string): string {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 23) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16);
}

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Image decode failed"));
    img.src = src;
  });
}

/**
 * Computes a 64-bit perceptual difference hash (dHash) and scans outer margins
 * for dark pixels (safe-margin intrusion) or white borders (full-bleed gaps).
 */
export async function analyzeImageDataUrl(dataUrl: string): Promise<{
  widthPx: number;
  heightPx: number;
  dHash: string;
  marginScan: MarginScanResult;
}> {
  const img = await loadHtmlImage(dataUrl);
  const widthPx = img.naturalWidth || 0;
  const heightPx = img.naturalHeight || 0;

  if (typeof document === "undefined" || widthPx === 0 || heightPx === 0) {
    return {
      widthPx,
      heightPx,
      dHash: "",
      marginScan: {
        hasSafeMarginIntrusion: false,
        topDarkRatio: 0,
        bottomDarkRatio: 0,
        leftDarkRatio: 0,
        rightDarkRatio: 0,
        hasWhiteBleedEdge: false,
      },
    };
  }

  // 1. 9x8 dHash
  const hashCanvas = document.createElement("canvas");
  hashCanvas.width = 9;
  hashCanvas.height = 8;
  const hctx = hashCanvas.getContext("2d");
  let dHash = "";
  if (hctx) {
    hctx.fillStyle = "#ffffff";
    hctx.fillRect(0, 0, 9, 8);
    hctx.drawImage(img, 0, 0, 9, 8);
    const data = hctx.getImageData(0, 0, 9, 8).data;
    const lum = (x: number, y: number) => {
      const idx = (y * 9 + x) * 4;
      return data[idx] * 0.299 + data[idx + 1] * 0.587 + data[idx + 2] * 0.114;
    };
    let bits = "";
    for (let y = 0; y < 8; y += 1) {
      for (let x = 0; x < 8; x += 1) {
        bits += lum(x, y) < lum(x + 1, y) ? "1" : "0";
      }
    }
    for (let i = 0; i < 64; i += 4) {
      dHash += Number.parseInt(bits.slice(i, i + 4), 2).toString(16);
    }
  }

  // 2. Margin scan on downsampled 160px canvas
  const scanW = 160;
  const scanH = Math.max(40, Math.round((heightPx / widthPx) * scanW));
  const scanCanvas = document.createElement("canvas");
  scanCanvas.width = scanW;
  scanCanvas.height = scanH;
  const sctx = scanCanvas.getContext("2d");
  let topDark = 0;
  let bottomDark = 0;
  let leftDark = 0;
  let rightDark = 0;
  let topTotal = 0;
  let bottomTotal = 0;
  let leftTotal = 0;
  let rightTotal = 0;
  let cornerFaintGray = 0;
  let cornerTotal = 0;
  let totalInkPixels = 0;
  let totalScannedPixels = 0;
  let topWhite = 0;
  let bottomWhite = 0;
  let leftWhite = 0;
  let rightWhite = 0;
  let topEdgeTotal = 0;
  let bottomEdgeTotal = 0;
  let leftEdgeTotal = 0;
  let rightEdgeTotal = 0;

  if (sctx) {
    sctx.fillStyle = "#ffffff";
    sctx.fillRect(0, 0, scanW, scanH);
    sctx.drawImage(img, 0, 0, scanW, scanH);
    const d = sctx.getImageData(0, 0, scanW, scanH).data;
    const stripX = Math.max(2, Math.round(scanW * 0.04));
    const stripY = Math.max(2, Math.round(scanH * 0.04));
    const cornerX0 = Math.round(scanW * 0.78);
    const cornerX1 = Math.round(scanW * 0.98);
    const cornerY0 = Math.round(scanH * 0.84);
    const cornerY1 = Math.round(scanH * 0.98);
    const pixelLum = (x: number, y: number) => {
      const idx = (y * scanW + x) * 4;
      return d[idx] * 0.299 + d[idx + 1] * 0.587 + d[idx + 2] * 0.114;
    };
    const isNearWhite = (x: number, y: number) => {
      const idx = (y * scanW + x) * 4;
      return d[idx] > 246 && d[idx + 1] > 246 && d[idx + 2] > 246;
    };
    const hasNearbyBlackInk = (cx: number, cy: number) => {
      for (let dy = -2; dy <= 2; dy += 1) {
        const ny = cy + dy;
        if (ny < 0 || ny >= scanH) continue;
        for (let dx = -2; dx <= 2; dx += 1) {
          const nx = cx + dx;
          if (nx < 0 || nx >= scanW) continue;
          if (pixelLum(nx, ny) < 120) return true;
        }
      }
      return false;
    };

    for (let y = 0; y < scanH; y += 1) {
      for (let x = 0; x < scanW; x += 1) {
        const lum = pixelLum(x, y);
        const isDark = lum < 160;
        const nearW = isNearWhite(x, y);
        totalScannedPixels += 1;
        if (lum < 140) totalInkPixels += 1;
        if (y < stripY) {
          topTotal += 1;
          if (isDark) topDark += 1;
        }
        if (y >= scanH - stripY) {
          bottomTotal += 1;
          if (isDark) bottomDark += 1;
        }
        if (x < stripX) {
          leftTotal += 1;
          if (isDark) leftDark += 1;
        }
        if (x >= scanW - stripX) {
          rightTotal += 1;
          if (isDark) rightDark += 1;
        }
        // Outermost 2px edge check for real solid white borders (ignores pastel covers!)
        if (y < 2) {
          topEdgeTotal += 1;
          if (nearW) topWhite += 1;
        }
        if (y >= scanH - 2) {
          bottomEdgeTotal += 1;
          if (nearW) bottomWhite += 1;
        }
        if (x < 2) {
          leftEdgeTotal += 1;
          if (nearW) leftWhite += 1;
        }
        if (x >= scanW - 2) {
          rightEdgeTotal += 1;
          if (nearW) rightWhite += 1;
        }
        if (x >= cornerX0 && x <= cornerX1 && y >= cornerY0 && y <= cornerY1) {
          cornerTotal += 1;
          // Only count ISOLATED faint gray pixels (not anti-aliased edges of black grass/flowers!)
          if (lum >= 182 && lum <= 246 && !hasNearbyBlackInk(x, y)) {
            cornerFaintGray += 1;
          }
        }
      }
    }
  }

  const topDarkRatio = topTotal ? topDark / topTotal : 0;
  const bottomDarkRatio = bottomTotal ? bottomDark / bottomTotal : 0;
  const leftDarkRatio = leftTotal ? leftDark / leftTotal : 0;
  const rightDarkRatio = rightTotal ? rightDark / rightTotal : 0;
  const maxEdgeWhite = Math.max(
    topEdgeTotal ? topWhite / topEdgeTotal : 0,
    bottomEdgeTotal ? bottomWhite / bottomEdgeTotal : 0,
    leftEdgeTotal ? leftWhite / leftEdgeTotal : 0,
    rightEdgeTotal ? rightWhite / rightEdgeTotal : 0
  );
  const cornerFaintGrayRatio = cornerTotal ? cornerFaintGray / cornerTotal : 0;
  const maxDark = Math.max(topDarkRatio, bottomDarkRatio, leftDarkRatio, rightDarkRatio);
  const minDark = Math.min(topDarkRatio, bottomDarkRatio, leftDarkRatio, rightDarkRatio);

  return {
    widthPx,
    heightPx,
    dHash,
    marginScan: {
      hasSafeMarginIntrusion: maxDark > 0.08,
      topDarkRatio,
      bottomDarkRatio,
      leftDarkRatio,
      rightDarkRatio,
      hasWhiteBleedEdge: minDark < 0.005,
      hasSolidWhiteBorder: maxEdgeWhite > 0.96,
      hasCornerMark: cornerFaintGrayRatio > 0.022,
      cornerFaintGrayRatio,
      inkDensity: totalScannedPixels ? totalInkPixels / totalScannedPixels : 0,
    },
  };
}

export async function dataUrlToBookAsset(
  dataUrl: string,
  name: string,
  mimeType: "image/png" | "image/jpeg"
): Promise<BookAsset> {
  const analysis = await analyzeImageDataUrl(dataUrl).catch(() => ({
    widthPx: 0,
    heightPx: 0,
    dHash: "",
    marginScan: undefined,
  }));
  return {
    id: `${name}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name,
    dataUrl,
    mimeType,
    widthPx: analysis.widthPx,
    heightPx: analysis.heightPx,
    hash: `${analysis.widthPx}x${analysis.heightPx}:${quickHash(dataUrl)}`,
    dHash: analysis.dHash,
    marginScan: analysis.marginScan,
    approved: true,
    promptNote: "",
    aiDisclosed: true,
  };
}

export async function fileToBookAsset(file: File): Promise<BookAsset | null> {
  const lower = file.name.toLowerCase();
  const mimeType: "image/png" | "image/jpeg" | null =
    file.type === "image/png" || lower.endsWith(".png")
      ? "image/png"
      : file.type === "image/jpeg" ||
          lower.endsWith(".jpg") ||
          lower.endsWith(".jpeg")
        ? "image/jpeg"
        : null;
  if (!mimeType) return null;

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Read failed"));
    reader.readAsDataURL(file);
  });

  return dataUrlToBookAsset(dataUrl, file.name, mimeType);
}

/**
 * Unpacks PNG/JPG files from a dropped ZIP archive, sorted naturally (page-2 before page-10).
 */
export async function importAssetsFromZip(file: File): Promise<BookAsset[]> {
  const zip = await JSZip.loadAsync(file);
  const entries = Object.values(zip.files)
    .filter((entry) => {
      if (entry.dir) return false;
      const lower = entry.name.toLowerCase();
      if (lower.includes("__macosx/")) return false;
      return (
        lower.endsWith(".png") ||
        lower.endsWith(".jpg") ||
        lower.endsWith(".jpeg")
      );
    })
    .sort((a, b) => naturalCompare(a.name, b.name));

  const results: BookAsset[] = [];
  for (const entry of entries) {
    const baseName = entry.name.split("/").pop() || entry.name;
    const isPng = baseName.toLowerCase().endsWith(".png");
    const mimeType: "image/png" | "image/jpeg" = isPng
      ? "image/png"
      : "image/jpeg";
    const base64 = await entry.async("base64");
    const dataUrl = `data:${mimeType};base64,${base64}`;
    results.push(await dataUrlToBookAsset(dataUrl, baseName, mimeType));
  }
  return results;
}

/**
 * Applies coloring-page line-art cleanup (grayscale, white/black point snap, contrast)
 * and optional decorative border frame, returning a clean PNG data URL.
 */
export async function processLineArtDataUrl(
  dataUrl: string,
  settings: LineArtCleanupSettings
): Promise<string> {
  if (!settings.enabled && !settings.removeCornerWatermark && settings.borderStyle === "none") {
    return dataUrl;
  }
  const img = await loadHtmlImage(dataUrl);
  const w = img.naturalWidth || 1000;
  const h = img.naturalHeight || 1300;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return dataUrl;

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);

  if (settings.enabled) {
    const imgData = ctx.getImageData(0, 0, w, h);
    const d = imgData.data;
    const whitePt = Math.max(120, Math.min(255, settings.whitePoint));
    const blackPt = Math.max(0, Math.min(whitePt - 10, settings.blackPoint));
    const contrast = Math.max(0.5, Math.min(2.5, settings.contrast));
    const range = Math.max(1, whitePt - blackPt);

    for (let i = 0; i < d.length; i += 4) {
      let r = d[i];
      let g = d[i + 1];
      let b = d[i + 2];
      if (settings.grayscale) {
        const gray = r * 0.299 + g * 0.587 + b * 0.114;
        // Stretch between blackPoint and whitePoint
        let v = ((gray - blackPt) / range) * 255;
        // Apply contrast around midpoint 128
        v = (v - 128) * contrast + 128;
        v = Math.max(0, Math.min(255, v));
        // Clean near-white speckles to pure white for crisp printing
        if (v > 235) v = 255;
        if (v < 28) v = 0;
        r = v;
        g = v;
        b = v;
      } else {
        r = Math.max(0, Math.min(255, (r - 128) * contrast + 128));
        g = Math.max(0, Math.min(255, (g - 128) * contrast + 128));
        b = Math.max(0, Math.min(255, (b - 128) * contrast + 128));
      }
      d[i] = r;
      d[i + 1] = g;
      d[i + 2] = b;
    }
    ctx.putImageData(imgData, 0, 0);
  }

  // Targeted bottom-right corner cleanup: removes faint light-gray AI watermarks
  // while keeping crisp black borders and artwork lines completely untouched!
  if (settings.removeCornerWatermark) {
    const cx0 = Math.floor(w * 0.78);
    const cy0 = Math.floor(h * 0.85);
    const cw = Math.max(1, w - cx0);
    const ch = Math.max(1, h - cy0);
    const cornerData = ctx.getImageData(cx0, cy0, cw, ch);
    const cd = cornerData.data;
    for (let i = 0; i < cd.length; i += 4) {
      const lum = cd[i] * 0.299 + cd[i + 1] * 0.587 + cd[i + 2] * 0.114;
      if (lum > 165) {
        cd[i] = 255;
        cd[i + 1] = 255;
        cd[i + 2] = 255;
      }
    }
    ctx.putImageData(cornerData, cx0, cy0);
  }

  drawBorderFrame(ctx, w, h, settings.borderStyle);
  return canvas.toDataURL("image/png");
}

function drawBorderFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  style: BorderFrameStyle
) {
  if (style === "none") return;
  const pad = Math.round(Math.min(w, h) * 0.025);
  const stroke = Math.max(2, Math.round(Math.min(w, h) * 0.004));
  ctx.save();
  ctx.strokeStyle = "#000000";
  if (style === "thin") {
    ctx.lineWidth = stroke;
    ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);
  } else if (style === "bold") {
    ctx.lineWidth = stroke * 2.6;
    ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);
  } else if (style === "double") {
    ctx.lineWidth = stroke * 1.4;
    ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);
    const inner = pad + stroke * 3;
    ctx.lineWidth = stroke;
    ctx.strokeRect(inner, inner, w - inner * 2, h - inner * 2);
  } else if (style === "rounded") {
    const r = Math.round(Math.min(w, h) * 0.04);
    ctx.lineWidth = stroke * 1.8;
    ctx.beginPath();
    ctx.moveTo(pad + r, pad);
    ctx.lineTo(w - pad - r, pad);
    ctx.quadraticCurveTo(w - pad, pad, w - pad, pad + r);
    ctx.lineTo(w - pad, h - pad - r);
    ctx.quadraticCurveTo(w - pad, h - pad, w - pad - r, h - pad);
    ctx.lineTo(pad + r, h - pad);
    ctx.quadraticCurveTo(pad, h - pad, pad, h - pad - r);
    ctx.lineTo(pad, pad + r);
    ctx.quadraticCurveTo(pad, pad, pad + r, pad);
    ctx.closePath();
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Extracts a rich dominant color from a cover image's inner edge to auto-match the spine.
 */
export async function extractDominantColorHex(dataUrl: string): Promise<string> {
  try {
    const img = await loadHtmlImage(dataUrl);
    const canvas = document.createElement("canvas");
    canvas.width = 24;
    canvas.height = 32;
    const ctx = canvas.getContext("2d");
    if (!ctx) return "#0f172a";
    ctx.drawImage(img, 0, 0, 24, 32);
    const d = ctx.getImageData(0, 0, 6, 32).data;
    let r = 0;
    let g = 0;
    let b = 0;
    let count = 0;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 128) continue;
      r += d[i];
      g += d[i + 1];
      b += d[i + 2];
      count += 1;
    }
    if (count === 0) return "#0f172a";
    const hex = (n: number) =>
      Math.max(0, Math.min(255, Math.round(n / count)))
        .toString(16)
        .padStart(2, "0");
    return `#${hex(r)}${hex(g)}${hex(b)}`;
  } catch {
    return "#0f172a";
  }
}

/**
 * Renders a crisp promo 3D paperback mockup PNG suitable for Amazon A+ Content or social media.
 */
export async function export3DMockupPngBlob(
  project: BookProjectV2
): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = 1600;
  canvas.height = 1200;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas context unavailable.");

  // Studio backdrop gradient
  const bg = ctx.createLinearGradient(0, 0, 1600, 1200);
  bg.addColorStop(0, "#eef2ff");
  bg.addColorStop(0.5, "#f8fafc");
  bg.addColorStop(1, "#e0e7ff");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1600, 1200);

  // Soft floor shadow
  ctx.save();
  ctx.fillStyle = "rgba(15, 23, 42, 0.22)";
  ctx.filter = "blur(28px)";
  ctx.beginPath();
  ctx.ellipse(810, 1020, 390, 52, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const aspect = Math.max(0.55, Math.min(1.1, project.trimWidthIn / project.trimHeightIn));
  const bookH = 780;
  const frontW = Math.round(bookH * aspect);
  const spineW = Math.max(36, Math.min(95, Math.round(project.pages.length * 1.4)));
  const startX = Math.round((1600 - (spineW + frontW)) / 2);
  const startY = 180;
  const skewY = 0.08;

  // Spine face
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(startX, startY + 26);
  ctx.lineTo(startX + spineW, startY);
  ctx.lineTo(startX + spineW, startY + bookH);
  ctx.lineTo(startX, startY + bookH - 22);
  ctx.closePath();
  ctx.fillStyle = project.spineColorHex || "#0f172a";
  ctx.fill();
  ctx.fillStyle = "rgba(0,0,0,0.2)";
  ctx.fill();
  ctx.restore();

  // Spine text with WCAG auto-contrast
  if (project.spineText.trim()) {
    ctx.save();
    ctx.translate(startX + spineW / 2, startY + bookH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = getContrastTextColor(project.spineColorHex || "#0f172a");
    ctx.font = `bold ${Math.max(14, Math.min(26, spineW * 0.45))}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(project.spineText.slice(0, 48), 0, 0);
    ctx.restore();
  }

  // Front cover face with slight perspective shear
  ctx.save();
  ctx.transform(1, skewY * 0.15, 0, 1, startX + spineW, startY);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, frontW, bookH);

  if (project.frontCover) {
    try {
      const img = await loadHtmlImage(project.frontCover.dataUrl);
      const baseScale = Math.max(frontW / img.naturalWidth, bookH / img.naturalHeight);
      const zoom = Math.max(0.5, Math.min(3, project.frontTransform?.scale || 1));
      const drawW = img.naturalWidth * baseScale * zoom;
      const drawH = img.naturalHeight * baseScale * zoom;
      const dx = ((project.frontTransform?.offsetX || 0) / 100) * frontW;
      const dy = ((project.frontTransform?.offsetY || 0) / 100) * bookH;
      ctx.beginPath();
      ctx.rect(0, 0, frontW, bookH);
      ctx.clip();
      ctx.drawImage(img, (frontW - drawW) / 2 + dx, (bookH - drawH) / 2 + dy, drawW, drawH);
    } catch {
      ctx.fillStyle = "#e2e8f0";
      ctx.fillRect(0, 0, frontW, bookH);
    }
  } else {
    const coverGrad = ctx.createLinearGradient(0, 0, frontW, bookH);
    coverGrad.addColorStop(0, "#4f46e5");
    coverGrad.addColorStop(1, "#7c3aed");
    ctx.fillStyle = coverGrad;
    ctx.fillRect(0, 0, frontW, bookH);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 40px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(project.title.slice(0, 28), frontW / 2, bookH / 2);
  }

  // Optional baked cover typography preview on 3D mockup PNG
  if (project.coverText?.enabled) {
    if (project.coverText.textBackdrop) {
      const scrim = ctx.createLinearGradient(0, 0, 0, bookH * 0.45);
      scrim.addColorStop(0, "rgba(15, 23, 42, 0.52)");
      scrim.addColorStop(1, "rgba(15, 23, 42, 0)");
      ctx.fillStyle = scrim;
      ctx.fillRect(0, 0, frontW, bookH * 0.45);
    }
    ctx.textAlign = "center";
    if (project.coverText.showTitle && project.title.trim()) {
      const tScale = Math.max(0.7, Math.min(1.4, project.coverText.titleScale || 1));
      ctx.fillStyle = project.coverText.textColorHex || "#ffffff";
      ctx.shadowColor = "rgba(0,0,0,0.45)";
      ctx.shadowBlur = 10;
      ctx.font = `bold ${Math.round(38 * tScale)}px sans-serif`;
      const ty =
        project.coverText.titlePosition === "center"
          ? bookH * 0.48
          : project.coverText.titlePosition === "bottom"
            ? bookH * 0.72
            : bookH * 0.2;
      drawCanvasTextWrap(ctx, project.title, frontW / 2, ty, frontW * 0.84, Math.round(46 * tScale), 3);
      ctx.shadowBlur = 0;
    }
    if (project.coverText.ageBadge.trim()) {
      const badge = project.coverText.ageBadge.trim().toUpperCase().slice(0, 16);
      ctx.font = "bold 18px sans-serif";
      const bw = ctx.measureText(badge).width + 32;
      const bh = 38;
      const bx = project.coverText.badgeCorner === "top-left" ? 28 : frontW - bw - 28;
      const by = project.coverText.badgeCorner === "bottom-right" ? bookH - bh - 28 : 28;
      ctx.fillStyle = "#fbbf24";
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = "#0f172a";
      ctx.textBaseline = "middle";
      ctx.fillText(badge, bx + bw / 2, by + bh / 2);
      ctx.textBaseline = "alphabetic";
    }
  }

  // Gloss & spine crease highlight
  const sheen = ctx.createLinearGradient(0, 0, 60, 0);
  sheen.addColorStop(0, "rgba(0,0,0,0.22)");
  sheen.addColorStop(0.2, "rgba(255,255,255,0.24)");
  sheen.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, 60, bookH);

  ctx.strokeStyle = "rgba(15,23,42,0.12)";
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 0, frontW, bookH);
  ctx.restore();

  // Caption footer
  ctx.fillStyle = "#334155";
  ctx.font = "600 24px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(
    `${project.title}  •  ${project.trimWidthIn}" × ${project.trimHeightIn}" Paperback`,
    800,
    1110
  );

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Failed to encode 3D mockup PNG."));
    }, "image/png");
  });
}

/**
 * Rotates an illustration clockwise by 90, 180, or 270 degrees and re-runs
 * resolution, dHash, and margin scanning so QA stays accurate.
 */
export async function rotateBookAsset(
  asset: BookAsset,
  deg: 90 | 180 | 270 = 90
): Promise<BookAsset> {
  const img = await loadHtmlImage(asset.dataUrl);
  const swap = deg === 90 || deg === 270;
  const w = swap ? img.naturalHeight : img.naturalWidth;
  const h = swap ? img.naturalWidth : img.naturalHeight;
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, w);
  canvas.height = Math.max(1, h);
  const ctx = canvas.getContext("2d");
  if (!ctx) return asset;

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate((deg * Math.PI) / 180);
  ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);

  const rotatedUrl = canvas.toDataURL("image/png");
  const analysis = await analyzeImageDataUrl(rotatedUrl).catch(() => ({
    widthPx: canvas.width,
    heightPx: canvas.height,
    dHash: asset.dHash || "",
    marginScan: asset.marginScan,
  }));

  return {
    ...asset,
    dataUrl: rotatedUrl,
    mimeType: "image/png",
    widthPx: analysis.widthPx,
    heightPx: analysis.heightPx,
    hash: `${analysis.widthPx}x${analysis.heightPx}:${quickHash(rotatedUrl)}`,
    dHash: analysis.dHash,
    marginScan: analysis.marginScan,
  };
}

/**
 * Mirrors an illustration horizontally so characters can face inward toward the book spine.
 */
export async function flipBookAssetHorizontal(asset: BookAsset): Promise<BookAsset> {
  const img = await loadHtmlImage(asset.dataUrl);
  const w = Math.max(1, img.naturalWidth || asset.widthPx || 1000);
  const h = Math.max(1, img.naturalHeight || asset.heightPx || 1300);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return asset;

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);
  ctx.translate(w, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(img, 0, 0, w, h);

  const flippedUrl = canvas.toDataURL("image/png");
  const analysis = await analyzeImageDataUrl(flippedUrl).catch(() => ({
    widthPx: w,
    heightPx: h,
    dHash: asset.dHash || "",
    marginScan: asset.marginScan,
  }));

  return {
    ...asset,
    dataUrl: flippedUrl,
    mimeType: "image/png",
    widthPx: analysis.widthPx,
    heightPx: analysis.heightPx,
    hash: `${analysis.widthPx}x${analysis.heightPx}:${quickHash(flippedUrl)}`,
    dHash: analysis.dHash,
    marginScan: analysis.marginScan,
  };
}

function drawCanvasTextWrap(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines = 3
): number {
  const words = text.split(/\s+/).filter(Boolean);
  let line = "";
  let curY = y;
  let count = 0;
  for (let i = 0; i < words.length; i += 1) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, curY);
      curY += lineHeight;
      line = words[i];
      count += 1;
      if (count >= maxLines - 1) break;
    } else {
      line = test;
    }
  }
  if (line) {
    ctx.fillText(line, x, curY);
    curY += lineHeight;
  }
  return curY;
}

/**
 * Exports a 970×600 Amazon A+ Content Hero Banner PNG featuring the cover, title & highlights.
 */
export async function exportAPlusHeroPngBlob(
  project: BookProjectV2
): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = 970;
  canvas.height = 600;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas context unavailable.");

  const grad = ctx.createLinearGradient(0, 0, 970, 600);
  grad.addColorStop(0, "#0f172a");
  grad.addColorStop(0.55, "#312e81");
  grad.addColorStop(1, "#4f46e5");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 970, 600);

  // Subtle decorative glow
  const glow = ctx.createRadialGradient(250, 300, 40, 250, 300, 340);
  glow.addColorStop(0, "rgba(129, 140, 248, 0.35)");
  glow.addColorStop(1, "rgba(129, 140, 248, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 970, 600);

  // Cover card on left
  const bookH = 440;
  const aspect = Math.max(0.62, Math.min(1.05, project.trimWidthIn / project.trimHeightIn));
  const bookW = Math.round(bookH * aspect);
  const bx = 76;
  const by = Math.round((600 - bookH) / 2);

  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.45)";
  ctx.shadowBlur = 32;
  ctx.shadowOffsetX = 12;
  ctx.shadowOffsetY = 18;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(bx, by, bookW, bookH);
  ctx.restore();

  if (project.frontCover) {
    try {
      const img = await loadHtmlImage(project.frontCover.dataUrl);
      const scale = Math.max(bookW / img.naturalWidth, bookH / img.naturalHeight);
      const dw = img.naturalWidth * scale;
      const dh = img.naturalHeight * scale;
      ctx.save();
      ctx.beginPath();
      ctx.rect(bx, by, bookW, bookH);
      ctx.clip();
      ctx.drawImage(img, bx + (bookW - dw) / 2, by + (bookH - dh) / 2, dw, dh);
      ctx.restore();
    } catch {
      // Leave clean white card
    }
  } else {
    ctx.fillStyle = "#6366f1";
    ctx.fillRect(bx, by, bookW, bookH);
  }

  // Right-side copy
  const tx = bx + bookW + 58;
  const maxW = 920 - tx;

  ctx.fillStyle = "#fbbf24";
  ctx.font = "bold 14px sans-serif";
  ctx.fillText(
    `${project.ageRange || "ALL AGES"}  •  ${project.trimWidthIn}" × ${project.trimHeightIn}"`.toUpperCase(),
    tx,
    130
  );

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 36px sans-serif";
  let nextY = drawCanvasTextWrap(ctx, project.title, tx, 182, maxW, 44, 3);

  if (project.subtitle) {
    ctx.fillStyle = "rgba(226, 232, 240, 0.9)";
    ctx.font = "18px sans-serif";
    nextY = drawCanvasTextWrap(ctx, project.subtitle, tx, nextY + 12, maxW, 26, 2);
  }

  const bullets = [
    `${project.pages.filter((p) => p.approved).length} hand-curated pages ready for crayons & markers`,
    project.includeBlankBacks
      ? "Single-sided printing prevents marker bleed-through"
      : "Crisp high-contrast black line illustrations",
    `Large ${project.trimWidthIn}" × ${project.trimHeightIn}" trim size built for comfort`,
  ];
  let bulletY = Math.max(nextY + 34, 340);
  ctx.font = "600 16px sans-serif";
  for (const b of bullets) {
    ctx.fillStyle = "#34d399";
    ctx.fillText("✓", tx, bulletY);
    ctx.fillStyle = "#f8fafc";
    drawCanvasTextWrap(ctx, b, tx + 24, bulletY, maxW - 24, 22, 2);
    bulletY += 46;
  }

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Failed to encode A+ Hero banner."));
    }, "image/png");
  });
}

/**
 * Exports a 970×600 Amazon A+ Content "Look Inside" showcase with up to 4 approved pages.
 */
export async function exportAPlusLookInsidePngBlob(
  project: BookProjectV2
): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = 970;
  canvas.height = 600;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas context unavailable.");

  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(0, 0, 970, 600);

  // Subtle top accent band
  const band = ctx.createLinearGradient(0, 0, 970, 0);
  band.addColorStop(0, "#4f46e5");
  band.addColorStop(1, "#9333ea");
  ctx.fillStyle = band;
  ctx.fillRect(0, 0, 970, 10);

  ctx.fillStyle = "#0f172a";
  ctx.font = "bold 30px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("Look Inside This Book", 485, 68);

  ctx.fillStyle = "#475569";
  ctx.font = "16px sans-serif";
  ctx.fillText(
    "Clean, bold black-and-white artwork — previewed before printing",
    485,
    98
  );

  const sample = project.pages.filter((p) => p.approved).slice(0, 4);
  const gap = 24;
  const cardW = 198;
  const cardH = Math.round(cardW * (project.trimHeightIn / project.trimWidthIn));
  const clampedH = Math.min(340, cardH);
  const totalW = sample.length > 0 ? sample.length * cardW + (sample.length - 1) * gap : 0;
  const startX = Math.round((970 - Math.max(cardW, totalW)) / 2);
  const startY = Math.round(145 + (380 - clampedH) / 2);

  if (sample.length === 0) {
    ctx.fillStyle = "#94a3b8";
    ctx.font = "600 18px sans-serif";
    ctx.fillText("Approve illustrations to populate the Look Inside preview.", 485, 320);
  } else {
    for (let i = 0; i < sample.length; i += 1) {
      const x = startX + i * (cardW + gap);
      const y = startY + (i % 2 === 0 ? 0 : 12);
      ctx.save();
      ctx.shadowColor = "rgba(15, 23, 42, 0.16)";
      ctx.shadowBlur = 22;
      ctx.shadowOffsetY = 10;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(x, y, cardW, clampedH);
      ctx.restore();

      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x, y, cardW, clampedH);

      try {
        const img = await loadHtmlImage(sample[i].dataUrl);
        const pad = 12;
        const scale = Math.min(
          (cardW - pad * 2) / img.naturalWidth,
          (clampedH - pad * 2) / img.naturalHeight
        );
        const dw = img.naturalWidth * scale;
        const dh = img.naturalHeight * scale;
        ctx.drawImage(img, x + (cardW - dw) / 2, y + (clampedH - dh) / 2, dw, dh);
      } catch {
        // Ignore broken image gracefully
      }
    }
  }

  ctx.fillStyle = "#64748b";
  ctx.font = "600 14px sans-serif";
  ctx.fillText(
    `${project.title}  •  ${project.trimWidthIn}" × ${project.trimHeightIn}"  •  ${project.author}`,
    485,
    562
  );

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Failed to encode Look Inside banner."));
    }, "image/png");
  });
}

export interface AutoRepairOptions {
  targetWidthPx?: number;
  targetHeightPx?: number;
  cleanGrayBackground?: boolean;
  removeCornerMark?: boolean;
  addSafeMargin?: boolean;
  upscaleIfLowRes?: boolean;
  thickenLines?: boolean;
  stripOuterBorder?: boolean;
  trimInnerWhitespace?: boolean;
  normalizeToTargetFrame?: boolean;
  uniformBorderStyle?: BorderFrameStyle;
}

/**
 * Tightly crops excess outer whitespace around line-art so illustrations with
 * tall empty sky (e.g. underwater scenes) sit optically centered inside a uniform border.
 */
function trimArtworkWhitespace(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  sw: number,
  sh: number
): { sx: number; sy: number; sw: number; sh: number } {
  const data = ctx.getImageData(sx, sy, sw, sh).data;
  const step = Math.max(1, Math.floor(Math.min(sw, sh) / 360));
  const isInk = (x: number, y: number) => {
    const idx = (y * sw + x) * 4;
    return data[idx] * 0.299 + data[idx + 1] * 0.587 + data[idx + 2] * 0.114 < 195;
  };

  let minX = sw;
  let maxX = -1;
  let minY = sh;
  let maxY = -1;

  for (let y = 0; y < sh; y += step) {
    let inkHits = 0;
    let firstX = -1;
    let lastX = -1;
    for (let x = 0; x < sw; x += step) {
      if (isInk(x, y)) {
        inkHits += 1;
        if (firstX < 0) firstX = x;
        lastX = x;
      }
    }
    if (inkHits >= 2) {
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      if (firstX < minX) minX = firstX;
      if (lastX > maxX) maxX = lastX;
    }
  }

  if (maxX <= minX || maxY <= minY) {
    return { sx, sy, sw, sh };
  }
  const foundW = maxX - minX;
  const foundH = maxY - minY;
  // Guard against over-cropping sparse or minimalist pages
  if (foundW < sw * 0.15 || foundH < sh * 0.15) {
    return { sx, sy, sw, sh };
  }

  const padX = Math.round(Math.min(sw, sh) * 0.015);
  const padY = Math.round(Math.min(sw, sh) * 0.015);
  const nextX = Math.max(0, minX - padX);
  const nextY = Math.max(0, minY - padY);
  const nextR = Math.min(sw, maxX + padX);
  const nextB = Math.min(sh, maxY + padY);
  return {
    sx: sx + nextX,
    sy: sy + nextY,
    sw: Math.max(10, nextR - nextX),
    sh: Math.max(10, nextB - nextY),
  };
}

/**
 * Finds and strips one or more nested solid rectangular border frames near the outer edges
 * (scanning inward cleanly across passes) so clicking Normalize Borders repeatedly is
 * 100% idempotent and never creates Russian-doll double borders or shrinks artwork.
 */
function stripSourceBorderFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number
): { sx: number; sy: number; sw: number; sh: number } {
  const data = ctx.getImageData(0, 0, w, h).data;
  const isDark = (x: number, y: number) => {
    const idx = (y * w + x) * 4;
    return data[idx] * 0.299 + data[idx + 1] * 0.587 + data[idx + 2] * 0.114 < 130;
  };

  let curLeft = 0;
  let curTop = 0;
  let curRight = w - 1;
  let curBottom = h - 1;

  // Run up to 3 passes to cleanly strip nested borders (e.g. outer frame + previously shrunk inner frame)
  for (let pass = 0; pass < 3; pass += 1) {
    const cw = curRight - curLeft + 1;
    const ch = curBottom - curTop + 1;
    if (cw < w * 0.45 || ch < h * 0.45) break;

    const maxScanX = Math.round(cw * 0.16);
    const maxScanY = Math.round(ch * 0.16);
    const spanMarginX = Math.round(cw * 0.18);
    const spanMarginY = Math.round(ch * 0.18);
    const borderPadX = Math.max(3, Math.round(cw * 0.0025));
    const borderPadY = Math.max(3, Math.round(ch * 0.0025));

    const rowDarkRatio = (y: number) => {
      let dark = 0;
      let total = 0;
      const step = Math.max(1, Math.floor(cw / 120));
      for (let x = curLeft + spanMarginX; x <= curRight - spanMarginX; x += step) {
        total += 1;
        if (isDark(x, y)) dark += 1;
      }
      return total ? dark / total : 0;
    };
    const colDarkRatio = (x: number) => {
      let dark = 0;
      let total = 0;
      const step = Math.max(1, Math.floor(ch / 120));
      for (let y = curTop + spanMarginY; y <= curBottom - spanMarginY; y += step) {
        total += 1;
        if (isDark(x, y)) dark += 1;
      }
      return total ? dark / total : 0;
    };

    // Only strip a line if all 4 sides show a frame OR an individual edge has a >80% straight solid rule
    let nextTop = curTop;
    let nextBottom = curBottom;
    let nextLeft = curLeft;
    let nextRight = curRight;

    for (let y = curTop; y < curTop + maxScanY; y += 1) {
      if (rowDarkRatio(y) > 0.8) nextTop = y + borderPadY;
    }
    for (let y = curBottom; y > curBottom - maxScanY; y -= 1) {
      if (rowDarkRatio(y) > 0.8) nextBottom = y - borderPadY;
    }
    for (let x = curLeft; x < curLeft + maxScanX; x += 1) {
      if (colDarkRatio(x) > 0.8) nextLeft = x + borderPadX;
    }
    for (let x = curRight; x > curRight - maxScanX; x -= 1) {
      if (colDarkRatio(x) > 0.8) nextRight = x - borderPadX;
    }

    const changed =
      nextTop > curTop ||
      nextBottom < curBottom ||
      nextLeft > curLeft ||
      nextRight < curRight;
    if (!changed) break;

    curTop = Math.min(curBottom - 20, nextTop);
    curBottom = Math.max(curTop + 20, nextBottom);
    curLeft = Math.min(curRight - 20, nextLeft);
    curRight = Math.max(curLeft + 20, nextRight);

    // Skip inward across any pure-white outer band right before checking for a nested inner border
    const whiteCheck = trimArtworkWhitespace(
      ctx,
      curLeft,
      curTop,
      Math.max(10, curRight - curLeft + 1),
      Math.max(10, curBottom - curTop + 1)
    );
    curLeft = whiteCheck.sx;
    curTop = whiteCheck.sy;
    curRight = whiteCheck.sx + whiteCheck.sw - 1;
    curBottom = whiteCheck.sy + whiteCheck.sh - 1;
  }

  const sx = Math.max(0, Math.min(w - 10, curLeft));
  const sy = Math.max(0, Math.min(h - 10, curTop));
  const sw = Math.max(10, Math.min(w - sx, curRight - sx + 1));
  const sh = Math.max(10, Math.min(h - sy, curBottom - sy + 1));
  return { sx, sy, sw, sh };
}

/**
 * Light 1px morphological dilation on dark pixels to thicken thin/fragile AI coloring lines.
 */
function thickenDarkOutlines(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const src = ctx.getImageData(0, 0, w, h);
  const dst = ctx.createImageData(w, h);
  const sd = src.data;
  const dd = dst.data;
  dd.set(sd);

  for (let y = 1; y < h - 1; y += 1) {
    for (let x = 1; x < w - 1; x += 1) {
      const idx = (y * w + x) * 4;
      const lum = sd[idx] * 0.299 + sd[idx + 1] * 0.587 + sd[idx + 2] * 0.114;
      if (lum > 180) {
        // Check 4-neighbors for dark stroke
        const n1 = sd[((y - 1) * w + x) * 4];
        const n2 = sd[((y + 1) * w + x) * 4];
        const n3 = sd[(y * w + (x - 1)) * 4];
        const n4 = sd[(y * w + (x + 1)) * 4];
        const minN = Math.min(n1, n2, n3, n4);
        if (minN < 90) {
          dd[idx] = 0;
          dd[idx + 1] = 0;
          dd[idx + 2] = 0;
        }
      }
    }
  }
  ctx.putImageData(dst, 0, 0);
}

/**
 * Permanently repairs common KDP coloring-page defects on a BookAsset:
 * - Optionally strips uneven outer source borders so all pages match
 * - Removes faint gray AI corner marks without erasing black ink
 * - Cleans gray/muddy background tint to pure #FFFFFF
 * - Thickens fragile outlines (Bold Kids mode)
 * - Adds a clean 6% white safe margin if lines crowd the outer edge
 * - Upscales low-resolution line art cleanly toward 300 DPI print size
 * - Optionally applies a uniform decorative border frame
 */
export async function autoRepairBookAsset(
  asset: BookAsset,
  opts: AutoRepairOptions = {}
): Promise<BookAsset> {
  const {
    targetWidthPx = 2550,
    targetHeightPx = 3300,
    cleanGrayBackground = true,
    removeCornerMark = true,
    addSafeMargin = Boolean(asset.marginScan?.hasSafeMarginIntrusion),
    upscaleIfLowRes = true,
    thickenLines = false,
    stripOuterBorder = false,
    trimInnerWhitespace = false,
    normalizeToTargetFrame = false,
    uniformBorderStyle = "none",
  } = opts;

  const img = await loadHtmlImage(asset.dataUrl);
  const srcW = img.naturalWidth || 1000;
  const srcH = img.naturalHeight || 1300;

  // Stage source onto scratch canvas if we need to detect & strip uneven outer borders
  let sx = 0;
  let sy = 0;
  let sw = srcW;
  let sh = srcH;
  const srcCanvas = document.createElement("canvas");
  srcCanvas.width = srcW;
  srcCanvas.height = srcH;
  const sctx = srcCanvas.getContext("2d");
  if (sctx) {
    sctx.fillStyle = "#ffffff";
    sctx.fillRect(0, 0, srcW, srcH);
    sctx.drawImage(img, 0, 0, srcW, srcH);
    if (stripOuterBorder) {
      const crop = stripSourceBorderFrame(sctx, srcW, srcH);
      sx = crop.sx;
      sy = crop.sy;
      sw = crop.sw;
      sh = crop.sh;
    }
    if (trimInnerWhitespace) {
      const tight = trimArtworkWhitespace(sctx, sx, sy, sw, sh);
      sx = tight.sx;
      sy = tight.sy;
      sw = tight.sw;
      sh = tight.sh;
    }
  }

  let outW = srcW;
  let outH = srcH;
  const needsUpscale =
    upscaleIfLowRes && Math.min(srcW, srcH) < Math.min(targetWidthPx, targetHeightPx) * 0.72;
  if (normalizeToTargetFrame) {
    outW = Math.max(600, Math.min(3600, Math.round(targetWidthPx)));
    outH = Math.max(600, Math.min(4200, Math.round(targetHeightPx)));
  } else if (needsUpscale) {
    const factor = Math.min(
      2.5,
      Math.max(targetWidthPx / srcW, targetHeightPx / srcH)
    );
    outW = Math.min(3600, Math.round(srcW * factor));
    outH = Math.min(4200, Math.round(srcH * factor));
  }

  const canvas = document.createElement("canvas");
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext("2d");
  if (!ctx) return asset;

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, outW, outH);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  // Fit artwork snugly right inside the uniform border frame (never creates a shrinking white moat)
  const padRatio =
    uniformBorderStyle === "double"
      ? 0.044
      : uniformBorderStyle === "bold"
        ? 0.038
        : uniformBorderStyle !== "none"
          ? 0.033
          : addSafeMargin || stripOuterBorder || normalizeToTargetFrame
            ? 0.025
            : 0;
  const padX = Math.round(outW * padRatio);
  const padY = Math.round(outH * padRatio);
  const boxW = Math.max(1, outW - padX * 2);
  const boxH = Math.max(1, outH - padY * 2);
  if (normalizeToTargetFrame) {
    // Preserve aspect ratio inside uniform margins so every page matches cleanly
    const fitScale = Math.min(boxW / sw, boxH / sh);
    const dw = sw * fitScale;
    const dh = sh * fitScale;
    const dx = padX + (boxW - dw) / 2;
    const dy = padY + (boxH - dh) / 2;
    ctx.drawImage(srcCanvas, sx, sy, sw, sh, dx, dy, dw, dh);
  } else {
    ctx.drawImage(srcCanvas, sx, sy, sw, sh, padX, padY, boxW, boxH);
  }

  // Clean background tint & sharpen line art after resize
  if (cleanGrayBackground || needsUpscale) {
    const imgData = ctx.getImageData(0, 0, outW, outH);
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
      const gray = d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114;
      let v = ((gray - 45) / (225 - 45)) * 255;
      v = (v - 128) * 1.45 + 128;
      if (v > 228) v = 255;
      else if (v < 36) v = 0;
      else v = Math.max(0, Math.min(255, v));
      d[i] = v;
      d[i + 1] = v;
      d[i + 2] = v;
    }
    ctx.putImageData(imgData, 0, 0);
  }

  // Targeted bottom-right corner faint watermark cleanup
  if (removeCornerMark) {
    const cx0 = Math.floor(outW * 0.78);
    const cy0 = Math.floor(outH * 0.85);
    const cw = Math.max(1, outW - cx0);
    const ch = Math.max(1, outH - cy0);
    const cornerData = ctx.getImageData(cx0, cy0, cw, ch);
    const cd = cornerData.data;
    for (let i = 0; i < cd.length; i += 4) {
      const lum = cd[i] * 0.299 + cd[i + 1] * 0.587 + cd[i + 2] * 0.114;
      if (lum > 165) {
        cd[i] = 255;
        cd[i + 1] = 255;
        cd[i + 2] = 255;
      }
    }
    ctx.putImageData(cornerData, cx0, cy0);
  }

  if (thickenLines) {
    thickenDarkOutlines(ctx, outW, outH);
  }

  if (uniformBorderStyle && uniformBorderStyle !== "none") {
    drawBorderFrame(ctx, outW, outH, uniformBorderStyle);
  }

  const repairedUrl = canvas.toDataURL("image/png");
  const analysis = await analyzeImageDataUrl(repairedUrl).catch(() => ({
    widthPx: outW,
    heightPx: outH,
    dHash: asset.dHash || "",
    marginScan: asset.marginScan,
  }));

  return {
    ...asset,
    dataUrl: repairedUrl,
    mimeType: "image/png",
    widthPx: analysis.widthPx,
    heightPx: analysis.heightPx,
    hash: `${analysis.widthPx}x${analysis.heightPx}:${quickHash(repairedUrl)}`,
    dHash: analysis.dHash,
    marginScan: analysis.marginScan,
  };
}

/**
 * Serializes a full project (including images) to a portable JSON bundle.
 */
export function buildProjectBundleBlob(project: BookProjectV2): Blob {
  const payload = {
    format: "kdp-book-studio-bundle",
    version: 5,
    exportedAt: new Date().toISOString(),
    project,
  };
  return new Blob([JSON.stringify(payload)], { type: "application/json" });
}

export async function parseProjectBundleFile(
  file: File
): Promise<BookProjectV2> {
  const text = await file.text();
  const parsed = JSON.parse(text) as { project?: Partial<BookProjectV2> } & Partial<BookProjectV2>;
  const raw = parsed.project && typeof parsed.project === "object" ? parsed.project : parsed;
  if (!raw || typeof raw !== "object") {
    throw new Error("Invalid project bundle JSON file.");
  }
  return normalizeProject({
    ...raw,
    id: `proj-imp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    updatedAt: new Date().toISOString(),
  });
}

function rgbTupleToHex(r: number, g: number, b: number): string {
  const h = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0");
  return `#${h(r)}${h(g)}${h(b)}`;
}

function lightenColor(hex: string, mix: number): string {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return "#f1f5f9";
  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);
  if ([r, g, b].some(Number.isNaN)) return "#f1f5f9";
  return rgbTupleToHex(
    r + (255 - r) * mix,
    g + (255 - g) * mix,
    b + (255 - b) * mix
  );
}

/**
 * Generates a clean, watermark-free 300 DPI matching back cover sampled from
 * the front cover's top & bottom palette with subtle decorative bokeh and sparkle accents.
 */
export async function generateMatchingBackCoverAsset(
  project: BookProjectV2
): Promise<BookAsset> {
  const bleedIn = project.bookFormat === "hardcover" ? 0.591 : Math.max(0.125, project.bleedIn || 0.125);
  const w = Math.min(2800, Math.round((project.trimWidthIn + bleedIn) * 300));
  const h = Math.min(3600, Math.round((project.trimHeightIn + bleedIn * 2) * 300));

  let topHex = "#e0f2fe";
  let midHex = "#fef3c7";
  let botHex = "#dcfce7";

  if (project.frontCover) {
    try {
      const img = await loadHtmlImage(project.frontCover.dataUrl);
      const s = document.createElement("canvas");
      s.width = 24;
      s.height = 24;
      const sctx = s.getContext("2d");
      if (sctx) {
        sctx.drawImage(img, 0, 0, 24, 24);
        const avgBand = (y0: number, y1: number) => {
          const d = sctx.getImageData(0, y0, 24, Math.max(1, y1 - y0)).data;
          let r = 0;
          let g = 0;
          let b = 0;
          let n = 0;
          for (let i = 0; i < d.length; i += 4) {
            r += d[i];
            g += d[i + 1];
            b += d[i + 2];
            n += 1;
          }
          return n ? rgbTupleToHex(r / n, g / n, b / n) : "#e2e8f0";
        };
        topHex = lightenColor(avgBand(0, 6), 0.35);
        midHex = lightenColor(avgBand(9, 15), 0.45);
        botHex = lightenColor(avgBand(18, 24), 0.25);
      }
    } catch {
      // Fallback pastel gradient already initialized
    }
  }

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas context unavailable.");

  const grad = ctx.createLinearGradient(0, 0, w * 0.25, h);
  grad.addColorStop(0, topHex);
  grad.addColorStop(0.55, midHex);
  grad.addColorStop(1, botHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle decorative translucent orbs for studio polish
  const orbs = [
    { x: 0.16, y: 0.14, r: 0.14, a: 0.22 },
    { x: 0.82, y: 0.22, r: 0.18, a: 0.2 },
    { x: 0.24, y: 0.72, r: 0.2, a: 0.18 },
    { x: 0.78, y: 0.86, r: 0.16, a: 0.2 },
  ];
  for (const orb of orbs) {
    ctx.fillStyle = `rgba(255, 255, 255, ${orb.a})`;
    ctx.beginPath();
    ctx.arc(w * orb.x, h * orb.y, Math.min(w, h) * orb.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Gentle corner border accent inside safe area
  const pad = Math.round(Math.min(w, h) * 0.055);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.65)";
  ctx.lineWidth = Math.max(4, Math.round(Math.min(w, h) * 0.003));
  ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);

  // Soft diamond sparkles away from barcode zone
  const stars = [
    [0.14, 0.12],
    [0.86, 0.1],
    [0.12, 0.52],
    [0.88, 0.44],
    [0.2, 0.88],
  ];
  ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
  for (const [sx, sy] of stars) {
    const cx = w * sx;
    const cy = h * sy;
    const sr = Math.round(Math.min(w, h) * 0.015);
    ctx.beginPath();
    ctx.moveTo(cx, cy - sr);
    ctx.quadraticCurveTo(cx, cy, cx + sr, cy);
    ctx.quadraticCurveTo(cx, cy, cx, cy + sr);
    ctx.quadraticCurveTo(cx, cy, cx - sr, cy);
    ctx.quadraticCurveTo(cx, cy, cx, cy - sr);
    ctx.fill();
  }

  const dataUrl = canvas.toDataURL("image/png");
  return dataUrlToBookAsset(dataUrl, "matching-back-cover.png", "image/png");
}

/**
 * Repairs common KDP full-bleed cover defects on a colored front or back cover:
 * - Trims accidental pure/near-white outer letterbox strips (up to 6% per edge)
 * - Upscales low-resolution covers cleanly toward 300 DPI print dimensions
 */
export async function autoRepairCoverAsset(
  asset: BookAsset,
  targetWidthPx: number,
  targetHeightPx: number
): Promise<{
  asset: BookAsset;
  trimmedWhiteEdges: boolean;
  upscaled: boolean;
}> {
  const img = await loadHtmlImage(asset.dataUrl);
  const srcW = img.naturalWidth || 1000;
  const srcH = img.naturalHeight || 1300;

  const src = document.createElement("canvas");
  src.width = srcW;
  src.height = srcH;
  const sctx = src.getContext("2d");
  if (!sctx) {
    return { asset, trimmedWhiteEdges: false, upscaled: false };
  }
  sctx.drawImage(img, 0, 0, srcW, srcH);

  // Detect solid near-white outer border strips (common AI/export mistake on covers)
  const data = sctx.getImageData(0, 0, srcW, srcH).data;
  const isNearWhite = (x: number, y: number) => {
    const idx = (y * srcW + x) * 4;
    return data[idx] > 246 && data[idx + 1] > 246 && data[idx + 2] > 246;
  };
  const maxX = Math.round(srcW * 0.06);
  const maxY = Math.round(srcH * 0.06);
  const rowWhiteRatio = (y: number) => {
    let white = 0;
    let total = 0;
    const step = Math.max(1, Math.floor(srcW / 120));
    for (let x = 0; x < srcW; x += step) {
      total += 1;
      if (isNearWhite(x, y)) white += 1;
    }
    return total ? white / total : 0;
  };
  const colWhiteRatio = (x: number) => {
    let white = 0;
    let total = 0;
    const step = Math.max(1, Math.floor(srcH / 120));
    for (let y = 0; y < srcH; y += step) {
      total += 1;
      if (isNearWhite(x, y)) white += 1;
    }
    return total ? white / total : 0;
  };

  let top = 0;
  while (top < maxY && rowWhiteRatio(top) > 0.96) top += 1;
  let bottom = srcH - 1;
  while (bottom > srcH - 1 - maxY && rowWhiteRatio(bottom) > 0.96) bottom -= 1;
  let left = 0;
  while (left < maxX && colWhiteRatio(left) > 0.96) left += 1;
  let right = srcW - 1;
  while (right > srcW - 1 - maxX && colWhiteRatio(right) > 0.96) right -= 1;

  const trimmedWhiteEdges = top > 0 || left > 0 || srcH - 1 - bottom > 0 || srcW - 1 - right > 0;
  const sx = trimmedWhiteEdges ? Math.min(srcW - 20, left) : 0;
  const sy = trimmedWhiteEdges ? Math.min(srcH - 20, top) : 0;
  const sw = trimmedWhiteEdges ? Math.max(20, right - sx + 1) : srcW;
  const sh = trimmedWhiteEdges ? Math.max(20, bottom - sy + 1) : srcH;

  const needsUpscale = Math.min(targetWidthPx / sw, targetHeightPx / sh) > 1.08;
  let outW = sw;
  let outH = sh;
  if (needsUpscale) {
    const factor = Math.min(2.5, Math.max(targetWidthPx / sw, targetHeightPx / sh));
    outW = Math.min(3400, Math.round(sw * factor));
    outH = Math.min(4200, Math.round(sh * factor));
  }

  if (!trimmedWhiteEdges && !needsUpscale) {
    return { asset, trimmedWhiteEdges: false, upscaled: false };
  }

  const out = document.createElement("canvas");
  out.width = outW;
  out.height = outH;
  const octx = out.getContext("2d");
  if (!octx) {
    return { asset, trimmedWhiteEdges: false, upscaled: false };
  }
  octx.imageSmoothingEnabled = true;
  octx.imageSmoothingQuality = "high";
  octx.drawImage(src, sx, sy, sw, sh, 0, 0, outW, outH);

  const nextUrl = out.toDataURL("image/png");
  const analysis = await analyzeImageDataUrl(nextUrl).catch(() => ({
    widthPx: outW,
    heightPx: outH,
    dHash: asset.dHash || "",
    marginScan: asset.marginScan,
  }));

  return {
    asset: {
      ...asset,
      dataUrl: nextUrl,
      mimeType: "image/png",
      widthPx: analysis.widthPx,
      heightPx: analysis.heightPx,
      hash: `${analysis.widthPx}x${analysis.heightPx}:${quickHash(nextUrl)}`,
      dHash: analysis.dHash,
      marginScan: analysis.marginScan,
    },
    trimmedWhiteEdges,
    upscaled: needsUpscale,
  };
}
