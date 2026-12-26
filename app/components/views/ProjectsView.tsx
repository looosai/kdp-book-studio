"use client";

import { BookPlus, Copy, FolderKanban, Trash2 } from "lucide-react";
import type { BookProjectV2 } from "../../lib/studio-types";

interface ProjectsViewProps {
  projects: BookProjectV2[];
  activeId: string;
  onOpen: (id: string) => void;
  onDuplicate: (source: BookProjectV2) => void;
  onCloneNextVolume: (source: BookProjectV2) => void;
  onDelete: (id: string) => void;
}

export function ProjectsView({
  projects,
  activeId,
  onOpen,
  onDuplicate,
  onCloneNextVolume,
  onDelete,
}: ProjectsViewProps) {
  return (
    <section className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-3 shadow-2xs">
      <h2 className="text-lg font-semibold flex items-center gap-2">
        <FolderKanban className="h-5 w-5 text-indigo-600" />
        My Projects &amp; Series Manager
      </h2>
      {projects.map((p) => {
        const cl = p.launchChecklist;
        const badge = cl.publishedLive
          ? { text: "Published Live", cls: "bg-emerald-100 text-emerald-800" }
          : cl.coverApproved && cl.interiorUploaded
            ? { text: "Ready to Launch", cls: "bg-indigo-100 text-indigo-800" }
            : { text: p.status || "Draft", cls: "bg-slate-100 text-slate-700" };

        return (
          <div
            key={p.id}
            className={`border rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 ${
              p.id === activeId
                ? "border-indigo-300 bg-indigo-50/40"
                : "border-slate-200 bg-slate-50/50"
            }`}
          >
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-semibold text-slate-900">{p.title}</p>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${badge.cls}`}>
                  {badge.text}
                </span>
                {p.seriesName && (
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-violet-100 text-violet-800">
                    {p.seriesName} • Vol. {p.volumeNumber}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {p.pages.length} pages • {p.trimWidthIn}&quot; × {p.trimHeightIn}&quot; • {p.bookFormat} • {p.paperStock}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onOpen(p.id)}
                className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-medium hover:bg-indigo-700"
              >
                Open
              </button>
              <button
                type="button"
                onClick={() => onCloneNextVolume(p)}
                title="Carry over branding, trim, cleanup & imprint into a new volume"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-violet-300 bg-violet-50 text-violet-800 text-xs font-medium hover:bg-violet-100"
              >
                <BookPlus className="h-3.5 w-3.5" />
                Next Volume
              </button>
              <button
                type="button"
                onClick={() => onDuplicate(p)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border bg-white text-xs font-medium hover:bg-slate-50"
              >
                <Copy className="h-3.5 w-3.5" />
                Duplicate
              </button>
              <button
                type="button"
                onClick={() => onDelete(p.id)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-rose-300 bg-white text-rose-700 text-xs font-medium hover:bg-rose-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </button>
            </div>
          </div>
        );
      })}
    </section>
  );
}
