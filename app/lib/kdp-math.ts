import {
  computeWrapDimensions,
  countMatterPages,
  type BookFormat,
  type BookProjectV2,
  type MarketplaceCode,
} from "./studio-types";

export interface BarcodeZoneIn {
  widthIn: number;
  heightIn: number;
  offsetRightIn: number;
  offsetBottomIn: number;
}

export const KDP_BARCODE_ZONE: BarcodeZoneIn = {
  widthIn: 2.0,
  heightIn: 1.2,
  offsetRightIn: 0.25,
  offsetBottomIn: 0.25,
};

export interface RoyaltyBreakdown {
  marketplace: MarketplaceCode;
  domain: string;
  currency: string;
  symbol: string;
  format: BookFormat;
  printingCost: number;
  minListPrice: number;
  royaltyRate: number;
  royaltyPerSale: number;
  expandedRoyaltyPerSale: number;
  expandedEligible: boolean;
  listPrice: number;
  isBelowMinimum: boolean;
  thresholdFor60: number;
}

export const MARKETPLACE_META: Record<
  MarketplaceCode,
  {
    domain: string;
    currency: string;
    symbol: string;
    fxFromUsd: number;
    fixedBw: number;
    perPageBw: number;
    fixedStdColor: number;
    perPageStdColor: number;
    fixedPremColor: number;
    perPagePremColor: number;
    thresholdFor60: number;
    hardcoverSurcharge: number;
  }
> = {
  US: {
    domain: "amazon.com",
    currency: "USD",
    symbol: "$",
    fxFromUsd: 1,
    fixedBw: 1.0,
    perPageBw: 0.012,
    fixedStdColor: 1.0,
    perPageStdColor: 0.0255,
    fixedPremColor: 1.0,
    perPagePremColor: 0.065,
    thresholdFor60: 9.99,
    hardcoverSurcharge: 4.65,
  },
  UK: {
    domain: "amazon.co.uk",
    currency: "GBP",
    symbol: "£",
    fxFromUsd: 0.79,
    fixedBw: 0.85,
    perPageBw: 0.01,
    fixedStdColor: 0.85,
    perPageStdColor: 0.02,
    fixedPremColor: 0.85,
    perPagePremColor: 0.052,
    thresholdFor60: 7.99,
    hardcoverSurcharge: 3.7,
  },
  DE: {
    domain: "amazon.de",
    currency: "EUR",
    symbol: "€",
    fxFromUsd: 0.92,
    fixedBw: 0.75,
    perPageBw: 0.012,
    fixedStdColor: 0.75,
    perPageStdColor: 0.024,
    fixedPremColor: 0.75,
    perPagePremColor: 0.06,
    thresholdFor60: 9.99,
    hardcoverSurcharge: 4.25,
  },
  FR: {
    domain: "amazon.fr",
    currency: "EUR",
    symbol: "€",
    fxFromUsd: 0.92,
    fixedBw: 0.75,
    perPageBw: 0.012,
    fixedStdColor: 0.75,
    perPageStdColor: 0.024,
    fixedPremColor: 0.75,
    perPagePremColor: 0.06,
    thresholdFor60: 9.99,
    hardcoverSurcharge: 4.25,
  },
  ES: {
    domain: "amazon.es",
    currency: "EUR",
    symbol: "€",
    fxFromUsd: 0.92,
    fixedBw: 0.75,
    perPageBw: 0.012,
    fixedStdColor: 0.75,
    perPageStdColor: 0.024,
    fixedPremColor: 0.75,
    perPagePremColor: 0.06,
    thresholdFor60: 9.99,
    hardcoverSurcharge: 4.25,
  },
  IT: {
    domain: "amazon.it",
    currency: "EUR",
    symbol: "€",
    fxFromUsd: 0.92,
    fixedBw: 0.75,
    perPageBw: 0.012,
    fixedStdColor: 0.75,
    perPageStdColor: 0.024,
    fixedPremColor: 0.75,
    perPagePremColor: 0.06,
    thresholdFor60: 9.99,
    hardcoverSurcharge: 4.25,
  },
  CA: {
    domain: "amazon.ca",
    currency: "CAD",
    symbol: "C$",
    fxFromUsd: 1.36,
    fixedBw: 1.25,
    perPageBw: 0.017,
    fixedStdColor: 1.25,
    perPageStdColor: 0.036,
    fixedPremColor: 1.25,
    perPagePremColor: 0.088,
    thresholdFor60: 13.99,
    hardcoverSurcharge: 6.3,
  },
};

