export type SectionId =
  | "dashboard"
  | "projects"
  | "new-book"
  | "illustrations"
  | "interior-pdf"
  | "cover-designer"
  | "quality-check"
  | "listing-seo"
  | "downloads"
  | "settings";

export type PaperStock = "white" | "cream" | "color" | "premium-color";
export type BookFormat = "paperback" | "hardcover";
export type CoverFitMode = "contain" | "cover";
export type CoverPdfQuality = "jpeg92" | "png";
export type BorderFrameStyle = "none" | "thin" | "double" | "rounded" | "bold";
export type BlankBackStyle = "plain" | "note" | "dark";
export type MarketplaceCode = "US" | "UK" | "DE" | "FR" | "ES" | "IT" | "CA";
export type ExportKind =
  | "Interior PDF"
  | "Cover Upload PDF"
  | "Cover Proof PDF"
  | "Backup ZIP"
  | "3D Mockup PNG"
  | "KDP Upload Sheet";

export interface MarginScanResult {
  hasSafeMarginIntrusion: boolean;
  topDarkRatio: number;
  bottomDarkRatio: number;
  leftDarkRatio: number;
  rightDarkRatio: number;
  hasWhiteBleedEdge: boolean;
  hasSolidWhiteBorder?: boolean;
  hasCornerMark?: boolean;
  cornerFaintGrayRatio?: number;
  inkDensity?: number;
}

export function getComplexityLevel(
  inkDensity?: number
): "simple" | "medium" | "detailed" | null {
  if (typeof inkDensity !== "number" || Number.isNaN(inkDensity)) return null;
  if (inkDensity < 0.09) return "simple";
  if (inkDensity < 0.17) return "medium";
  return "detailed";
}

export interface BookAsset {
  id: string;
  name: string;
  dataUrl: string;
  storagePath?: string;
  mimeType: "image/png" | "image/jpeg";
  widthPx: number;
  heightPx: number;
  hash: string;
  dHash?: string;
  marginScan?: MarginScanResult;
  approved: boolean;
  caption?: string;
  promptNote: string;
  aiDisclosed: boolean;
}

export interface ExportRecord {
  id: string;
  filename: string;
  kind: ExportKind;
  pages: number;
  createdAt: string;
}

export interface LineArtCleanupSettings {
  enabled: boolean;
  grayscale: boolean;
  contrast: number; // 1.0 = normal, up to 2.2
  whitePoint: number; // 180..255 (pixels brighter than this snap to pure white)
  blackPoint: number; // 0..100 (pixels darker than this snap to pure black)
  borderStyle: BorderFrameStyle;
  removeCornerWatermark?: boolean;
}

export interface BookMatterSettings {
  includeBelongsTo: boolean;
  includeCopyright: boolean;
  includeColorTest: boolean;
  includeThankYou: boolean;
  copyrightYear: string;
  imprintName: string;
  thankYouNote: string;
  reviewUrl: string;
}

export interface CoverPanelTransform {
  scale: number; // 1.0 to 2.5
  offsetX: number; // -50 to 50 percent
  offsetY: number; // -50 to 50 percent
}

export interface ListingSeoSettings {
  keywords: string[]; // 7 KDP backend keyword slots (max 50 chars each)
  descriptionHtml: string;
  categories: string;
  marketplace: MarketplaceCode;
  listPrice: number;
}

export interface CoverTextOverlay {
  enabled: boolean;
  showTitle: boolean;
  showSubtitle: boolean;
  showAuthor: boolean;
  titlePosition: "top" | "center" | "bottom";
  titleScale: number; // 0.7..1.4
  ageBadge: string;
  badgeCorner: "top-right" | "top-left" | "bottom-right";
  textColorHex: string;
  textBackdrop?: boolean;
  backBlurb: string;
  backSampleCount: number; // 0..4 approved interior thumbnails on back cover
  backSampleLabel: string;
}

export interface CustomIsbnSettings {
  enabled: boolean;
  isbn13: string; // e.g. 9781234567897
  includePriceAddOn: boolean;
  priceCode: string; // e.g. 50999 for $9.99 USD
}

export interface QrCodeSettings {
  includeOnThankYou: boolean;
  includeOnBackCover: boolean;
  label: string;
}

export interface LaunchChecklist {
  interiorUploaded: boolean;
  coverApproved: boolean;
  proofOrdered: boolean;
  aplusSubmitted: boolean;
  publishedLive: boolean;
  targetLaunchDate: string;
}

export interface PriceScenario {
  id: string;
  label: string;
  listPrice: number;
  marketplace: MarketplaceCode;
  royaltyPerSale: number;
  createdAt: string;
}

export interface DuplicatePair {
  indexA: number;
  indexB: number;
  kind: "exact" | "near";
  distance: number; // 0 for exact, 1..6 for near dHash match
}

export interface ReadinessBreakdownItem {
  label: string;
  points: number;
  maxPoints: number;
  status: "good" | "warn" | "bad";
  hint: string;
}

export interface ReadinessReport {
  score: number; // 0..100
  grade: "A+" | "A" | "B" | "C" | "D";
  items: ReadinessBreakdownItem[];
}

export interface BrandPreset {
  id: string;
  name: string;
  author: string;
  imprintName: string;
  trimWidthIn: number;
  trimHeightIn: number;
  paperStock: PaperStock;
  includeBlankBacks: boolean;
  fullBleedArt: boolean;
  spineColorHex: string;
  cleanup: LineArtCleanupSettings;
  matter: BookMatterSettings;
  aiDisclosureNotes: string;
  createdAt: string;
}

