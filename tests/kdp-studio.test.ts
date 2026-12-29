import { describe, expect, it } from "vitest";
import { groupAnswerKeysAtBack, scanKdpCompliance } from "../app/lib/kdp-compliance";
import {
  auditKdpKeywords,
  calculateKdpRoyaltyForFormat,
  solvePriceForTargetRoyalty,
} from "../app/lib/kdp-math";
import { encodeEan13Bits, formatIsbnDisplay, validateIsbn13 } from "../app/lib/qr-barcode";
import {
  computeReadinessScore,
  computeWrapDimensions,
  findDuplicatePairs,
  getContrastTextColor,
  getKdpGutterIn,
  normalizeProject,
} from "../app/lib/studio-types";

function makeAsset(id: string, name: string, hash: string, dHash = "0000000000000000") {
  return {
    id,
    name,
    dataUrl: "data:image/png;base64,iVBORw0KGgo=",
    mimeType: "image/png" as const,
    widthPx: 2550,
    heightPx: 3300,
    hash,
    dHash,
    approved: true,
    promptNote: "",
    aiDisclosed: true,
  };
}

describe("KDP Wrap & Gutter Math", () => {
  it("computes standard paperback wrap dimensions and gutter", () => {
    const p = normalizeProject({
      id: "t1",
      title: "Test Book",
      trimWidthIn: 8.5,
      trimHeightIn: 11,
      paperStock: "white",
      includeBlankBacks: true,
      pages: Array.from({ length: 20 }, (_, i) => makeAsset(`p${i}`, `p${i}.png`, `h${i}`)),
    });
    const wrap = computeWrapDimensions(p);
    expect(wrap.estPages).toBe(40);
    expect(wrap.isEvenPageCount).toBe(true);
    expect(wrap.gutterIn).toBe(0.375);
    expect(wrap.spineIn).toBeCloseTo(40 * 0.002252, 4);
    expect(wrap.widthIn).toBeCloseTo(0.125 * 2 + 8.5 * 2 + wrap.spineIn, 4);
  });

  it("scales gutter with high page counts and supports hardcover boards", () => {
    expect(getKdpGutterIn(100)).toBe(0.375);
    expect(getKdpGutterIn(220)).toBe(0.5);
    expect(getKdpGutterIn(400)).toBe(0.625);
    expect(getKdpGutterIn(600)).toBe(0.75);

    const hc = normalizeProject({
      id: "hc",
      bookFormat: "hardcover",
      trimWidthIn: 6,
      trimHeightIn: 9,
      pages: Array.from({ length: 40 }, (_, i) => makeAsset(`p${i}`, `p${i}.png`, `h${i}`)),
    });
    const wrap = computeWrapDimensions(hc);
    expect(wrap.bleedIn).toBe(0.591);
    expect(wrap.spineIn).toBeGreaterThan(0.25);
  });
});

describe("ISBN-13 Validation & EAN-13 Encoding", () => {
  it("validates official ISBN-13 check digits and formats cleanly", () => {
    expect(validateIsbn13("978-0-306-40615-7").valid).toBe(true);
    expect(validateIsbn13("9780306406158").valid).toBe(false);
    expect(validateIsbn13("12345").valid).toBe(false);
    expect(formatIsbnDisplay("9780306406157")).toBe("978-0-30640-615-7");
  });

  it("encodes valid ISBN-13 into 95 EAN-13 modules", () => {
    const encoded = encodeEan13Bits("9780306406157");
    expect(encoded).not.toBeNull();
    expect(encoded!.bits.length).toBe(95);
    expect(encoded!.bits.startsWith("101")).toBe(true);
    expect(encoded!.bits.endsWith("101")).toBe(true);
  });
});

describe("Royalty Matrix & Goal Solver", () => {
  it("computes paperback vs hardcover and Expanded Distribution", () => {
    const p = normalizeProject({
      id: "roy",
      trimWidthIn: 8.5,
      trimHeightIn: 11,
      paperStock: "white",
      listing: {
        keywords: ["", "", "", "", "", "", ""],
        descriptionHtml: "",
        categories: "",
        marketplace: "US",
        listPrice: 12.99,
      },
      pages: Array.from({ length: 30 }, (_, i) => makeAsset(`p${i}`, `p${i}.png`, `h${i}`)),
    });
    const pb = calculateKdpRoyaltyForFormat(p, "paperback");
    const hc = calculateKdpRoyaltyForFormat(p, "hardcover", 19.99);
    expect(pb.royaltyRate).toBe(0.6);
    expect(pb.expandedEligible).toBe(true);
    expect(hc.printingCost).toBeGreaterThan(pb.printingCost);

    const solvedPrice = solvePriceForTargetRoyalty(p, 4.0);
    expect(calculateKdpRoyaltyForFormat(p, "paperback", solvedPrice).royaltyPerSale).toBeGreaterThanOrEqual(3.98);
  });
});

