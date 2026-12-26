"use client";

import { useState } from "react";
import { BookmarkPlus, Cloud, Trash2 } from "lucide-react";
import type { BrandPreset } from "../lib/studio-types";
import type { CloudSyncStatus } from "../lib/supabase-cloud-sync";

interface BrandPresetsPanelProps {
  presets: BrandPreset[];
  cloudStatus: CloudSyncStatus;
  onSavePreset: (name: string) => void;
  onApplyPreset: (preset: BrandPreset) => void;
  onDeletePreset: (id: string) => void;
  onSyncNow: () => void;
}

export function BrandPresetsPanel({
  presets,
  cloudStatus,
  onSavePreset,
  onApplyPreset,
  onDeletePreset,
  onSyncNow,
}: BrandPresetsPanelProps) {
  const [name, setName] = useState("");

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
            <BookmarkPlus className="h-4 w-4 text-indigo-600" />
            Series &amp; Brand Presets
          </h3>
        </div>
        <div className="flex gap-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Little Artists Series"
            className="flex-1 border border-slate-300 rounded-xl px-3 py-1.5 text-xs bg-white"
          />
          <button
            type="button"
            onClick={() => {
              onSavePreset(name.trim() || "My Series Preset");
              setName("");
            }}
            className="px-3.5 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
          >
            Save Current
          </button>
        </div>

        {presets.length === 0 ? (
          <p className="text-xs text-slate-500">
            Save your trim size, line-art cleanup, matter pages, and imprint once to launch a series in one click.
          </p>
        ) : (
          <div className="space-y-2">
            {presets.map((preset) => (
              <div
                key={preset.id}
                className="flex items-center justify-between gap-2 bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-slate-800 truncate">
                    {preset.name}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {preset.trimWidthIn}&quot;×{preset.trimHeightIn}&quot; •{" "}
                    {preset.paperStock}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onApplyPreset(preset)}
                    className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 font-semibold hover:bg-indigo-100"
                  >
                    Apply
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeletePreset(preset.id)}
                    className="p-1 rounded-lg text-rose-600 hover:bg-rose-50"
                    aria-label="Delete preset"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 space-y-3">
        <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
          <Cloud className="h-4 w-4 text-indigo-600" />
          Supabase Cloud Sync
        </h3>
        <div
          className={`rounded-xl border px-3 py-2.5 text-xs font-medium ${
            cloudStatus.available
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-amber-50 border-amber-200 text-amber-900"
          }`}
        >
          {cloudStatus.message}
        </div>
        <p className="text-[11px] text-slate-500 leading-relaxed">
          Projects always save immediately in local IndexedDB. To sync book metadata across devices, run{" "}
          <code className="bg-white border px-1 rounded">supabase/schema.sql</code>{" "}
          in your Supabase SQL Editor.
        </p>
        <button
          type="button"
          onClick={onSyncNow}
          className="px-3.5 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
        >
          Check &amp; Sync Metadata Now
        </button>
      </div>
    </div>
  );
}