export interface BookProjectV2 {
  id: string;
  title: string;
  subtitle: string;
  author: string;
  seriesName: string;
  volumeNumber: number;
  ageRange: string;
  language: string;
  theme: string;
  trimWidthIn: number;
  trimHeightIn: number;
  bookFormat: BookFormat;
  paperStock: PaperStock;
  bleedIn: number;
  includeBlankBacks: boolean;
  blankBackStyle: BlankBackStyle;
  fullBleedArt: boolean;
  autoPadEvenPages: boolean;
  stampPageCaptions?: boolean;
  coverFitMode: CoverFitMode;
  coverPdfQuality: CoverPdfQuality;
  spineOverrideIn: string;
  spineText: string;
  spineColorHex: string;
  drawSpineText: boolean;
  showBarcodeGuide: boolean;
  frontTransform: CoverPanelTransform;
  backTransform: CoverPanelTransform;
  cleanup: LineArtCleanupSettings;
  matter: BookMatterSettings;
  listing: ListingSeoSettings;
  coverText: CoverTextOverlay;
  customIsbn: CustomIsbnSettings;
  qrSettings: QrCodeSettings;
  launchChecklist: LaunchChecklist;
  priceScenarios: PriceScenario[];
  aiDisclosureNotes: string;
  status: string;
  updatedAt: string;
  pages: BookAsset[];
  frontCover: BookAsset | null;
  backCover: BookAsset | null;
  templateOverlayDataUrl: string | null;
  exports: ExportRecord[];
}

export interface TrimPreset {
  id: string;
  label: string;
  widthIn: number;
  heightIn: number;
}

export const TRIM_PRESETS: TrimPreset[] = [
  { id: "8.5x11", label: '8.5" × 11" (US Letter / Coloring)', widthIn: 8.5, heightIn: 11 },
  { id: "8.5x8.5", label: '8.5" × 8.5" (Square Kids)', widthIn: 8.5, heightIn: 8.5 },
  { id: "6x9", label: '6" × 9" (Trade Paperback)', widthIn: 6, heightIn: 9 },
  { id: "7x10", label: '7" × 10" (Workbook)', widthIn: 7, heightIn: 10 },
];

export const DEFAULT_CLEANUP: LineArtCleanupSettings = {
  enabled: false,
  grayscale: true,
  contrast: 1.35,
  whitePoint: 225,
  blackPoint: 45,
  borderStyle: "none",
  removeCornerWatermark: false,
};

export const DEFAULT_MATTER: BookMatterSettings = {
  includeBelongsTo: false,
  includeCopyright: false,
  includeColorTest: false,
  includeThankYou: false,
  copyrightYear: String(new Date().getFullYear()),
  imprintName: "",
  thankYouNote:
    "Thank you for coloring with us! We hope these pages brought lots of joy and creativity.",
  reviewUrl: "",
};

export const DEFAULT_TRANSFORM: CoverPanelTransform = {
  scale: 1,
  offsetX: 0,
  offsetY: 0,
};

export const DEFAULT_COVER_TEXT: CoverTextOverlay = {
  enabled: false,
  showTitle: true,
  showSubtitle: true,
  showAuthor: true,
  titlePosition: "top",
  titleScale: 1.0,
  ageBadge: "AGES 3–5",
  badgeCorner: "top-right",
  textColorHex: "#ffffff",
  textBackdrop: false,
  backBlurb:
    "Big, bold, easy-to-color illustrations designed to spark creativity, focus, and hours of screen-free fun!",
  backSampleCount: 0,
  backSampleLabel: "Look Inside!",
};

export const DEFAULT_CUSTOM_ISBN: CustomIsbnSettings = {
  enabled: false,
  isbn13: "",
  includePriceAddOn: false,
  priceCode: "50799",
};

export const DEFAULT_QR_SETTINGS: QrCodeSettings = {
  includeOnThankYou: true,
  includeOnBackCover: false,
  label: "Scan to leave a review!",
};

export const DEFAULT_LAUNCH_CHECKLIST: LaunchChecklist = {
  interiorUploaded: false,
  coverApproved: false,
  proofOrdered: false,
  aplusSubmitted: false,
  publishedLive: false,
  targetLaunchDate: "",
};

export const DEFAULT_LISTING: ListingSeoSettings = {
  keywords: ["", "", "", "", "", "", ""],
  descriptionHtml:
    "<p><strong>Make screen-free creativity fun!</strong> Big, bold, easy-to-color illustrations designed for little hands and big imaginations.</p><ul><li>Single-sided pages to reduce marker bleed-through</li><li>Clear black lines ideal for crayons, colored pencils, and markers</li><li>Perfect gift for birthdays, holidays, and travel</li></ul>",
  categories: "Children's Books › Activities, Crafts & Games › Coloring Books",
  marketplace: "US",
  listPrice: 7.99,
};

export function countMatterPages(matter: BookMatterSettings): number {
  let count = 0;
  if (matter.includeBelongsTo) count += 1;
  if (matter.includeCopyright) count += 1;
  if (matter.includeColorTest) count += 1;
  if (matter.includeThankYou) count += 1;
  return count;
}

