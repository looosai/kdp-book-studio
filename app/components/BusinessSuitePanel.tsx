"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Bookmark,
  Calculator,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileText,
  ShieldAlert,
  ShoppingBag,
  Sparkles,
  Tag,
  Trash2,
} from "lucide-react";
import { scanKdpCompliance } from "../lib/kdp-compliance";
import {
  auditKdpKeywords,
  buildKdpUploadSheetText,
  calculateKdpRoyalty,
  calculateKdpRoyaltyForFormat,
  solvePriceForTargetRoyalty,
} from "../lib/kdp-math";
import { triggerBlobDownload } from "../lib/pdf-exporter";
import type {
  BookFormat,
  BookProjectV2,
  MarketplaceCode,
  PaperStock,
} from "../lib/studio-types";

interface BusinessSuitePanelProps {
  project: BookProjectV2;
  onUpdate: (updater: (prev: BookProjectV2) => BookProjectV2) => void;
  onDownloadPacket: (filename: string) => void;
  onOpenAmazonPreview: () => void;
  onOpenAiStudio: () => void;
}

export function BusinessSuitePanel({
  project,
  onUpdate,
  onDownloadPacket,
  onOpenAmazonPreview,
  onOpenAiStudio,
}: BusinessSuitePanelProps) {
  const [copiedKey, setCopiedKey] = useState<string>("");
  const [targetRoyalty, setTargetRoyalty] = useState<number>(3.0);

  const royalty = useMemo(() => calculateKdpRoyalty(project), [project]);
  const pbComp = useMemo(
    () => calculateKdpRoyaltyForFormat(project, "paperback"),
    [project]
  );
  const hcComp = useMemo(
    () => calculateKdpRoyaltyForFormat(project, "hardcover", Math.max(project.listing.listPrice, 15.99)),
    [project]
  );
  const suggestedPrice = useMemo(
    () => solvePriceForTargetRoyalty(project, Math.max(0, targetRoyalty)),
    [project, targetRoyalty]
  );
  const kwAudit = useMemo(
    () => auditKdpKeywords(project.listing.keywords, project.title),
    [project.listing.keywords, project.title]
  );
  const complianceIssues = useMemo(() => scanKdpCompliance(project), [project]);

  const combinedTitleLen =
    (project.title || "").trim().length +
    (project.subtitle ? (project.subtitle || "").trim().length + 2 : 0);

  const plainDescPreview = useMemo(() => {
    return (project.listing.descriptionHtml || "")
      .replace(/<\/li>/gi, "\n")
      .replace(/<li[^>]*>/gi, "• ")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/p>/gi, "\n\n")
      .replace(/<[^>]+>/g, "")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .trim();
  }, [project.listing.descriptionHtml]);

  async function copyText(key: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((k) => (k === key ? "" : k)), 1500);
    } catch {
      // Clipboard blocked
    }
  }

  function handleExportUploadSheet() {
    const text = buildKdpUploadSheetText(project);
    const filename = "kdp-upload-sheet.txt";
    triggerBlobDownload(new Blob([text], { type: "text/plain;charset=utf-8" }), filename);
    onDownloadPacket(filename);
  }

  return (
    <div className="space-y-5">
      {/* Pro Royalty & Pricing Matrix */}
      <section className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-5 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Calculator className="h-5 w-5 text-indigo-600" />
            Pro KDP Royalty Matrix &amp; Goal Solver
          </h2>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onOpenAmazonPreview}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-amber-300 bg-amber-50 text-amber-900 text-xs font-semibold hover:bg-amber-100"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              Amazon Simulator
            </button>
            <button
              type="button"
              onClick={onOpenAiStudio}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
            >
              <Sparkles className="h-3.5 w-3.5" />
              AI Studio
            </button>
            <button
              type="button"
              onClick={handleExportUploadSheet}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
            >
              <Download className="h-3.5 w-3.5" />
              Upload Sheet (.txt)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <label className="space-y-1 text-xs">
            <span className="font-medium text-slate-600">Marketplace</span>
            <select
              value={project.listing.marketplace}
              onChange={(e) =>
                onUpdate((p) => ({
                  ...p,
                  listing: {
                    ...p.listing,
                    marketplace: e.target.value as MarketplaceCode,
                  },
                }))
              }
              className="w-full border border-slate-300 rounded-xl px-3 py-2 bg-white text-sm"
            >
              <option value="US">Amazon.com (USD)</option>
              <option value="UK">Amazon.co.uk (GBP)</option>
              <option value="DE">Amazon.de (EUR)</option>
              <option value="FR">Amazon.fr (EUR)</option>
              <option value="ES">Amazon.es (EUR)</option>
              <option value="IT">Amazon.it (EUR)</option>
              <option value="CA">Amazon.ca (CAD)</option>
            </select>
          </label>
          <label className="space-y-1 text-xs">
            <span className="font-medium text-slate-600">Format &amp; Ink</span>
            <div className="flex gap-1.5">
              <select
                value={project.bookFormat}
                onChange={(e) =>
                  onUpdate((p) => ({
                    ...p,
                    bookFormat: e.target.value as BookFormat,
                  }))
                }
                className="flex-1 border border-slate-300 rounded-xl px-2 py-2 bg-white text-xs"
              >
                <option value="paperback">Paperback</option>
                <option value="hardcover">Hardcover</option>
              </select>
              <select
                value={project.paperStock}
                onChange={(e) =>
                  onUpdate((p) => ({
                    ...p,
                    paperStock: e.target.value as PaperStock,
                  }))
                }
                className="flex-1 border border-slate-300 rounded-xl px-2 py-2 bg-white text-xs"
              >
                <option value="white">B&amp;W White</option>
                <option value="cream">B&amp;W Cream</option>
                <option value="color">Std Color</option>
                <option value="premium-color">Prem Color</option>
              </select>
            </div>
          </label>
          <label className="space-y-1 text-xs">
            <span className="font-medium text-slate-600">
              List Price ({royalty.currency})
            </span>
            <input
              type="number"
              step="0.01"
              min="0"
              value={project.listing.listPrice}
              onChange={(e) =>
                onUpdate((p) => ({
                  ...p,
                  listing: {
                    ...p.listing,
                    listPrice: Number.parseFloat(e.target.value) || 0,
                  },
                }))
              }
              className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
            />
          </label>
          <div
            className={`rounded-xl border p-3 ${
              royalty.isBelowMinimum
                ? "bg-rose-50 border-rose-200"
                : "bg-emerald-50 border-emerald-200"
            }`}
          >
            <p className="text-[11px] font-medium text-slate-600">
              Net Royalty ({Math.round(royalty.royaltyRate * 100)}%)
            </p>
            <p
              className={`text-xl font-bold ${
                royalty.isBelowMinimum ? "text-rose-700" : "text-emerald-800"
              }`}
            >
              {royalty.symbol}
              {royalty.royaltyPerSale.toFixed(2)}
            </p>
            <p className="text-[10px] text-slate-600">
              60% unlocks at {royalty.symbol}
              {royalty.thresholdFor60.toFixed(2)}+
            </p>
          </div>
        </div>

        {/* Dual-format & Expanded Distribution comparison */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
          <div className="rounded-xl border border-slate-200 overflow-hidden">
            <table className="w-full text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="px-3 py-2">Format / Channel</th>
                  <th className="px-3 py-2">Print Cost</th>
                  <th className="px-3 py-2">Min List</th>
                  <th className="px-3 py-2">Royalty/Sale</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="px-3 py-2 font-semibold">Paperback (Amazon)</td>
                  <td className="px-3 py-2">{pbComp.symbol}{pbComp.printingCost.toFixed(2)}</td>
                  <td className="px-3 py-2">{pbComp.symbol}{pbComp.minListPrice.toFixed(2)}</td>
                  <td className="px-3 py-2 font-bold text-emerald-700">
                    {pbComp.symbol}{pbComp.royaltyPerSale.toFixed(2)}
                  </td>
                </tr>
                <tr>
                  <td className="px-3 py-2 font-semibold">Expanded Dist. (40%)</td>
                  <td className="px-3 py-2">{pbComp.expandedEligible ? `${pbComp.symbol}${pbComp.printingCost.toFixed(2)}` : "N/A"}</td>
                  <td className="px-3 py-2">—</td>
                  <td className="px-3 py-2 font-semibold text-slate-700">
                    {pbComp.expandedEligible ? `${pbComp.symbol}${pbComp.expandedRoyaltyPerSale.toFixed(2)}` : "US/UK only"}
                  </td>
                </tr>
                <tr>
                  <td className="px-3 py-2 font-semibold">Hardcover (75p+ min)</td>
                  <td className="px-3 py-2">{hcComp.symbol}{hcComp.printingCost.toFixed(2)}</td>
                  <td className="px-3 py-2">{hcComp.symbol}{hcComp.minListPrice.toFixed(2)}</td>
                  <td className="px-3 py-2 font-bold text-indigo-700">
                    {hcComp.symbol}{hcComp.royaltyPerSale.toFixed(2)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Goal Solver + Monthly Sales Projection */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="flex items-center gap-2 font-semibold text-slate-700">
                <span>Target Royalty ({royalty.symbol}):</span>
                <input
                  type="number"
                  step="0.25"
                  min="0"
                  value={targetRoyalty}
                  onChange={(e) => setTargetRoyalty(Number(e.target.value) || 0)}
                  className="w-20 border border-slate-300 rounded-lg px-2 py-1 bg-white text-center"
                />
              </label>
              <button
                type="button"
                onClick={() =>
                  onUpdate((p) => ({
                    ...p,
                    listing: { ...p.listing, listPrice: suggestedPrice },
                  }))
                }
                className="px-3 py-1 rounded-lg bg-indigo-600 text-white font-semibold hover:bg-indigo-700"
              >
                Set Price: {royalty.symbol}{suggestedPrice.toFixed(2)}
              </button>
            </div>
            <div className="grid grid-cols-4 gap-2 text-center">
              {[10, 50, 100, 500].map((copies) => (
                <div key={copies} className="rounded-lg bg-white border border-slate-200 p-2">
                  <div className="text-[10px] text-slate-500">{copies}/mo</div>
                  <div className="font-bold text-slate-900">
                    {royalty.symbol}
                    {Math.round(copies * royalty.royaltyPerSale).toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
        <p className="text-[11px] text-slate-400">
          Approximate KDP regional print rates (includes 50%/60% royalty tiers, Hardcover surcharge, and Expanded Distribution 40%). Always verify final figures in Amazon KDP before publishing.
        </p>

        {/* Saved Pricing Scenarios */}
        <div className="pt-3 border-t border-slate-200 space-y-2 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-slate-700 flex items-center gap-1.5">
              <Bookmark className="h-3.5 w-3.5 text-indigo-600" />
              Saved Pricing Scenarios ({project.priceScenarios.length})
            </span>
            <button
              type="button"
              onClick={() =>
                onUpdate((p) => ({
                  ...p,
                  priceScenarios: [
                    {
                      id: `sc-${Date.now()}`,
                      label: `${royalty.marketplace} • ${p.bookFormat}`,
                      listPrice: royalty.listPrice,
                      marketplace: royalty.marketplace,
                      royaltyPerSale: royalty.royaltyPerSale,
                      createdAt: new Date().toLocaleDateString(),
                    },
                    ...p.priceScenarios.slice(0, 7),
                  ],
                }))
              }
              className="px-3 py-1 rounded-lg border bg-white hover:bg-slate-50 font-semibold"
            >
              Save Current Price
            </button>
          </div>
          {project.priceScenarios.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {project.priceScenarios.map((sc) => (
                <div
                  key={sc.id}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5"
                >
                  <button
                    type="button"
                    onClick={() =>
                      onUpdate((p) => ({
                        ...p,
                        listing: {
                          ...p.listing,
                          marketplace: sc.marketplace,
                          listPrice: sc.listPrice,
                        },
                      }))
                    }
                    className="font-semibold text-slate-800 hover:text-indigo-600"
                  >
                    {sc.label}: {sc.listPrice.toFixed(2)} (net {sc.royaltyPerSale.toFixed(2)})
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdate((p) => ({
                        ...p,
                        priceScenarios: p.priceScenarios.filter((x) => x.id !== sc.id),
                      }))
                    }
                    className="text-rose-500 hover:text-rose-700"
                    aria-label="Delete scenario"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Trademark & Restricted-Term Scanner */}
      <section className="bg-white border border-slate-200/80 rounded-2xl p-5 space-y-3 shadow-2xs">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <ShieldAlert className={`h-4 w-4 ${complianceIssues.length > 0 ? "text-amber-600" : "text-emerald-600"}`} />
          KDP Trademark &amp; Restricted-Term Scanner ({complianceIssues.length})
        </h3>
        {complianceIssues.length === 0 ? (
          <p className="text-xs text-emerald-700 font-medium flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4" />
            No obvious restricted terms, ranking claims, or trademark triggers found in your metadata.
          </p>
        ) : (
          <div className="space-y-2">
            {complianceIssues.map((iss) => (
              <div
                key={iss.id}
                className={`rounded-xl border px-3.5 py-2 text-xs ${
                  iss.severity === "risk"
                    ? "bg-rose-50 border-rose-200 text-rose-900"
                    : "bg-amber-50 border-amber-200 text-amber-900"
                }`}
              >
                <span className="font-bold">[{iss.field}] {iss.term}:</span> {iss.reason}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Amazon Listing & 7-Slot Keyword Studio */}
      <section className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-4 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Tag className="h-5 w-5 text-indigo-600" />
            Amazon Listing &amp; 7 Backend Keywords
          </h2>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span
              className={`px-2.5 py-1 rounded-lg font-semibold ${
                combinedTitleLen > 200
                  ? "bg-rose-100 text-rose-700"
                  : "bg-slate-100 text-slate-700"
              }`}
            >
              Title+Subtitle: {combinedTitleLen}/200
            </span>
            <span className="text-slate-500">{kwAudit.totalFilled}/7 slots</span>
            {kwAudit.repeatedWords.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  const banned = new Set(
                    project.title
                      .toLowerCase()
                      .replace(/[^a-z0-9\s]/g, " ")
                      .split(/\s+/)
                      .filter((w) => w.length > 2)
                  );
                  const used = new Set<string>();
                  const cleaned = project.listing.keywords.map((slot) => {
                    const words = slot
                      .split(/\s+/)
                      .filter((w) => {
                        const norm = w.toLowerCase().replace(/[^a-z0-9]/g, "");
                        if (norm.length <= 2) return true;
                        if (banned.has(norm) || used.has(norm)) return false;
                        used.add(norm);
                        return true;
                      });
                    return words.join(" ").trim();
                  });
                  onUpdate((p) => ({
                    ...p,
                    listing: { ...p.listing, keywords: cleaned },
                  }));
                }}
                className="px-2.5 py-1 rounded-lg border border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100 font-semibold"
              >
                Auto-Clean Repeats
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                void copyText(
                  "keywords",
                  project.listing.keywords.filter(Boolean).join("\n")
                )
              }
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border bg-white hover:bg-slate-50 font-medium"
            >
              {copiedKey === "keywords" ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              Copy Keywords
            </button>
          </div>
        </div>

        <label className="block space-y-1 text-xs">
          <span className="font-medium text-slate-600">Target KDP Categories</span>
          <input
            value={project.listing.categories}
            onChange={(e) =>
              onUpdate((p) => ({
                ...p,
                listing: { ...p.listing, categories: e.target.value },
              }))
            }
            className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
          />
        </label>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {kwAudit.slotReports.map((slot) => (
            <label key={slot.index} className="space-y-1 text-xs">
              <span className="flex items-center justify-between text-slate-600 font-medium">
                <span>Keyword Box #{slot.index + 1}</span>
                <span
                  className={
                    slot.tooLong ? "text-rose-600 font-semibold" : "text-slate-400"
                  }
                >
                  {slot.length}/50
                </span>
              </span>
              <input
                value={project.listing.keywords[slot.index] || ""}
                placeholder="e.g. toddler cute animal activity book"
                onChange={(e) => {
                  const nextVal = e.target.value;
                  onUpdate((p) => {
                    const nextKw = [...p.listing.keywords];
                    nextKw[slot.index] = nextVal;
                    return {
                      ...p,
                      listing: { ...p.listing, keywords: nextKw },
                    };
                  });
                }}
                className={`w-full border rounded-xl px-3 py-2 text-sm ${
                  slot.tooLong ? "border-rose-400 bg-rose-50/40" : "border-slate-300"
                }`}
              />
              {slot.duplicates.length > 0 && (
                <p className="text-[11px] text-amber-700 flex items-center gap-1">
                  <AlertTriangle className="h-3 w-3 shrink-0" />
                  Repeats title/other box word: {slot.duplicates.join(", ")}
                </p>
              )}
            </label>
          ))}
        </div>

        {kwAudit.repeatedWords.length === 0 && kwAudit.totalFilled > 0 && (
          <p className="text-xs text-emerald-700 flex items-center gap-1.5 font-medium">
            <CheckCircle2 className="h-4 w-4" />
            All backend keyword words are unique and do not waste title space.
          </p>
        )}

        <div className="space-y-2 pt-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold flex items-center gap-2 text-slate-800">
              <FileText className="h-4 w-4 text-indigo-600" />
              Book Description (Amazon KDP HTML)
            </h3>
            <button
              type="button"
              onClick={() => void copyText("desc", project.listing.descriptionHtml)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border bg-white hover:bg-slate-50 text-xs font-medium"
            >
              {copiedKey === "desc" ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              Copy HTML
            </button>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            <textarea
              rows={6}
              value={project.listing.descriptionHtml}
              onChange={(e) =>
                onUpdate((p) => ({
                  ...p,
                  listing: { ...p.listing, descriptionHtml: e.target.value },
                }))
              }
              className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono"
            />
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-700 whitespace-pre-wrap leading-relaxed overflow-y-auto max-h-44">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                Safe Rendered Preview
              </p>
              {plainDescPreview || "Start typing your description..."}
            </div>
          </div>
          <p className="text-[11px] text-slate-400">
            Supports KDP tags like &lt;p&gt;, &lt;strong&gt;, &lt;em&gt;, &lt;ul&gt;, &lt;li&gt;, and &lt;br&gt;. Use <strong>Amazon Simulator</strong> above to see rich formatted rendering.
          </p>
        </div>
      </section>
    </div>
  );
}
