"use client";

import { useEffect, useState } from "react";
import { Download, Image as ImageIcon, X } from "lucide-react";
import {
  exportAPlusHeroPngBlob,
  exportAPlusLookInsidePngBlob,
} from "../lib/image-tools";
import { triggerBlobDownload } from "../lib/pdf-exporter";
import type { BookProjectV2 } from "../lib/studio-types";

interface APlusBannerModalProps {
  project: BookProjectV2;
  onExported: (filename: string) => void;
  onClose: () => void;
}

export function APlusBannerModal({
  project,
  onExported,
  onClose,
}: APlusBannerModalProps) {
  const [heroUrl, setHeroUrl] = useState<string>("");
  const [insideUrl, setInsideUrl] = useState<string>("");
  const [heroBlob, setHeroBlob] = useState<Blob | null>(null);
  const [insideBlob, setInsideBlob] = useState<Blob | null>(null);
  const [loading, setLoading] = useState(true);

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
        setHeroBlob(hb);
        setInsideBlob(ib);
        setHeroUrl(hu);
        setInsideUrl(iu);
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [project]);

  const slug =
    project.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "book";

  return (
    <div dir="ltr" className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 text-left">
      <div className="w-full max-w-4xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <ImageIcon className="h-5 w-5 text-indigo-600" />
              Amazon A+ Content Banner Studio (970 × 600 px)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Ready-to-upload KDP Standard Image Header &amp; Look Inside banners generated from your cover and approved pages.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100"
            aria-label="Close A+ studio"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {loading ? (
            <p className="text-sm text-slate-500 text-center py-12">
              Rendering high-resolution 970×600 banners...
            </p>
          ) : (
            <>
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-800">
                    1. Hero Banner (Cover + Benefits)
                  </span>
                  <button
                    type="button"
                    disabled={!heroBlob}
                    onClick={() => {
                      if (!heroBlob) return;
                      const fn = `${slug}-aplus-hero-970x600.png`;
                      triggerBlobDownload(heroBlob, fn);
                      onExported(fn);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-40"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download Hero PNG
                  </button>
                </div>
                {heroUrl && (
                  <img
                    src={heroUrl}
                    alt="A+ Content Hero Banner"
                    className="w-full rounded-2xl border border-slate-200 shadow-sm"
                  />
                )}
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-800">
                    2. &ldquo;Look Inside&rdquo; 4-Page Showcase
                  </span>
                  <button
                    type="button"
                    disabled={!insideBlob}
                    onClick={() => {
                      if (!insideBlob) return;
                      const fn = `${slug}-aplus-look-inside-970x600.png`;
                      triggerBlobDownload(insideBlob, fn);
                      onExported(fn);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-40"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download Look Inside PNG
                  </button>
                </div>
                {insideUrl && (
                  <img
                    src={insideUrl}
                    alt="A+ Content Look Inside Banner"
                    className="w-full rounded-2xl border border-slate-200 shadow-sm"
                  />
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