export function normalizeProject(raw: Partial<BookProjectV2> & { id: string }): BookProjectV2 {
  const matter: BookMatterSettings = {
    ...DEFAULT_MATTER,
    ...(raw.matter || {}),
  };
  const cleanup: LineArtCleanupSettings = {
    ...DEFAULT_CLEANUP,
    ...(raw.cleanup || {}),
  };
  const listingKeywords = Array.isArray(raw.listing?.keywords)
    ? [...raw.listing.keywords, "", "", "", "", "", "", ""].slice(0, 7)
    : [...DEFAULT_LISTING.keywords];

  return {
    id: raw.id,
    title: raw.title ?? "Untitled Book",
    subtitle: raw.subtitle ?? "",
    author: raw.author ?? "Studio Author",
    seriesName: raw.seriesName ?? "",
    volumeNumber: raw.volumeNumber ?? 1,
    ageRange: raw.ageRange ?? "Ages 3-5",
    language: raw.language ?? "English",
    theme: raw.theme ?? "Cute animals",
    trimWidthIn: raw.trimWidthIn ?? 8.5,
    trimHeightIn: raw.trimHeightIn ?? 11,
    bookFormat: raw.bookFormat ?? "paperback",
    paperStock: raw.paperStock ?? "white",
    bleedIn: raw.bleedIn ?? 0.125,
    includeBlankBacks: raw.includeBlankBacks ?? true,
    blankBackStyle:
      raw.blankBackStyle === "note" || raw.blankBackStyle === "dark"
        ? raw.blankBackStyle
        : "plain",
    fullBleedArt: raw.fullBleedArt ?? false,
    autoPadEvenPages: raw.autoPadEvenPages ?? true,
    stampPageCaptions: raw.stampPageCaptions ?? false,
    coverFitMode: raw.coverFitMode ?? "cover",
    coverPdfQuality: raw.coverPdfQuality === "png" ? "png" : "jpeg92",
    spineOverrideIn: raw.spineOverrideIn ?? "",
    spineText: raw.spineText ?? raw.title ?? "",
    spineColorHex: raw.spineColorHex ?? "#0f172a",
    drawSpineText: raw.drawSpineText ?? false,
    showBarcodeGuide: raw.showBarcodeGuide ?? true,
    frontTransform: { ...DEFAULT_TRANSFORM, ...(raw.frontTransform || {}) },
    backTransform: { ...DEFAULT_TRANSFORM, ...(raw.backTransform || {}) },
    cleanup,
    matter,
    listing: {
      ...DEFAULT_LISTING,
      ...(raw.listing || {}),
      keywords: listingKeywords,
    },
    coverText: {
      ...DEFAULT_COVER_TEXT,
      ...(raw.coverText || {}),
    },
    customIsbn: {
      ...DEFAULT_CUSTOM_ISBN,
      ...(raw.customIsbn || {}),
    },
    qrSettings: {
      ...DEFAULT_QR_SETTINGS,
      ...(raw.qrSettings || {}),
    },
    launchChecklist: {
      ...DEFAULT_LAUNCH_CHECKLIST,
      ...(raw.launchChecklist || {}),
    },
    priceScenarios: Array.isArray(raw.priceScenarios) ? raw.priceScenarios : [],
    aiDisclosureNotes:
      raw.aiDisclosureNotes ??
      "External AI-generated coloring pages reviewed manually.",
    status: raw.status ?? "Needs Review",
    updatedAt: raw.updatedAt ?? "",
    pages: Array.isArray(raw.pages) ? raw.pages : [],
    frontCover: raw.frontCover ?? null,
    backCover: raw.backCover ?? null,
    templateOverlayDataUrl: raw.templateOverlayDataUrl ?? null,
    exports: Array.isArray(raw.exports) ? raw.exports : [],
  };
}

export function getKdpGutterIn(pageCount: number): number {
  if (pageCount <= 150) return 0.375;
  if (pageCount <= 300) return 0.5;
  if (pageCount <= 500) return 0.625;
  if (pageCount <= 700) return 0.75;
  return 0.875;
}

export interface WrapDimensions {
  contentPages: number;
  estPages: number;
  isEvenPageCount: boolean;
  gutterIn: number;
  spineIn: number;
  spineEligibleForText: boolean;
  bleedIn: number;
  widthIn: number;
  heightIn: number;
  widthPx300: number;
  heightPx300: number;
  spinePx300: number;
  panelPx300: number;
}