export function calculateKdpRoyaltyForFormat(
  project: BookProjectV2,
  format: BookFormat,
  overridePrice?: number,
  overrideMp?: MarketplaceCode
): RoyaltyBreakdown {
  const wrap = computeWrapDimensions({ ...project, bookFormat: format });
  const mp = overrideMp || project.listing.marketplace || "US";
  const cfg = MARKETPLACE_META[mp];
  const isLargeTrim = project.trimWidthIn > 6.12 || project.trimHeightIn > 9;
  const pages = format === "hardcover" ? Math.max(75, wrap.estPages) : Math.max(24, wrap.estPages);

  let printingCost = 0;
  if (project.paperStock === "premium-color") {
    printingCost =
      cfg.fixedPremColor + pages * cfg.perPagePremColor * (isLargeTrim ? 1.15 : 1);
  } else if (project.paperStock === "color") {
    printingCost =
      cfg.fixedStdColor + pages * cfg.perPageStdColor * (isLargeTrim ? 1.15 : 1);
  } else if (pages <= 108 && format === "paperback") {
    const baseFlat = isLargeTrim ? 2.84 : 2.3;
    printingCost = baseFlat * cfg.fxFromUsd;
  } else {
    printingCost =
      cfg.fixedBw + pages * cfg.perPageBw * (isLargeTrim ? 1.4 : 1);
  }

  if (format === "hardcover") {
    printingCost += cfg.hardcoverSurcharge;
  }

  printingCost = Math.round(printingCost * 100) / 100;
  const listPrice = Math.max(0, Number(overridePrice ?? project.listing.listPrice) || 0);
  const royaltyRate = listPrice >= cfg.thresholdFor60 ? 0.6 : 0.5;
  const minListPrice = Math.ceil((printingCost / royaltyRate) * 100) / 100;
  const royaltyPerSale = Math.max(
    0,
    Math.round((listPrice * royaltyRate - printingCost) * 100) / 100
  );

  // Expanded Distribution (paperback B&W/color US/UK primarily, 40% royalty)
  const expandedEligible = format === "paperback" && (mp === "US" || mp === "UK");
  const expandedRoyaltyPerSale = expandedEligible
    ? Math.max(0, Math.round((listPrice * 0.4 - printingCost) * 100) / 100)
    : 0;

  return {
    marketplace: mp,
    domain: cfg.domain,
    currency: cfg.currency,
    symbol: cfg.symbol,
    format,
    printingCost,
    minListPrice,
    royaltyRate,
    royaltyPerSale,
    expandedRoyaltyPerSale,
    expandedEligible,
    listPrice,
    isBelowMinimum: listPrice < minListPrice,
    thresholdFor60: cfg.thresholdFor60,
  };
}

export function calculateKdpRoyalty(project: BookProjectV2): RoyaltyBreakdown {
  return calculateKdpRoyaltyForFormat(project, project.bookFormat || "paperback");
}

/**
 * Solves the recommended list price needed to hit a target net royalty per sale.
 */
export function solvePriceForTargetRoyalty(
  project: BookProjectV2,
  targetRoyalty: number
): number {
  const base = calculateKdpRoyalty(project);
  const mpCfg = MARKETPLACE_META[base.marketplace];
  const try60 = (base.printingCost + targetRoyalty) / 0.6;
  if (try60 >= mpCfg.thresholdFor60) {
    return Math.ceil(try60 * 100) / 100;
  }
  const try50 = (base.printingCost + targetRoyalty) / 0.5;
  return Math.ceil(Math.min(try50, mpCfg.thresholdFor60) * 100) / 100;
}

export interface KeywordAudit {
  slotReports: {
    index: number;
    value: string;
    length: number;
    tooLong: boolean;
    duplicates: string[];
  }[];
  totalFilled: number;
  repeatedWords: string[];
}

