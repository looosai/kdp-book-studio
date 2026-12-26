"use client";

import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Eye,
  FolderKanban,
  Layers,
  Rocket,
  Zap,
} from "lucide-react";
import { LaunchChecklistCard } from "../LaunchChecklistCard";
import { ReadinessScoreCard } from "../ReadinessScoreCard";
import type { BookProjectV2, SectionId, WrapDimensions } from "../../lib/studio-types";

interface DashboardViewProps {
  projectsCount: number;
  approvedCount: number;
  wrap: WrapDimensions;
  activeProject: BookProjectV2;
  onNavigate: (section: SectionId) => void;
  onOpenSpreadPreview: () => void;
  onAutoFixAll: () => void;
  onUpdateProject: (updater: (prev: BookProjectV2) => BookProjectV2) => void;
}

export function DashboardView({
  projectsCount,
  approvedCount,
  wrap,
  activeProject,
  onNavigate,
  onOpenSpreadPreview,
  onAutoFixAll,
  onUpdateProject,
}: DashboardViewProps) {
  return (
    <section className="space-y-5">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#2e63f6] via-[#5d56f3] to-[#a366e8] text-white px-7 py-7 shadow-md shadow-indigo-500/15 flex flex-wrap items-center justify-between gap-6">
        <div className="flex items-center gap-5">
          <div className="h-16 w-16 rounded-2xl bg-white/15 backdrop-blur-xs border border-white/25 flex items-center justify-center shrink-0">
            <Rocket className="h-8 w-8 text-white" />
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
              Your Book Journey Starts Here
            </h2>
            <p className="text-sm text-white/85 mt-1">
              Line-art cleanup, perceptual duplicate checks, 3D mockups, activity generators, and KDP royalty math — all in one studio.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate("listing-seo")}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-white text-slate-900 text-sm font-semibold shadow-sm hover:bg-slate-50 transition"
        >
          Royalty &amp; SEO
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200/70 rounded-2xl p-5 shadow-2xs flex items-center gap-3.5">
          <div className="h-11 w-11 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <FolderKanban className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Projects</p>
            <p className="text-2xl font-bold text-slate-900 leading-tight">
              {projectsCount}
            </p>
          </div>
        </div>

        <div className="bg-white border border-slate-200/70 rounded-2xl p-5 shadow-2xs flex items-center gap-3.5">
          <div className="h-11 w-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Approved Pages</p>
            <p className="text-2xl font-bold text-slate-900 leading-tight">
              {approvedCount}
            </p>
          </div>
        </div>

        <div className="bg-white border border-slate-200/70 rounded-2xl p-5 shadow-2xs flex items-center gap-3.5">
          <div className="h-11 w-11 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Layers className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">
              Est. Interior / Gutter
            </p>
            <p className="text-2xl font-bold text-slate-900 leading-tight">
              {wrap.estPages}p
            </p>
            <p className="text-[11px] text-slate-400">
              Gutter {wrap.gutterIn.toFixed(3)}&quot;
            </p>
          </div>
        </div>

        <div className="bg-white border border-slate-200/70 rounded-2xl p-5 shadow-2xs flex items-center gap-3.5">
          <div className="h-11 w-11 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
            <BookOpen className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Spine (est.)</p>
            <p className="text-2xl font-bold text-slate-900 leading-tight">
              {wrap.spineIn.toFixed(3)}&quot;
            </p>
          </div>
        </div>
      </div>

      <ReadinessScoreCard project={activeProject} onAutoFixAll={onAutoFixAll} />

      <LaunchChecklistCard project={activeProject} onUpdate={onUpdateProject} />

      <div className="rounded-3xl bg-gradient-to-r from-[#eef2ff] via-[#f5f3ff] to-[#e0e7ff] border border-indigo-200/60 px-7 py-6 shadow-2xs flex flex-wrap items-center justify-between gap-5">
        <div className="flex items-start gap-4 max-w-2xl">
          <div className="h-11 w-11 rounded-2xl bg-violet-100 text-violet-600 flex items-center justify-center shrink-0 mt-0.5">
            <Zap className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              Pro Publishing Workflow
            </h3>
            <p className="text-sm text-slate-600 mt-1">
              Press <kbd className="px-1.5 py-0.5 bg-white border rounded text-xs">Ctrl+K</kbd> anytime to jump between tools, generators, projects, and exports.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => onNavigate("illustrations")}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#4f46e5] to-[#6366f1] text-white text-sm font-semibold shadow-sm hover:opacity-95 transition"
          >
            Open Illustrations
            <ArrowRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onOpenSpreadPreview}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-800 text-sm font-semibold hover:bg-slate-50 transition"
          >
            <Eye className="h-4 w-4 text-indigo-600" />
            Spread Preview
          </button>
        </div>
      </div>
    </section>
  );
}