export function computeWrapDimensions(project: BookProjectV2): WrapDimensions {
  const approvedCount = project.pages.filter((p) => p.approved).length;
  const matterCount = countMatterPages(project.matter || DEFAULT_MATTER);
  const artPages = approvedCount * (project.includeBlankBacks ? 2 : 1);
  const matterPages =
    matterCount * (project.includeBlankBacks && project.matter?.includeBelongsTo ? 2 : 1);
  const rawTotal = artPages + (matterCount > 0 ? Math.max(matterCount, matterPages - (matterPages - matterCount)) : 0);
  // Exact match with pdf-exporter: BelongsTo & ColorTest get blank back when includeBlankBacks is on
  let exactMatterPages = 0;
  if (project.matter?.includeBelongsTo) {
    exactMatterPages += project.includeBlankBacks ? 2 : 1;
  }
  if (project.matter?.includeCopyright) {
    exactMatterPages += 1;
  }
  if (project.matter?.includeColorTest) {
    exactMatterPages += project.includeBlankBacks ? 2 : 1;
  }
  if (project.matter?.includeThankYou) {
    exactMatterPages += 1;
  }
  const contentPages = artPages + exactMatterPages;
  const paddedTotal =
    project.autoPadEvenPages && contentPages % 2 !== 0
      ? contentPages + 1
      : contentPages;
  const estPages = Math.max(24, paddedTotal || rawTotal);
  const isEvenPageCount = estPages % 2 === 0;
  const gutterIn = getKdpGutterIn(estPages);

  const override = Number.parseFloat(project.spineOverrideIn);
  const perPageIn =
    project.paperStock === "cream"
      ? 0.0025
      : project.paperStock === "color"
        ? 0.002347
        : project.paperStock === "premium-color"
          ? 0.002347
          : 0.002252;
  const isHardcover = project.bookFormat === "hardcover";
  // KDP hardcover case-wrap adds extra spine allowance & 0.591" wrap board margin per edge
  const spineIn =
    Number.isFinite(override) && override > 0
      ? override
      : estPages * perPageIn + (isHardcover ? 0.197 : 0);

  const bleedIn = isHardcover ? 0.591 : Math.max(0, project.bleedIn || 0.125);
  const boardOverhang = isHardcover ? 0.125 : 0;
  const widthIn = bleedIn * 2 + (project.trimWidthIn + boardOverhang) * 2 + spineIn;
  const heightIn = bleedIn * 2 + project.trimHeightIn + boardOverhang * 2;

  return {
    contentPages,
    estPages,
    isEvenPageCount,
    gutterIn,
    spineIn,
    spineEligibleForText: spineIn >= 0.06,
    bleedIn,
    widthIn,
    heightIn,
    widthPx300: Math.round(widthIn * 300),
    heightPx300: Math.round(heightIn * 300),
    spinePx300: Math.round(spineIn * 300),
    panelPx300: Math.round(project.trimWidthIn * 300),
  };
}

export function hammingDistanceHex(a?: string, b?: string): number {
  if (!a || !b || a.length !== b.length) return 999;
  let dist = 0;
  for (let i = 0; i < a.length; i += 1) {
    const xor = Number.parseInt(a[i], 16) ^ Number.parseInt(b[i], 16);
    dist += ((xor & 1) + ((xor >> 1) & 1) + ((xor >> 2) & 1) + ((xor >> 3) & 1));
  }
  return dist;
}

export interface QaFinding {
  id: string;
  severity: "pass" | "warn" | "error";
  title: string;
  detail: string;
  targetSection: SectionId;
  pageIndex?: number;
}

export function getEffectiveDpi(
  asset: BookAsset,
  trimWidthIn: number,
  trimHeightIn: number,
  fullBleed: boolean,
  bleedIn: number
): number {
  if (asset.widthPx <= 0 || asset.heightPx <= 0) return 0;
  const boxW = fullBleed ? trimWidthIn + bleedIn * 2 : Math.max(1, trimWidthIn - 1);
  const boxH = fullBleed ? trimHeightIn + bleedIn * 2 : Math.max(1, trimHeightIn - 1);
  const scale = Math.min(boxW / asset.widthPx, boxH / asset.heightPx);
  return Math.round(1 / Math.max(scale, 0.0001));
}

export interface CoverIssue {
  id: string;
  severity: "fixable" | "manual";
  label: string;
  detail: string;
}

/**
 * Inspects cover wrap settings, panel resolutions, white bleed edges, spine text eligibility,
 * and placeholder metadata so Cover Designer can display a live health bar with 1-click auto-fix.
 */
export function analyzeCoverIssues(project: BookProjectV2): CoverIssue[] {
  const issues: CoverIssue[] = [];
  const wrap = computeWrapDimensions(project);

  if (!project.frontCover) {
    issues.push({
      id: "missing-front",
      severity: "manual",
      label: "Front cover image missing",
      detail: "Upload a front cover PNG or JPG to complete the full KDP wrap.",
    });
  }
  if (!project.backCover) {
    issues.push({
      id: "missing-back",
      severity: "fixable",
      label: "Back cover missing",
      detail: "Auto-Fix can generate a matching 300 DPI watermark-free back cover.",
    });
  }
  if (project.coverFitMode === "contain" && (project.frontCover || project.backCover)) {
    issues.push({
      id: "contain-fit",
      severity: "fixable",
      label: "Fit mode is 'Contain' (white bleed strip risk)",
      detail: "Auto-Fix switches to 'Cover (bleed fill)' for seamless full-bleed wraps.",
    });
  }
  if (project.drawSpineText && !wrap.spineEligibleForText) {
    issues.push({
      id: "thin-spine-text",
      severity: "fixable",
      label: "Spine text enabled on thin book",
      detail: "Auto-Fix disables spine text so KDP won't reject or clip it below 79 pages.",
    });
  }
  if (project.frontCover && project.spineColorHex.toLowerCase() === "#0f172a") {
    issues.push({
      id: "default-spine-color",
      severity: "fixable",
      label: "Spine uses default dark slate color",
      detail: "Auto-Fix samples your cover's edge color for a seamless spine.",
    });
  }
  for (const [label, asset, id] of [
    ["Front cover", project.frontCover, "low-dpi-front"],
    ["Back cover", project.backCover, "low-dpi-back"],
  ] as const) {
    if (!asset) continue;
    const dpi = getCoverEffectiveDpi(asset, project.trimWidthIn, project.trimHeightIn, wrap.bleedIn);
    if (dpi > 0 && dpi < 240) {
      issues.push({
        id,
        severity: "fixable",
        label: `${label} is low-res (~${dpi} DPI)`,
        detail: `Auto-Fix upscales ${asset.name} cleanly to 300 DPI print size.`,
      });
    }
    if (asset.marginScan?.hasSolidWhiteBorder) {
      issues.push({
        id: `white-edge-${id}`,
        severity: "fixable",
        label: `${label} has a thin white outer border`,
        detail: `Auto-Fix trims accidental pure-white outer edges so bleed reaches the cut line.`,
      });
    }
  }
  const normAuthor = project.author.trim().toLowerCase();
  if (!normAuthor || normAuthor === "studio author") {
    issues.push({
      id: "placeholder-author",
      severity: "manual",
      label: "Placeholder author name ('Studio Author')",
      detail: "Update your real pen name or imprint in Settings before publishing.",
    });
  }
  const metaText = `${project.title} ${project.subtitle}`;
  const approvedCount = project.pages.filter((p) => p.approved).length;
  const match = metaText.match(
    /\b(\d{1,3})\s+(?:[a-z]+\s+){0,3}(?:pictures|illustrations|designs|drawings|coloring\s+pages|colouring\s+pages)\b/i
  );
  if (match && approvedCount > 0) {
    const claimed = Number.parseInt(match[1], 10);
    if (Number.isFinite(claimed) && claimed > approvedCount) {
      issues.push({
        id: "count-mismatch",
        severity: "manual",
        label: `Title claims ${claimed} pictures (${approvedCount} approved)`,
        detail: "Verify the count on your cover artwork matches the interior illustrations.",
      });
    }
  }
  return issues;
}

