"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { ShoppingBag, Star, X } from "lucide-react";
import {
  exportAPlusHeroPngBlob,
  exportAPlusLookInsidePngBlob,
} from "../lib/image-tools";
import { calculateKdpRoyaltyForFormat } from "../lib/kdp-math";
import { computeWrapDimensions, type BookProjectV2 } from "../lib/studio-types";

interface AmazonPreviewModalProps {
  project: BookProjectV2;
  onClose: () => void;
}

/**
 * Safely converts basic KDP HTML tags into React elements without dangerouslySetInnerHTML.
 */
function parseSafeInline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const regex = /<(strong|b|em|i)>([\s\S]*?)<\/\1>|<br\s*\/?>/gi;
  let last = 0;
  let match: RegExpExecArray | null;
  let idx = 0;
  while ((match = regex.exec(text)) !== null) {
    if (match.index > last) {
      nodes.push(text.slice(last, match.index).replace(/<[^>]+>/g, ""));
    }
    if (!match[1]) {
      nodes.push(<br key={`${keyPrefix}-br-${idx++}`} />);
    } else if (match[1].toLowerCase() === "strong" || match[1].toLowerCase() === "b") {
      nodes.push(
        <strong key={`${keyPrefix}-b-${idx++}`} className="font-semibold text-slate-900">
          {match[2].replace(/<[^>]+>/g, "")}
        </strong>
      );
    } else {
      nodes.push(
        <em key={`${keyPrefix}-i-${idx++}`} className="italic">
          {match[2].replace(/<[^>]+>/g, "")}
        </em>
      );
    }
    last = regex.lastIndex;
  }
  if (last < text.length) {
    nodes.push(text.slice(last).replace(/<[^>]+>/g, ""));
  }
  return nodes;
}

function renderSafeKdpHtml(html: string): ReactNode[] {
  const blocks: ReactNode[] = [];
  const blockRegex = /<(ul|ol)>([\s\S]*?)<\/\1>|<p>([\s\S]*?)<\/p>/gi;
  let last = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = blockRegex.exec(html)) !== null) {
    if (match.index > last) {
      const leftover = html.slice(last, match.index).replace(/<[^>]+>/g, "").trim();
      if (leftover) {
        blocks.push(
          <p key={`txt-${idx++}`} className="text-sm text-slate-700 leading-relaxed">
            {leftover}
          </p>
        );
      }
    }
    const tag = (match[1] || "p").toLowerCase();
    if (tag === "ul" || tag === "ol") {
      const liMatches = Array.from(match[2].matchAll(/<li[^>]*>([\s\S]*?)<\/li>/gi));
      const ListTag = tag === "ol" ? "ol" : "ul";
      blocks.push(
        <ListTag
          key={`list-${idx++}`}
          className={`space-y-1.5 pl-5 text-sm text-slate-700 ${
            tag === "ol" ? "list-decimal" : "list-disc"
          }`}
        >
          {liMatches.map((li, liIdx) => (
            <li key={`li-${idx}-${liIdx}`}>
              {parseSafeInline(li[1], `li-${idx}-${liIdx}`)}
            </li>
          ))}
        </ListTag>
      );
    } else {
      blocks.push(
        <p key={`p-${idx++}`} className="text-sm text-slate-700 leading-relaxed">
          {parseSafeInline(match[3] || "", `p-${idx}`)}
        </p>
      );
    }
    last = blockRegex.lastIndex;
  }

  if (blocks.length === 0 && html.trim()) {
    blocks.push(
      <p key="fallback" className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
        {html.replace(/<[^>]+>/g, "")}
      </p>
    );
  }
  return blocks;
}