export function auditKdpKeywords(keywords: string[], title = ""): KeywordAudit {
  const titleWords = new Set(
    title
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 2)
  );
  const wordCounts = new Map<string, number>();

  const normalized = [...keywords, "", "", "", "", "", "", ""].slice(0, 7);
  for (const slot of normalized) {
    const words = slot
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 2);
    for (const w of words) {
      wordCounts.set(w, (wordCounts.get(w) ?? 0) + 1);
    }
  }

  const repeatedWords: string[] = [];
  wordCounts.forEach((count, word) => {
    if (count > 1 || titleWords.has(word)) {
      repeatedWords.push(word);
    }
  });

  const slotReports = normalized.map((raw, index) => {
    const value = raw.trim();
    const words = value
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 2);
    const duplicates = Array.from(
      new Set(words.filter((w) => (wordCounts.get(w) ?? 0) > 1 || titleWords.has(w)))
    );
    return {
      index,
      value,
      length: value.length,
      tooLong: value.length > 50,
      duplicates,
    };
  });

  return {
    slotReports,
    totalFilled: slotReports.filter((s) => s.value.length > 0).length,
    repeatedWords: Array.from(new Set(repeatedWords)),
  };
}

export function buildKdpUploadSheetText(project: BookProjectV2): string {
  const wrap = computeWrapDimensions(project);
  const royalty = calculateKdpRoyalty(project);
  const hcRoyalty = calculateKdpRoyaltyForFormat(project, "hardcover");
  const approvedCount = project.pages.filter((p) => p.approved).length;
  const matterCount = countMatterPages(project.matter);
  const lines = [
    "========================================",
    "KDP BOOK STUDIO — UPLOAD PACKET",
    "========================================",
    `Generated: ${new Date().toISOString()}`,
    "",
    "1. BOOK METADATA",
    `Title: ${project.title}`,
    `Subtitle: ${project.subtitle || "(none)"}`,
    `Author: ${project.author}`,
    `Format: ${project.bookFormat}`,
    `Age Range: ${project.ageRange}`,
    `Language: ${project.language}`,
    `Theme: ${project.theme}`,
    `Categories: ${project.listing.categories}`,
    project.customIsbn?.enabled ? `Custom ISBN-13: ${project.customIsbn.isbn13}` : "ISBN: Free KDP ISBN",
    "",
    "2. PRINT SPECIFICATIONS",
    `Trim Size: ${project.trimWidthIn}" × ${project.trimHeightIn}"`,
    `Paper Stock: ${project.paperStock}`,
    `Full-Bleed Interior: ${project.fullBleedArt ? "Yes (Bleed)" : "No (0.5\" safe margin)"}`,
    `Blank Reverse Pages: ${project.includeBlankBacks ? "Yes" : "No"}`,
    `Approved Art Pages: ${approvedCount}`,
    `Front/Back Matter Pages Enabled: ${matterCount}`,
    `Final Est. Interior Pages: ${wrap.estPages} (${wrap.isEvenPageCount ? "Even" : "Odd"})`,
    `Recommended Inside Gutter: ${wrap.gutterIn.toFixed(3)}"`,
    `Spine Width (est.): ${wrap.spineIn.toFixed(3)}" (Text eligible: ${wrap.spineEligibleForText ? "Yes" : "No"})`,
    `Full Wrap Cover Size: ${wrap.widthIn.toFixed(3)}" × ${wrap.heightIn.toFixed(3)}" (${wrap.widthPx300}×${wrap.heightPx300}px @ 300 DPI)`,
    `Spine Background Color: ${project.spineColorHex}`,
    "",
    "3. PRICING & ROYALTY ESTIMATE",
    `Marketplace: ${royalty.domain}`,
    `List Price: ${royalty.symbol}${royalty.listPrice.toFixed(2)}`,
    `Est. Printing Cost (${project.bookFormat}): ${royalty.symbol}${royalty.printingCost.toFixed(2)}`,
    `Min List Price: ${royalty.symbol}${royalty.minListPrice.toFixed(2)}`,
    `Est. Royalty (${Math.round(royalty.royaltyRate * 100)}%): ${royalty.symbol}${royalty.royaltyPerSale.toFixed(2)} / sale`,
    `Hardcover Alt Printing Cost (75p+ min): ${hcRoyalty.symbol}${hcRoyalty.printingCost.toFixed(2)}`,
    "",
    "4. BACKEND KEYWORDS (7 SLOTS, MAX 50 CHARS)",
    ...project.listing.keywords.map((k, i) => `  [${i + 1}] ${k || "(empty)"}`),
    "",
    "5. AMAZON DESCRIPTION (HTML)",
    project.listing.descriptionHtml,
    "",
    "6. AI DISCLOSURE NOTES (KDP QUESTIONNAIRE)",
    project.aiDisclosureNotes || "(none recorded)",
    `Total AI-Disclosed Pages: ${project.pages.filter((p) => p.aiDisclosed).length}/${project.pages.length}`,
  ];
  return lines.join("\n");
}