export function getCoverEffectiveDpi(
  asset: BookAsset,
  trimWidthIn: number,
  trimHeightIn: number,
  bleedIn: number
): number {
  if (asset.widthPx <= 0 || asset.heightPx <= 0) return 0;
  const panelW = Math.max(1, trimWidthIn + bleedIn);
  const panelH = Math.max(1, trimHeightIn + bleedIn * 2);
  // In "cover" bleed-fill mode, the tighter axis determines effective DPI
  const scale = Math.max(panelW / asset.widthPx, panelH / asset.heightPx);
  return Math.round(1 / Math.max(scale, 0.0001));
}

export function runQualityChecks(project: BookProjectV2): QaFinding[] {
  const findings: QaFinding[] = [];
  const approvedPages = project.pages.filter((p) => p.approved);
  const wrap = computeWrapDimensions(project);

  // 1. Approved pages & KDP format minimum check (24p paperback / 75p hardcover)
  const minKdpPages = project.bookFormat === "hardcover" ? 75 : 24;
  if (approvedPages.length === 0) {
    findings.push({
      id: "no-approved-pages",
      severity: "error",
      title: "No approved illustrations",
      detail:
        "Upload and approve at least one PNG or JPG page before exporting the interior PDF.",
      targetSection: "illustrations",
    });
  } else if (wrap.contentPages < minKdpPages) {
    const pagesNeeded = minKdpPages - wrap.contentPages;
    const artNeeded = Math.ceil(pagesNeeded / (project.includeBlankBacks ? 2 : 1));
    findings.push({
      id: "min-pages-kdp",
      severity: "warn",
      title: `Below KDP ${minKdpPages}-page ${project.bookFormat} minimum (${wrap.contentPages}p)`,
      detail: `Add about ${artNeeded} more illustration(s) (${pagesNeeded} pages needed)${
        project.includeBlankBacks ? "" : ", enable blank reverse pages,"
      } or toggle front/back matter to reach ${minKdpPages} pages.`,
      targetSection: "illustrations",
    });
  } else {
    findings.push({
      id: "approved-pages-ok",
      severity: "pass",
      title: `${approvedPages.length} approved pages ready`,
      detail: `Interior total: ${wrap.contentPages}p (${wrap.isEvenPageCount ? "even" : "odd"} • KDP gutter ${wrap.gutterIn.toFixed(3)}").`,
      targetSection: "illustrations",
    });
  }

  // 2. Even page count check
  if (approvedPages.length > 0 && wrap.contentPages % 2 !== 0) {
    findings.push({
      id: "odd-page-count",
      severity: project.autoPadEvenPages ? "pass" : "warn",
      title: project.autoPadEvenPages
        ? "Auto-padding odd page count to even"
        : "Odd interior page count",
      detail: project.autoPadEvenPages
        ? `Export will append 1 blank page so KDP receives ${wrap.contentPages + 1} pages.`
        : "KDP requires an even page count. Enable auto-pad in Interior PDF.",
      targetSection: "interior-pdf",
    });
  }

  // 3. Per-page effective DPI & margin intrusion scan
  const reqW = Math.round(project.trimWidthIn * 300);
  const reqH = Math.round(project.trimHeightIn * 300);
  project.pages.forEach((page, idx) => {
    if (!page.approved) return;
    const dpi = getEffectiveDpi(
      page,
      project.trimWidthIn,
      project.trimHeightIn,
      project.fullBleedArt,
      project.bleedIn
    );
    if (dpi > 0 && dpi < 240) {
      findings.push({
        id: `low-dpi-${page.id}`,
        severity: "warn",
        title: `Low effective DPI on Page ${idx + 1} (~${dpi} DPI)`,
        detail: `${page.name} is ${page.widthPx}×${page.heightPx}px; ~${reqW}×${reqH}px is recommended for crisp 300 DPI print.`,
        targetSection: "illustrations",
        pageIndex: idx,
      });
    }

    if (page.marginScan?.hasSafeMarginIntrusion && !project.fullBleedArt) {
      findings.push({
        id: `margin-intrusion-${page.id}`,
        severity: "warn",
        title: `Dark artwork near edge on Page ${idx + 1}`,
        detail:
          "Lines touch the outer 4% border strip. Review in Triage or enable line-art cleanup/border framing so nothing clips.",
        targetSection: "illustrations",
        pageIndex: idx,
      });
    } else if (page.marginScan?.hasWhiteBleedEdge && project.fullBleedArt) {
      findings.push({
        id: `bleed-gap-${page.id}`,
        severity: "warn",
        title: `White border on full-bleed Page ${idx + 1}`,
        detail:
          "Full-bleed mode is enabled, but this image has white edges. Turn off full-bleed or crop tighter.",
        targetSection: "illustrations",
        pageIndex: idx,
      });
    }

    if (page.marginScan?.hasCornerMark) {
      findings.push({
        id: `corner-mark-${page.id}`,
        severity: "warn",
        title: `Faint corner mark / watermark on Page ${idx + 1}`,
        detail:
          "Detected subtle light-gray residue in the bottom-right corner. Enable 'Clean corner AI marks' in Interior PDF to remove it without erasing black ink.",
        targetSection: "interior-pdf",
        pageIndex: idx,
      });
    }
  });

  // 4. Duplicate & perceptual near-duplicate detection
  const seenHashes = new Map<string, number>();
  for (let i = 0; i < project.pages.length; i += 1) {
    const p = project.pages[i];
    if (!p.approved) continue;
    const exactPrev = seenHashes.get(p.hash);
    if (typeof exactPrev === "number") {
      findings.push({
        id: `dup-exact-${p.id}`,
        severity: "warn",
        title: `Exact duplicate: Page ${i + 1} matches Page ${exactPrev + 1}`,
        detail: `${p.name} appears identical to an earlier approved page.`,
        targetSection: "illustrations",
        pageIndex: i,
      });
      continue;
    }
    seenHashes.set(p.hash, i);

    if (p.dHash) {
      for (let j = 0; j < i; j += 1) {
        const prev = project.pages[j];
        if (!prev.approved || !prev.dHash) continue;
        const dist = hammingDistanceHex(p.dHash, prev.dHash);
        if (dist <= 6) {
          findings.push({
            id: `dup-near-${p.id}-${prev.id}`,
            severity: "warn",
            title: `Near-duplicate art: Page ${i + 1} ≈ Page ${j + 1}`,
            detail: `Visual similarity score is very high (dHash distance ${dist}/64). Check in Triage view.`,
            targetSection: "illustrations",
            pageIndex: i,
          });
          break;
        }
      }
    }
  }

  // 5. Cover checks
  if (!project.frontCover || !project.backCover) {
    findings.push({
      id: "cover-assets",
      severity: "warn",
      title: "Cover artwork incomplete",
      detail:
        "Add both front and back cover images in Cover Designer for a full KDP wrap PDF.",
      targetSection: "cover-designer",
    });
  } else {
    findings.push({
      id: "cover-assets-ok",
      severity: "pass",
      title: "Front and back cover images attached",
      detail: `Wrap target: ${wrap.widthIn.toFixed(3)}" × ${wrap.heightIn.toFixed(3)}" (${wrap.widthPx300}×${wrap.heightPx300}px @ 300 DPI).`,
      targetSection: "cover-designer",
    });
  }

  if ((project.frontCover || project.backCover) && project.coverFitMode === "contain") {
    findings.push({
      id: "cover-contain-bleed-risk",
      severity: "warn",
      title: "Cover fit is 'Contain' (white bleed strip risk)",
      detail:
        "If cover artwork aspect ratio doesn't match the full-bleed wrap, 'Contain' leaves white borders near the spine or outer edges. Switch Fit to 'Cover (bleed fill)' in Cover Designer.",
      targetSection: "cover-designer",
    });
  }

  for (const [label, asset] of [
    ["Front cover", project.frontCover],
    ["Back cover", project.backCover],
  ] as const) {
    if (!asset) continue;
    const dpi = getCoverEffectiveDpi(
      asset,
      project.trimWidthIn,
      project.trimHeightIn,
      wrap.bleedIn
    );
    if (dpi > 0 && dpi < 240) {
      findings.push({
        id: `low-dpi-cover-${label.toLowerCase().replace(/\s+/g, "-")}`,
        severity: "warn",
        title: `${label} resolution is low (~${dpi} DPI)`,
        detail: `${asset.name} is ${asset.widthPx}×${asset.heightPx}px. Use Touch Up → Upscale to 300 DPI or upload a higher-resolution cover (~${Math.round((project.trimWidthIn + wrap.bleedIn) * 300)}×${Math.round((project.trimHeightIn + wrap.bleedIn * 2) * 300)}px).`,
        targetSection: "cover-designer",
      });
    }
  }

  const normalizedAuthor = project.author.trim().toLowerCase();
  if (!normalizedAuthor || normalizedAuthor === "studio author") {
    findings.push({
      id: "placeholder-author",
      severity: "warn",
      title: "Placeholder author name detected",
      detail:
        "Replace 'Studio Author' with your real pen name or imprint in Settings before publishing to KDP.",
      targetSection: "settings",
    });
  }

  const metaText = `${project.title} ${project.subtitle}`;
  const artClaimMatch = metaText.match(
    /\b(\d{1,3})\s+(?:[a-z]+\s+){0,3}(?:pictures|illustrations|designs|drawings|coloring\s+pages|colouring\s+pages)\b/i
  );
  if (artClaimMatch && approvedPages.length > 0) {
    const claimedCount = Number.parseInt(artClaimMatch[1], 10);
    if (Number.isFinite(claimedCount) && claimedCount > approvedPages.length) {
      findings.push({
        id: "title-art-count-mismatch",
        severity: "warn",
        title: `Title/subtitle claims ${claimedCount} pictures, but only ${approvedPages.length} approved`,
        detail:
          "KDP may reject listings or buyers may leave poor reviews if the cover/title count exceeds the actual illustrations in the interior PDF.",
        targetSection: "illustrations",
      });
    }
  }

  // 6. AI disclosure check
  if (!project.aiDisclosureNotes.trim()) {
    findings.push({
      id: "ai-disclosure-missing",
      severity: "warn",
      title: "AI disclosure notes empty",
      detail:
        "Amazon KDP asks whether content is AI-generated or AI-assisted during upload. Document your disclosure in Settings.",
      targetSection: "settings",
    });
  }

  return findings;
}

