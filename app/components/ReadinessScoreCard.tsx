"use client";

import { useMemo } from "react";
import { Sparkles, Wrench } from "lucide-react";
import {
  computeReadinessScore,
  type BookProjectV2,
} from "../lib/studio-types";

interface ReadinessScoreCardProps {
  project: BookProjectV2;
  onAutoFixAll: () => void;
}

export function ReadinessScoreCard({
  project,
  onAutoFixAll,
}: ReadinessScoreCardProps) {
  const report = useMemo(() => computeReadinessScore(project), [project]);
  const circumference = 2 * Math.PI * 36;
  const strokeOffset = circumference - (report.score / 100) * circumference;

  const ringColor =
    report.score >= 85
      ? "text-emerald-500"
      : report.score >= 65
        ? "text-amber-500"
        : "text-rose-500";

  return (
    <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="relative h-20 w-20 shrink-0">
            <svg className="h-20 w-20 -rotate-90" viewBox="0 0 84 84">
              <circle
                cx="42"
                cy="42"
                r="36"
                strokeWidth="7"
                fill="none"
                className="stroke-slate-100"
              />
              <circle
                cx="42"
                cy="42"
                r="36"
                strokeWidth="7"
                fill="none"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeOffset}
                className={`stroke-current transition-all duration-300 ${ringColor}`}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
              <span className="text-lg font-extrabold text-slate-900">
                {report.score}
              </span>
              <span className="text-[10px] font-bold text-slate-500 mt-0.5">
                {report.grade}
              </span>
            </div>
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-indigo-600" />
              KDP Print-Readiness Score
            </h3>
            <p className="text-xs text-slate-500 mt-0.5 max-w-md">
              Weighted across page count, effective DPI, outer margins, uniqueness, cover wrap, and SEO/disclosure.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onAutoFixAll}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
        >
          <Wrench className="h-3.5 w-3.5" />
          One-Click Auto-Fix
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
        {report.items.map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2.5 space-y-1"
          >
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-800">{item.label}</span>
              <span
                className={`font-bold tabular-nums ${
                  item.status === "good"
                    ? "text-emerald-700"
                    : item.status === "warn"
                      ? "text-amber-700"
                      : "text-rose-700"
                }`}
              >
                {item.points}/{item.maxPoints}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 leading-snug">
              {item.hint}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