export function AmazonPreviewModal({ project, onClose }: AmazonPreviewModalProps) {
  const [heroUrl, setHeroUrl] = useState("");
  const [insideUrl, setInsideUrl] = useState("");

  const pb = useMemo(() => calculateKdpRoyaltyForFormat(project, "paperback"), [project]);
  const hc = useMemo(
    () => calculateKdpRoyaltyForFormat(project, "hardcover", pb.listPrice + 8),
    [project, pb.listPrice]
  );
  const wrap = useMemo(() => computeWrapDimensions(project), [project]);
  const renderedDesc = useMemo(
    () => renderSafeKdpHtml(project.listing.descriptionHtml || ""),
    [project.listing.descriptionHtml]
  );

  useEffect(() => {
    let active = true;
    const urls: string[] = [];
    Promise.all([
      exportAPlusHeroPngBlob(project),
      exportAPlusLookInsidePngBlob(project),
    ])
      .then(([hb, ib]) => {
        if (!active) return;
        const hu = URL.createObjectURL(hb);
        const iu = URL.createObjectURL(ib);
        urls.push(hu, iu);
        setHeroUrl(hu);
        setInsideUrl(iu);
      })
      .catch(() => {});
    return () => {
      active = false;
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [project]);

  return (
    <div dir="ltr" className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 text-left">
      <div className="w-full max-w-5xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
        <div className="px-6 py-3.5 bg-[#131921] text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <ShoppingBag className="h-4 w-4 text-amber-400" />
            Amazon Product Page Simulator ({pb.domain})
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/10"
            aria-label="Close Amazon preview"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            {/* Cover column */}
            <div className="md:col-span-4">
              <div className="aspect-[3/4] rounded-xl border border-slate-200 bg-slate-50 shadow-md overflow-hidden flex items-center justify-center">
                {project.frontCover ? (
                  <img
                    src={project.frontCover.dataUrl}
                    alt={project.title}
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <div className="p-6 text-center text-sm font-semibold text-slate-400">
                    Upload front cover in Cover Designer
                  </div>
                )}
              </div>
              <p className="text-[11px] text-center text-slate-500 mt-2">
                {project.trimWidthIn}&quot; × {project.trimHeightIn}&quot; • {wrap.estPages} pages
              </p>
            </div>

            {/* Listing info column */}
            <div className="md:col-span-5 space-y-3">
              <h2 className="text-2xl font-bold text-slate-900 leading-tight">
                {project.title}
                {project.subtitle ? (
                  <span className="font-normal text-slate-600">: {project.subtitle}</span>
                ) : null}
              </h2>
              <p className="text-xs text-slate-600">
                by <span className="text-[#007185] font-medium">{project.author}</span> (Author)
              </p>
              <div className="flex items-center gap-1.5 text-amber-500 text-xs">
                <Star className="h-4 w-4 fill-amber-400" />
                <Star className="h-4 w-4 fill-amber-400" />
                <Star className="h-4 w-4 fill-amber-400" />
                <Star className="h-4 w-4 fill-amber-400" />
                <Star className="h-4 w-4 fill-amber-400" />
                <span className="text-slate-500 ml-1">Preview rating</span>
              </div>

              <div className="flex gap-2.5 pt-2">
                <div className="rounded-lg border-2 border-amber-500 bg-amber-50/40 px-3 py-2 text-xs">
                  <div className="font-semibold text-slate-900">Paperback</div>
                  <div className="text-sm font-bold text-rose-700">
                    {pb.symbol}
                    {pb.listPrice.toFixed(2)}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-300 px-3 py-2 text-xs">
                  <div className="font-semibold text-slate-700">Hardcover (est.)</div>
                  <div className="text-sm font-bold text-slate-900">
                    {hc.symbol}
                    {hc.listPrice.toFixed(2)}
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 space-y-2.5">
                {renderedDesc}
              </div>

              <div className="pt-3 border-t border-slate-200 text-xs text-slate-500 space-y-1">
                <div><strong>Reading age:</strong> {project.ageRange}</div>
                <div><strong>Language:</strong> {project.language}</div>
                <div><strong>Print length:</strong> {wrap.estPages} pages</div>
                <div><strong>Dimensions:</strong> {project.trimWidthIn} × {wrap.spineIn.toFixed(2)} × {project.trimHeightIn} inches</div>
              </div>
            </div>

            {/* Buy box */}
            <div className="md:col-span-3">
              <div className="rounded-2xl border border-slate-300 p-4 space-y-3 bg-white shadow-2xs">
                <div className="text-2xl font-bold text-slate-900">
                  {pb.symbol}
                  {pb.listPrice.toFixed(2)}
                </div>
                <p className="text-xs text-emerald-700 font-semibold">In Stock (Print on Demand)</p>
                <button
                  type="button"
                  disabled
                  className="w-full py-2 rounded-full bg-amber-400 text-slate-900 text-xs font-semibold"
                >
                  Add to Cart (Preview)
                </button>
                <button
                  type="button"
                  disabled
                  className="w-full py-2 rounded-full bg-orange-400 text-slate-900 text-xs font-semibold"
                >
                  Buy Now (Preview)
                </button>
                <p className="text-[11px] text-slate-500">
                  Est. KDP royalty: <strong>{pb.symbol}{pb.royaltyPerSale.toFixed(2)}</strong> / copy
                </p>
              </div>
            </div>
          </div>

          {/* Simulated A+ Content section */}
          <div className="pt-6 border-t border-slate-200 space-y-4">
            <h3 className="text-base font-bold text-slate-900">From the Publisher (A+ Content Preview)</h3>
            {heroUrl && (
              <img src={heroUrl} alt="A+ Hero" className="w-full rounded-xl border border-slate-200" />
            )}
            {insideUrl && (
              <img src={insideUrl} alt="A+ Look Inside" className="w-full rounded-xl border border-slate-200" />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