export interface KdpApprovalReport {
  approvedPagesCount: number;
  totalPagesCount: number;
  lowResPages: { index: number; name: string; widthPx: number; heightPx: number }[];
  hasFrontCover: boolean;
  hasBackCover: boolean;
  spineTextBlocked: boolean;
  hasDisclosureNotes: boolean;
  errors: QaFinding[];
  warnings: QaFinding[];
  canDownloadClean: boolean;
}

export function runKdpApprovalGate(project: BookProjectV2): KdpApprovalReport {
  const findings = runQualityChecks(project);
  const errors = findings.filter((f) => f.severity === "error");
  const warnings = findings.filter((f) => f.severity === "warn");

  const lowResPages = project.pages
    .map((p, index) => ({ p, index }))
    .filter(({ p }) => {
      if (!p.approved) return false;
      const dpi = getEffectiveDpi(
        p,
        project.trimWidthIn,
        project.trimHeightIn,
        project.fullBleedArt,
        project.bleedIn
      );
      return dpi > 0 && dpi < 240;
    })
    .map(({ p, index }) => ({
      index,
      name: p.name,
      widthPx: p.widthPx,
      heightPx: p.heightPx,
    }));

  const wrap = computeWrapDimensions(project);
  const spineTextBlocked = project.drawSpineText && !wrap.spineEligibleForText;

  return {
    approvedPagesCount: project.pages.filter((p) => p.approved).length,
    totalPagesCount: project.pages.length,
    lowResPages,
    hasFrontCover: Boolean(project.frontCover),
    hasBackCover: Boolean(project.backCover),
    spineTextBlocked,
    hasDisclosureNotes: project.aiDisclosureNotes.trim().length > 0,
    errors,
    warnings,
    canDownloadClean: errors.length === 0 && warnings.length === 0,
  };
}

