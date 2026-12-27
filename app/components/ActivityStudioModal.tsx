"use client";

import { useState } from "react";
import { Grid3X3, Plus, Sparkles, X } from "lucide-react";
import {
  generateDotOrSketchAsset,
  generateDotToDotAsset,
  generateLinedJournalAsset,
  generateMathDrillAssets,
  generateMazeAssets,
  generateSudokuAssets,
  generateTracingSheetAsset,
  generateWordSearchAssets,
} from "../lib/activity-generators";
import type { BookAsset, BookProjectV2 } from "../lib/studio-types";

type GeneratorKind =
  | "word-search"
  | "maze"
  | "sudoku"
  | "math"
  | "dot-to-dot"
  | "tracing"
  | "lined"
  | "dot-grid"
  | "sketch";

interface ActivityStudioModalProps {
  project: BookProjectV2;
  onInsertPages: (assets: BookAsset[]) => void;
  onClose: () => void;
}

export function ActivityStudioModal({
  project,
  onInsertPages,
  onClose,
}: ActivityStudioModalProps) {
  const [kind, setKind] = useState<GeneratorKind>("word-search");
  const [wordsText, setWordsText] = useState(
    "BUNNY, PANDA, LION, TIGER, ELEPHANT, GIRAFFE, ZEBRA, MONKEY, KOALA, PENGUIN"
  );
  const [title, setTitle] = useState("Animal Word Search");
  const [difficulty, setDifficulty] = useState<"easy" | "medium" | "hard">("medium");
  const [includeSolution, setIncludeSolution] = useState(true);
  const [tracingText, setTracingText] = useState("A B C D E F");
  const [linedSpacing, setLinedSpacing] = useState<"wide" | "college">("wide");
  const [dotShape, setDotShape] = useState<"star" | "heart" | "house">("star");
  const [repeatCount, setRepeatCount] = useState(1);
  const [busy, setBusy] = useState(false);

  async function handleGenerate() {
    setBusy(true);
    try {
      const created: BookAsset[] = [];
      const loops = Math.max(1, Math.min(20, repeatCount));
      for (let i = 0; i < loops; i += 1) {
        if (kind === "word-search") {
          const words = wordsText.split(/[\s,;]+/).filter(Boolean);
          created.push(
            ...(await generateWordSearchAssets(
              project.trimWidthIn,
              project.trimHeightIn,
              words,
              title || "Word Search",
              includeSolution
            ))
          );
        } else if (kind === "maze") {
          created.push(
            ...(await generateMazeAssets(
              project.trimWidthIn,
              project.trimHeightIn,
              difficulty,
              includeSolution
            ))
          );
        } else if (kind === "sudoku") {
          created.push(
            ...(await generateSudokuAssets(
              project.trimWidthIn,
              project.trimHeightIn,
              difficulty,
              includeSolution
            ))
          );
        } else if (kind === "math") {
          created.push(
            ...(await generateMathDrillAssets(
              project.trimWidthIn,
              project.trimHeightIn,
              difficulty,
              includeSolution
            ))
          );
        } else if (kind === "dot-to-dot") {
          created.push(
            await generateDotToDotAsset(
              project.trimWidthIn,
              project.trimHeightIn,
              dotShape
            )
          );
        } else if (kind === "tracing") {
          created.push(
            await generateTracingSheetAsset(
              project.trimWidthIn,
              project.trimHeightIn,
              tracingText,
              title || "Trace & Practice"
            )
          );
        } else if (kind === "lined") {
          created.push(
            await generateLinedJournalAsset(project.trimWidthIn, project.trimHeightIn, {
              spacing: linedSpacing,
              includeDateHeader: true,
            })
          );
        } else if (kind === "dot-grid") {
          created.push(
            await generateDotOrSketchAsset(
              project.trimWidthIn,
              project.trimHeightIn,
              "dot-grid"
            )
          );
        } else {
          created.push(
            await generateDotOrSketchAsset(
              project.trimWidthIn,
              project.trimHeightIn,
              "sketch-frame",
              title || "Sketch & Doodle"
            )
          );
        }
      }
      onInsertPages(created);
      onClose();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div dir="ltr" className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 text-left">
      <div className="w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Grid3X3 className="h-5 w-5 text-indigo-600" />
              Activity &amp; Low-Content Page Generator
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Procedurally generates print-ready {project.trimWidthIn}&quot;×{project.trimHeightIn}&quot; puzzle, tracing, and journal pages straight into your book.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100"
            aria-label="Close activity studio"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 space-y-4 text-xs">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {(
              [
                ["word-search", "Word Search"],
                ["maze", "Maze"],
                ["sudoku", "Sudoku 9×9"],
                ["math", "Math Drills"],
                ["dot-to-dot", "Dot-to-Dot"],
                ["tracing", "Tracing Sheet"],
                ["lined", "Lined Journal"],
                ["dot-grid", "Dot Grid"],
                ["sketch", "Sketch Frame"],
              ] as [GeneratorKind, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setKind(id)}
                className={`px-3 py-2 rounded-xl border font-semibold transition ${
                  kind === id
                    ? "bg-indigo-600 border-indigo-600 text-white"
                    : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {(kind === "word-search" || kind === "tracing" || kind === "sketch") && (
            <label className="block space-y-1">
              <span className="font-semibold text-slate-700">Page Heading</span>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
              />
            </label>
          )}

          {kind === "word-search" && (
            <label className="block space-y-1">
              <span className="font-semibold text-slate-700">
                Words (comma or space separated, up to 16)
              </span>
              <textarea
                rows={3}
                value={wordsText}
                onChange={(e) => setWordsText(e.target.value)}
                className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono"
              />
            </label>
          )}

          {kind === "tracing" && (
            <label className="block space-y-1">
              <span className="font-semibold text-slate-700">Tracing Text</span>
              <input
                value={tracingText}
                onChange={(e) => setTracingText(e.target.value)}
                className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
              />
            </label>
          )}

          {kind === "lined" && (
            <label className="block space-y-1">
              <span className="font-semibold text-slate-700">Line Spacing</span>
              <select
                value={linedSpacing}
                onChange={(e) => setLinedSpacing(e.target.value as "wide" | "college")}
                className="w-full border border-slate-300 rounded-xl px-3 py-2 bg-white text-sm"
              >
                <option value="wide">Wide Ruled (Kids / Journals)</option>
                <option value="college">College Ruled</option>
              </select>
            </label>
          )}

          {(kind === "maze" || kind === "sudoku" || kind === "math") && (
            <label className="block space-y-1">
              <span className="font-semibold text-slate-700">Difficulty</span>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as "easy" | "medium" | "hard")}
                className="w-full border border-slate-300 rounded-xl px-3 py-2 bg-white text-sm"
              >
                <option value="easy">Easy (Kids / Beginners)</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </label>
          )}

          {kind === "dot-to-dot" && (
            <label className="block space-y-1">
              <span className="font-semibold text-slate-700">Shape Template</span>
              <select
                value={dotShape}
                onChange={(e) => setDotShape(e.target.value as "star" | "heart" | "house")}
                className="w-full border border-slate-300 rounded-xl px-3 py-2 bg-white text-sm"
              >
                <option value="star">Star (20 dots)</option>
                <option value="heart">Heart (24 dots)</option>
                <option value="house">House (11 dots)</option>
              </select>
            </label>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            {(kind === "word-search" || kind === "maze" || kind === "sudoku" || kind === "math") && (
              <label className="inline-flex items-center gap-2 font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeSolution}
                  onChange={(e) => setIncludeSolution(e.target.checked)}
                />
                Also generate matching Answer Key page
              </label>
            )}
            <label className="inline-flex items-center gap-2 font-medium text-slate-700">
              <span>Quantity:</span>
              <input
                type="number"
                min={1}
                max={20}
                value={repeatCount}
                onChange={(e) => setRepeatCount(Number(e.target.value) || 1)}
                className="w-16 border border-slate-300 rounded-lg px-2 py-1 text-center"
              />
            </label>
          </div>
        </div>

        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleGenerate()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-50"
          >
            {busy ? <Sparkles className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
            {busy ? "Generating..." : "Generate & Add to Book"}
          </button>
        </div>
      </div>
    </div>
  );
}
