"use client";

import { CheckSquare, Rocket } from "lucide-react";
import type { BookProjectV2, LaunchChecklist } from "../lib/studio-types";

interface LaunchChecklistCardProps {
  project: BookProjectV2;
  onUpdate: (updater: (prev: BookProjectV2) => BookProjectV2) => void;
}

const ITEMS: { key: Exclude<keyof LaunchChecklist, "targetLaunchDate">; label: string }[] = [
  { key: "interiorUploaded", label: "Interior PDF uploaded" },
  { key: "coverApproved", label: "Cover passed Previewer" },
  { key: "proofOrdered", label: "Physical proof ordered" },
  { key: "aplusSubmitted", label: "A+ Content submitted" },
  { key: "publishedLive", label: "Live on Amazon!" },
];

export function LaunchChecklistCard({
  project,
  onUpdate,
}: LaunchChecklistCardProps) {
  const cl = project.launchChecklist;
  const doneCount = ITEMS.filter((it) => cl[it.key]).length;
  const pct = Math.round((doneCount / ITEMS.length) * 100);

  return (
    <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <Rocket className="h-4 w-4 text-indigo-600" />
          KDP Launch Checklist ({doneCount}/{ITEMS.length})
        </h3>
        <label className="flex items-center gap-2 text-xs text-slate-500">
          <span>Target Date:</span>
          <input
            type="date"
            value={cl.targetLaunchDate || ""}
            onChange={(e) =>
              onUpdate((p) => ({
                ...p,
                launchChecklist: {
                  ...p.launchChecklist,
                  targetLaunchDate: e.target.value,
                },
              }))
            }
            className="border border-slate-300 rounded-lg px-2 py-1 text-xs text-slate-700"
          />
        </label>
      </div>

      <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
        <div
          style={{ width: `${pct}%` }}
          className="h-full bg-emerald-500 transition-all duration-300"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 text-xs">
        {ITEMS.map((item) => (
          <label
            key={item.key}
            className={`flex items-center gap-2 px-3 py-2 rounded-xl border cursor-pointer transition ${
              cl[item.key]
                ? "bg-emerald-50 border-emerald-200 text-emerald-900 font-semibold"
                : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
            }`}
          >
            <input
              type="checkbox"
              checked={Boolean(cl[item.key])}
              onChange={(e) =>
                onUpdate((p) => ({
                  ...p,
                  launchChecklist: {
                    ...p.launchChecklist,
                    [item.key]: e.target.checked,
                  },
                }))
              }
            />
            <span className="flex items-center gap-1 leading-tight">
              <CheckSquare className="h-3 w-3 shrink-0 opacity-60 hidden" />
              {item.label}
            </span>
          </label>
        ))}
      </div>
    </div>
  );
}