/**
 * Picks crisp dark or light spine text using WCAG relative luminance.
 */
export function getContrastTextColor(bgHex: string): "#ffffff" | "#0f172a" {
  const clean = (bgHex || "").replace("#", "");
  if (clean.length !== 6) return "#ffffff";
  const r = Number.parseInt(clean.slice(0, 2), 16) / 255;
  const g = Number.parseInt(clean.slice(2, 4), 16) / 255;
  const b = Number.parseInt(clean.slice(4, 6), 16) / 255;
  if ([r, g, b].some((v) => Number.isNaN(v))) return "#ffffff";
  const toLinear = (c: number) =>
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  const lum = 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
  return lum > 0.45 ? "#0f172a" : "#ffffff";
}

/**
 * Finds all exact and perceptual near-duplicate pairs among pages.
 */
export function findDuplicatePairs(pages: BookAsset[]): DuplicatePair[] {
  const pairs: DuplicatePair[] = [];
  for (let i = 0; i < pages.length; i += 1) {
    for (let j = i + 1; j < pages.length; j += 1) {
      const a = pages[i];
      const b = pages[j];
      if (!a.approved || !b.approved) continue;
      if (a.hash && b.hash && a.hash === b.hash) {
        pairs.push({ indexA: i, indexB: j, kind: "exact", distance: 0 });
      } else if (a.dHash && b.dHash) {
        const dist = hammingDistanceHex(a.dHash, b.dHash);
        if (dist <= 6) {
          pairs.push({ indexA: i, indexB: j, kind: "near", distance: dist });
        }
      }
    }
  }
  return pairs;
}

/**
 * Computes a weighted 0–100 KDP Print-Readiness Score across 6 pillars.
 */