describe("Compliance Scanner, Keywords, Duplicates & Score", () => {
  it("flags restricted KDP terms and IP trademarks", () => {
    const p = normalizeProject({
      id: "comp",
      title: "Free #1 Bestseller Disney Coloring Book",
      listing: {
        keywords: ["amazon kindle gift", "", "", "", "", "", ""],
        descriptionHtml: "<p>Awesome!!</p>",
        categories: "",
        marketplace: "US",
        listPrice: 7.99,
      },
    });
    const issues = scanKdpCompliance(p);
    expect(issues.length).toBeGreaterThanOrEqual(3);
  });

  it("audits repeated keywords overlapping the book title", () => {
    const audit = auditKdpKeywords(
      ["cute animals gift", "activity animals kids", "", "", "", "", ""],
      "Cute Animal Coloring Book"
    );
    expect(audit.repeatedWords).toContain("cute");
    expect(audit.repeatedWords).toContain("animals");
  });

  it("detects exact and perceptual near-duplicate illustrations", () => {
    const pages = [
      makeAsset("1", "a.png", "same", "ffffffffffffffff"),
      makeAsset("2", "b.png", "same", "ffffffffffffffff"),
      makeAsset("3", "c.png", "diff1", "0000000000000000"),
      makeAsset("4", "d.png", "diff2", "0000000000000001"),
    ];
    const dups = findDuplicatePairs(pages);
    expect(dups.some((d) => d.kind === "exact")).toBe(true);
    expect(dups.some((d) => d.kind === "near" && d.distance === 1)).toBe(true);
  });

  it("groups answer keys and solution pages at the back of the book", () => {
    const res = groupAnswerKeysAtBack([
      { name: "maze-easy.png" },
      { name: "maze-easy-solution.png" },
      { name: "word-search.png" },
      { name: "word-search-answer-key.png" },
    ]);
    expect(res.movedCount).toBe(2);
    expect(res.reordered.map((x) => x.name)).toEqual([
      "maze-easy.png",
      "word-search.png",
      "maze-easy-solution.png",
      "word-search-answer-key.png",
    ]);
  });

  it("picks WCAG contrast ink and computes high readiness score on complete books", () => {
    expect(getContrastTextColor("#0f172a")).toBe("#ffffff");
    expect(getContrastTextColor("#f8fafc")).toBe("#0f172a");

    const p = normalizeProject({
      id: "ready",
      aiDisclosureNotes: "Reviewed manually.",
      frontCover: makeAsset("fc", "front.png", "fc"),
      backCover: makeAsset("bc", "back.png", "bc"),
      listing: {
        keywords: ["k1", "k2", "k3", "k4", "k5", "k6", "k7"],
        descriptionHtml: "<p>A wonderful coloring book for creative kids!</p>",
        categories: "Kids Coloring",
        marketplace: "US",
        listPrice: 9.99,
      },
      pages: Array.from({ length: 14 }, (_, i) =>
        makeAsset(`p${i}`, `p${i}.png`, `h${i}`, i.toString(16).padStart(16, "a"))
      ),
    });
    const report = computeReadinessScore(p);
    expect(report.score).toBeGreaterThanOrEqual(85);
  });

  it("flags faint bottom-right corner marks and exact hardcover page shortfalls", async () => {
    const { runQualityChecks } = await import("../app/lib/studio-types");
    const p = normalizeProject({
      id: "qa-test",
      bookFormat: "paperback",
      includeBlankBacks: true,
      pages: [
        {
          ...makeAsset("w1", "turtle.png", "wt1"),
          marginScan: {
            hasSafeMarginIntrusion: false,
            topDarkRatio: 0,
            bottomDarkRatio: 0,
            leftDarkRatio: 0,
            rightDarkRatio: 0,
            hasWhiteBleedEdge: true,
            hasCornerMark: true,
            cornerFaintGrayRatio: 0.05,
          },
        },
      ],
    });
    const findings = runQualityChecks(p);
    expect(findings.some((f) => f.id.startsWith("corner-mark-"))).toBe(true);
    expect(findings.some((f) => f.id === "min-pages-kdp" && f.detail.includes("11 more illustration"))).toBe(true);
  });

  it("defaults blankBackStyle to plain and preserves note/dark variants", () => {
    const def = normalizeProject({ id: "bb-default" });
    expect(def.blankBackStyle).toBe("plain");

    const note = normalizeProject({ id: "bb-note", blankBackStyle: "note" });
    expect(note.blankBackStyle).toBe("note");

    const dark = normalizeProject({ id: "bb-dark", blankBackStyle: "dark" });
    expect(dark.blankBackStyle).toBe("dark");
  });

  it("keeps interior PDF page count consistent across blankBackStyle modes", async () => {
    const { PDFDocument } = await import("pdf-lib");
    const { buildInteriorPdfBytes } = await import("../app/lib/pdf-exporter");
    // Valid 1x1 white PNG
    const tinyPng =
      "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X2ZkAAAAASUVORK5CYII=";
    const asset = {
      ...makeAsset("png1", "page-1.png", "p1"),
      dataUrl: tinyPng,
      widthPx: 1,
      heightPx: 1,
    };

    for (const style of ["plain", "note", "dark"] as const) {
      const p = normalizeProject({
        id: `pdf-${style}`,
        includeBlankBacks: true,
        blankBackStyle: style,
        pages: [asset],
      });
      const res = await buildInteriorPdfBytes(p, { imagesOnly: true });
      expect(res.pageCount).toBe(2);
      const parsed = await PDFDocument.load(res.bytes);
      expect(parsed.getPageCount()).toBe(2);
    }
  });

  it("defaults coverFitMode to cover and flags contain, placeholder author, and count mismatch", async () => {
    const { runQualityChecks } = await import("../app/lib/studio-types");
    const def = normalizeProject({ id: "cf-default" });
    expect(def.coverFitMode).toBe("cover");

    const p = normalizeProject({
      id: "cover-qa",
      title: "My First Cute Animal Colouring Book",
      subtitle: "40 Fun and Easy Pictures for Little Artists Ages 3-5",
      author: "Studio Author",
      coverFitMode: "contain",
      frontCover: makeAsset("fc", "front.png", "fc"),
      backCover: makeAsset("bc", "back.png", "bc"),
      pages: Array.from({ length: 10 }, (_, i) =>
        makeAsset(`p${i}`, `p${i}.png`, `h${i}`, i.toString(16).padStart(16, "b"))
      ),
    });
    const findings = runQualityChecks(p);
    expect(findings.some((f) => f.id === "cover-contain-bleed-risk")).toBe(true);
    expect(findings.some((f) => f.id === "placeholder-author")).toBe(true);
    expect(
      findings.some(
        (f) => f.id === "title-art-count-mismatch" && f.title.includes("40") && f.title.includes("10")
      )
    ).toBe(true);
  });

  it("exports a valid full-bleed clipped cover wrap PDF", async () => {
    const { PDFDocument } = await import("pdf-lib");
    const { buildWrapCoverPdfBytes } = await import("../app/lib/pdf-exporter");
    const tinyPng =
      "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X2ZkAAAAASUVORK5CYII=";
    const coverAsset = {
      ...makeAsset("c1", "cover.png", "c1"),
      dataUrl: tinyPng,
      widthPx: 1,
      heightPx: 1,
    };
    const p = normalizeProject({
      id: "wrap-test",
      coverFitMode: "cover",
      frontCover: coverAsset,
      backCover: coverAsset,
      pages: Array.from({ length: 12 }, (_, i) =>
        makeAsset(`p${i}`, `p${i}.png`, `h${i}`)
      ),
    });
    const bytes = await buildWrapCoverPdfBytes(p, "upload");
    const pdf = await PDFDocument.load(bytes);
    expect(pdf.getPageCount()).toBe(1);
    const { width, height } = pdf.getPage(0).getSize();
    // 8.5*2 + 0.125*2 + spine(24*0.002252) = ~17.304 in * 72 pt/in
    expect(width).toBeGreaterThan(17.2 * 72);
    expect(height).toBeCloseTo(11.25 * 72, 1);
  });

  it("computes cover effective DPI and flags low-resolution covers", async () => {
    const { getCoverEffectiveDpi, runQualityChecks } = await import("../app/lib/studio-types");
    const hiRes = {
      ...makeAsset("hi", "hi.png", "hi"),
      widthPx: 2588,
      heightPx: 3375,
    };
    const lowRes = {
      ...makeAsset("lo", "lo.png", "lo"),
      widthPx: 1000,
      heightPx: 1300,
    };
    expect(getCoverEffectiveDpi(hiRes, 8.5, 11, 0.125)).toBeGreaterThanOrEqual(299);
    expect(getCoverEffectiveDpi(lowRes, 8.5, 11, 0.125)).toBeLessThan(150);

    const p = normalizeProject({
      id: "lo-cov",
      coverFitMode: "cover",
      frontCover: lowRes,
      backCover: hiRes,
      pages: Array.from({ length: 12 }, (_, i) =>
        makeAsset(`p${i}`, `p${i}.png`, `h${i}`)
      ),
    });
    const findings = runQualityChecks(p);
    expect(findings.some((f) => f.id === "low-dpi-cover-front-cover")).toBe(true);
    expect(findings.some((f) => f.id === "low-dpi-cover-back-cover")).toBe(false);
  });

  it("analyzes fixable vs manual cover errors cleanly", async () => {
    const { analyzeCoverIssues } = await import("../app/lib/studio-types");
    const p = normalizeProject({
      id: "cov-issues",
      title: "Cute Book",
      subtitle: "40 Fun Pictures",
      author: "Studio Author",
      coverFitMode: "contain",
      drawSpineText: true,
      spineColorHex: "#0f172a",
      frontCover: {
        ...makeAsset("f1", "front.png", "f1"),
        widthPx: 900,
        heightPx: 1200,
        marginScan: {
          hasSafeMarginIntrusion: false,
          topDarkRatio: 0,
          bottomDarkRatio: 0,
          leftDarkRatio: 0,
          rightDarkRatio: 0,
          hasWhiteBleedEdge: true,
          hasSolidWhiteBorder: true,
        },
      },
      backCover: {
        ...makeAsset("b1", "pastel-back.png", "b1"),
        widthPx: 2588,
        heightPx: 3375,
        marginScan: {
          hasSafeMarginIntrusion: false,
          topDarkRatio: 0,
          bottomDarkRatio: 0,
          leftDarkRatio: 0,
          rightDarkRatio: 0,
          // Soft pastel cover has no dark pixels (<160) but NO solid white border
          hasWhiteBleedEdge: true,
          hasSolidWhiteBorder: false,
        },
      },
      pages: Array.from({ length: 10 }, (_, i) => makeAsset(`p${i}`, `p${i}.png`, `h${i}`)),
    });
    const issues = analyzeCoverIssues(p);
    const ids = issues.map((i) => i.id);
    expect(ids).not.toContain("missing-back");
    expect(ids).toContain("contain-fit");
    expect(ids).toContain("thin-spine-text");
    expect(ids).toContain("default-spine-color");
    expect(ids).toContain("low-dpi-front");
    expect(ids).toContain("white-edge-low-dpi-front");
    expect(ids).not.toContain("white-edge-low-dpi-back");
    expect(ids).toContain("placeholder-author");
    expect(ids).toContain("count-mismatch");
  });

  it("defaults coverPdfQuality to jpeg92 and preserves png", () => {
    expect(normalizeProject({ id: "q-def" }).coverPdfQuality).toBe("jpeg92");
    expect(normalizeProject({ id: "q-png", coverPdfQuality: "png" }).coverPdfQuality).toBe("png");
  });

  it("classifies ink complexity levels and defaults stampPageCaptions to false", async () => {
    const { getComplexityLevel } = await import("../app/lib/studio-types");
    expect(getComplexityLevel(undefined)).toBeNull();
    expect(getComplexityLevel(0.05)).toBe("simple");
    expect(getComplexityLevel(0.12)).toBe("medium");
    expect(getComplexityLevel(0.24)).toBe("detailed");
    expect(normalizeProject({ id: "cap-def" }).stampPageCaptions).toBe(false);
    expect(normalizeProject({ id: "cap-on", stampPageCaptions: true }).stampPageCaptions).toBe(true);
  });
});
