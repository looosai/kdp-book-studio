"use client";

import { useEffect, useState } from "react";
import { Cloud, Download, RefreshCw } from "lucide-react";
import { triggerBlobDownload } from "../lib/pdf-exporter";
import {
  downloadCloudAsset,
  listCloudAssets,
  type CloudAssetItem,
} from "../lib/supabase-cloud-sync";

interface CloudAssetsPanelProps {
  userId: string;
  onRestoredJson: (file: File) => void;
}

export function CloudAssetsPanel({ userId, onRestoredJson }: CloudAssetsPanelProps) {
  const [items, setItems] = useState<CloudAssetItem[]>([]);
  const [loading, setLoading] = useState(false);

  async function refresh() {
    setLoading(true);
    try {
      const list = await listCloudAssets(userId);
      setItems(list);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    listCloudAssets(userId).then((list) => {
      if (active) setItems(list);
    });
    return () => {
      active = false;
    };
  }, [userId]);

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
          <Cloud className="h-4 w-4 text-sky-600" />
          Cloud Backup History (`kdp-assets`)
        </h3>
        <button
          type="button"
          onClick={() => void refresh()}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border bg-white text-xs font-medium hover:bg-slate-50"
        >
          <RefreshCw className={`h-3 w-3 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {items.length === 0 ? (
        <p className="text-xs text-slate-500">
          No cloud snapshots yet. Click <strong>Backup to Cloud</strong> above after running <code className="bg-white px-1 rounded border">supabase/schema.sql</code>.
        </p>
      ) : (
        <div className="divide-y divide-slate-200 bg-white rounded-xl border border-slate-200">
          {items.map((item) => (
            <div key={item.name} className="px-3 py-2 flex items-center justify-between gap-3 text-xs">
              <div className="min-w-0">
                <p className="font-semibold text-slate-800 truncate">{item.name}</p>
                <p className="text-[10px] text-slate-500">
                  {Math.round(item.sizeBytes / 1024)} KB •{" "}
                  {item.createdAt ? new Date(item.createdAt).toLocaleString() : ""}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {item.name.endsWith(".json") && (
                  <button
                    type="button"
                    onClick={async () => {
                      const blob = await downloadCloudAsset(userId, item.name);
                      if (!blob) return;
                      const file = new File([blob], item.name, { type: "application/json" });
                      onRestoredJson(file);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 font-semibold hover:bg-indigo-100"
                  >
                    Restore
                  </button>
                )}
                <button
                  type="button"
                  onClick={async () => {
                    const blob = await downloadCloudAsset(userId, item.name);
                    if (blob) triggerBlobDownload(blob, item.name);
                  }}
                  className="p-1.5 rounded-lg border hover:bg-slate-50"
                  aria-label="Download cloud file"
                >
                  <Download className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