export function computeReadinessScore(project: BookProjectV2): ReadinessReport {
  const approved = project.pages.filter((p) => p.approved);
  const wrap = computeWrapDimensions(project);
  const duplicates = findDuplicatePairs(project.pages);

  // 1. Page count & structure (20 pts)
  let pagePts = 0;
  let pageStatus: "good" | "warn" | "bad" = "bad";
  let pageHint = "Approve at least 1 illustration.";
  if (approved.length > 0) {
    if (wrap.contentPages >= 24 && (wrap.isEvenPageCount || project.autoPadEvenPages)) {
      pagePts = 20;
      pageStatus = "good";
      pageHint = `${wrap.contentPages}p interior meets KDP minimum & even count.`;
    } else if (wrap.contentPages >= 24) {
      pagePts = 14;
      pageStatus = "warn";
      pageHint = "Enable auto-pad to make page count even.";
    } else {
      pagePts = 10;
      pageStatus = "warn";
      pageHint = `Currently ${wrap.contentPages}p (KDP minimum is 24p).`;
    }
  }

  // 2. Resolution / DPI (20 pts)
  const lowDpiCount = approved.filter((p) => {
    const dpi = getEffectiveDpi(
      p,
      project.trimWidthIn,
      project.trimHeightIn,
      project.fullBleedArt,
      project.bleedIn
    );
    return dpi > 0 && dpi < 240;
  }).length;
  const dpiPts =
    approved.length === 0
      ? 0
      : Math.max(0, Math.round(20 * (1 - lowDpiCount / approved.length)));
  const dpiStatus: "good" | "warn" | "bad" =
    approved.length === 0 ? "bad" : lowDpiCount === 0 ? "good" : "warn";
  const dpiHint =
    approved.length === 0
      ? "No pages scanned yet."
      : lowDpiCount === 0
        ? "All approved pages look sharp for print."
        : `${lowDpiCount} page(s) below ~240 effective DPI.`;

  // 3. Margins & Bleed cleanliness (15 pts)
  const edgeIssues = approved.filter((p) =>
    project.fullBleedArt
      ? p.marginScan?.hasWhiteBleedEdge
      : p.marginScan?.hasSafeMarginIntrusion
  ).length;
  const marginPts =
    approved.length === 0
      ? 0
      : Math.max(0, Math.round(15 * (1 - edgeIssues / approved.length)));
  const marginStatus: "good" | "warn" | "bad" =
    approved.length === 0 ? "bad" : edgeIssues === 0 ? "good" : "warn";
  const marginHint =
    approved.length === 0
      ? "No margin scans yet."
      : edgeIssues === 0
        ? "Clean outer margins across approved pages."
        : `${edgeIssues} page(s) show edge/bleed warnings.`;

  // 4. Uniqueness / Duplicates (10 pts)
  const dupPts = duplicates.length === 0 ? 10 : Math.max(0, 10 - duplicates.length * 4);
  const dupStatus: "good" | "warn" | "bad" =
    duplicates.length === 0 ? "good" : duplicates.some((d) => d.kind === "exact") ? "bad" : "warn";
  const dupHint =
    duplicates.length === 0
      ? "No duplicate illustrations detected."
      : `${duplicates.length} duplicate/near-duplicate pair(s) found.`;

  // 5. Cover Artwork (20 pts)
  const hasFront = Boolean(project.frontCover);
  const hasBack = Boolean(project.backCover);
  const spineOk = !project.drawSpineText || wrap.spineEligibleForText;
  const coverPts = (hasFront ? 9 : 0) + (hasBack ? 9 : 0) + (spineOk ? 2 : 0);
  const coverStatus: "good" | "warn" | "bad" =
    hasFront && hasBack && spineOk ? "good" : hasFront || hasBack ? "warn" : "bad";
  const coverHint =
    hasFront && hasBack && spineOk
      ? "Front, back & spine rules look great."
      : "Attach both front and back cover artwork.";

  // 6. Metadata, Listing SEO & AI Disclosure (15 pts)
  const filledKw = project.listing.keywords.filter((k) => k.trim().length > 0).length;
  const hasDisclosure = project.aiDisclosureNotes.trim().length > 0;
  const hasDesc = project.listing.descriptionHtml.trim().length > 20;
  const seoPts =
    Math.min(7, filledKw) + (hasDisclosure ? 5 : 0) + (hasDesc ? 3 : 0);
  const seoStatus: "good" | "warn" | "bad" =
    seoPts >= 13 ? "good" : seoPts >= 8 ? "warn" : "bad";
  const seoHint = `${filledKw}/7 keywords • Disclosure: ${hasDisclosure ? "OK" : "Missing"}.`;

  const items: ReadinessBreakdownItem[] = [
    { label: "Page Count & Parity", points: pagePts, maxPoints: 20, status: pageStatus, hint: pageHint },
    { label: "Print Resolution", points: dpiPts, maxPoints: 20, status: dpiStatus, hint: dpiHint },
    { label: "Margins & Bleed", points: marginPts, maxPoints: 15, status: marginStatus, hint: marginHint },
    { label: "Art Uniqueness", points: dupPts, maxPoints: 10, status: dupStatus, hint: dupHint },
    { label: "Cover Wrap", points: coverPts, maxPoints: 20, status: coverStatus, hint: coverHint },
    { label: "SEO & AI Disclosure", points: seoPts, maxPoints: 15, status: seoStatus, hint: seoHint },
  ];

  const score = items.reduce((sum, item) => sum + item.points, 0);
  const grade: ReadinessReport["grade"] =
    score >= 95 ? "A+" : score >= 85 ? "A" : score >= 70 ? "B" : score >= 50 ? "C" : "D";

  return { score, grade, items };
}
