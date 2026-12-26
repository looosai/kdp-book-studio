import { dataUrlToBookAsset } from "./image-tools";
import type { BookAsset } from "./studio-types";

function makeCanvas(wIn: number, hIn: number, dpi = 150) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(wIn * dpi);
  canvas.height = Math.round(hIn * dpi);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  return { canvas, ctx, w: canvas.width, h: canvas.height };
}

function drawHeader(
  ctx: CanvasRenderingContext2D,
  w: number,
  title: string,
  subtitle?: string
) {
  ctx.fillStyle = "#000000";
  ctx.textAlign = "center";
  ctx.font = `bold ${Math.round(w * 0.042)}px sans-serif`;
  ctx.fillText(title, w / 2, w * 0.08);
  if (subtitle) {
    ctx.fillStyle = "#475569";
    ctx.font = `${Math.round(w * 0.02)}px sans-serif`;
    ctx.fillText(subtitle, w / 2, w * 0.115);
  }
}

/**
 * Generates a Lined Journal interior page.
 */
export async function generateLinedJournalAsset(
  trimW: number,
  trimH: number,
  opts: { spacing: "wide" | "college"; includeDateHeader: boolean }
): Promise<BookAsset> {
  const { canvas, ctx, w, h } = makeCanvas(trimW, trimH);
  const padX = w * 0.08;
  const startY = opts.includeDateHeader ? h * 0.14 : h * 0.08;
  const endY = h * 0.93;
  const gap = opts.spacing === "wide" ? h * 0.036 : h * 0.026;

  if (opts.includeDateHeader) {
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(w * 0.62, h * 0.09);
    ctx.lineTo(w - padX, h * 0.09);
    ctx.stroke();
    ctx.fillStyle = "#334155";
    ctx.font = `bold ${Math.round(w * 0.02)}px sans-serif`;
    ctx.textAlign = "right";
    ctx.fillText("Date:", w * 0.61, h * 0.09);
  }

  ctx.strokeStyle = "#94a3b8";
  ctx.lineWidth = 1.5;
  for (let y = startY; y <= endY; y += gap) {
    ctx.beginPath();
    ctx.moveTo(padX, y);
    ctx.lineTo(w - padX, y);
    ctx.stroke();
  }

  return dataUrlToBookAsset(
    canvas.toDataURL("image/png"),
    `lined-journal-${opts.spacing}.png`,
    "image/png"
  );
}

/**
 * Generates a Dot Grid or Framed Sketchbook page.
 */
export async function generateDotOrSketchAsset(
  trimW: number,
  trimH: number,
  mode: "dot-grid" | "sketch-frame",
  label = "Sketch & Doodle"
): Promise<BookAsset> {
  const { canvas, ctx, w, h } = makeCanvas(trimW, trimH);
  if (mode === "dot-grid") {
    const pad = Math.round(w * 0.06);
    const step = Math.round(w * 0.035);
    ctx.fillStyle = "#94a3b8";
    for (let y = pad; y <= h - pad; y += step) {
      for (let x = pad; x <= w - pad; x += step) {
        ctx.beginPath();
        ctx.arc(x, y, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    return dataUrlToBookAsset(canvas.toDataURL("image/png"), "dot-grid.png", "image/png");
  }

  drawHeader(ctx, w, label);
  const padX = w * 0.08;
  const topY = w * 0.13;
  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 4;
  ctx.strokeRect(padX, topY, w - padX * 2, h - topY - h * 0.08);
  return dataUrlToBookAsset(canvas.toDataURL("image/png"), "sketch-frame.png", "image/png");
}

/**
 * Generates a Handwriting / Tracing Practice Sheet with dashed guidelines.
 */
export async function generateTracingSheetAsset(
  trimW: number,
  trimH: number,
  textLine: string,
  heading = "Trace & Practice"
): Promise<BookAsset> {
  const { canvas, ctx, w, h } = makeCanvas(trimW, trimH);
  drawHeader(ctx, w, heading, "Follow the light gray letters and write neatly below!");
  const padX = w * 0.08;
  const rows = 6;
  const rowTop = h * 0.16;
  const rowStep = (h * 0.78) / rows;
  const sample = (textLine || "A B C D E F").trim();

  for (let r = 0; r < rows; r += 1) {
    const top = rowTop + r * rowStep;
    const mid = top + rowStep * 0.35;
    const base = top + rowStep * 0.7;

    ctx.strokeStyle = "#64748b";
    ctx.lineWidth = 2;
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(padX, top);
    ctx.lineTo(w - padX, top);
    ctx.moveTo(padX, base);
    ctx.lineTo(w - padX, base);
    ctx.stroke();

    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(padX, mid);
    ctx.lineTo(w - padX, mid);
    ctx.stroke();
    ctx.setLineDash([]);

    if (r < 4) {
      ctx.fillStyle = "#cbd5e1";
      ctx.font = `bold ${Math.round(rowStep * 0.56)}px sans-serif`;
      ctx.textAlign = "left";
      ctx.fillText(sample, padX + 12, base - 4);
    }
  }

  return dataUrlToBookAsset(
    canvas.toDataURL("image/png"),
    `tracing-${sample.slice(0, 10).replace(/[^a-z0-9]/gi, "").toLowerCase() || "sheet"}.png`,
    "image/png"
  );
}

/**
 * Generates a real Word Search puzzle (+ optional Answer Key page).
 */
export async function generateWordSearchAssets(
  trimW: number,
  trimH: number,
  wordsRaw: string[],
  title = "Word Search",
  includeAnswerKey = true
): Promise<BookAsset[]> {
  const words = Array.from(
    new Set(
      wordsRaw
        .map((w) => w.toUpperCase().replace(/[^A-Z]/g, ""))
        .filter((w) => w.length >= 2 && w.length <= 12)
    )
  ).slice(0, 16);
  const gridN = 12;
  const grid: string[][] = Array.from({ length: gridN }, () =>
    Array.from({ length: gridN }, () => "")
  );
  const placedMask: boolean[][] = Array.from({ length: gridN }, () =>
    Array.from({ length: gridN }, () => false)
  );
  const dirs = [
    [0, 1],
    [1, 0],
    [1, 1],
    [0, -1],
    [-1, 0],
  ];
  const placedWords: string[] = [];

  for (const word of words) {
    let placed = false;
    for (let attempt = 0; attempt < 80 && !placed; attempt += 1) {
      const [dr, dc] = dirs[Math.floor(Math.random() * dirs.length)];
      const r0 = Math.floor(Math.random() * gridN);
      const c0 = Math.floor(Math.random() * gridN);
      const endR = r0 + dr * (word.length - 1);
      const endC = c0 + dc * (word.length - 1);
      if (endR < 0 || endR >= gridN || endC < 0 || endC >= gridN) continue;
      let ok = true;
      for (let i = 0; i < word.length; i += 1) {
        const ch = grid[r0 + dr * i][c0 + dc * i];
        if (ch && ch !== word[i]) {
          ok = false;
          break;
        }
      }
      if (!ok) continue;
      for (let i = 0; i < word.length; i += 1) {
        grid[r0 + dr * i][c0 + dc * i] = word[i];
        placedMask[r0 + dr * i][c0 + dc * i] = true;
      }
      placed = true;
      placedWords.push(word);
    }
  }

  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  for (let r = 0; r < gridN; r += 1) {
    for (let c = 0; c < gridN; c += 1) {
      if (!grid[r][c]) {
        grid[r][c] = alphabet[Math.floor(Math.random() * alphabet.length)];
      }
    }
  }

  const renderPage = async (isKey: boolean) => {
    const { canvas, ctx, w, h } = makeCanvas(trimW, trimH);
    drawHeader(
      ctx,
      w,
      isKey ? `${title} — Answer Key` : title,
      isKey ? "Highlighted solution grid" : "Find and circle all hidden words below!"
    );

    const gridSize = Math.min(w * 0.84, h * 0.56);
    const cell = gridSize / gridN;
    const gx = (w - gridSize) / 2;
    const gy = h * 0.16;

    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(gx, gy, gridSize, gridSize);

    ctx.font = `bold ${Math.round(cell * 0.56)}px monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    for (let r = 0; r < gridN; r += 1) {
      for (let c = 0; c < gridN; c += 1) {
        const cx = gx + c * cell + cell / 2;
        const cy = gy + r * cell + cell / 2;
        if (isKey && placedMask[r][c]) {
          ctx.fillStyle = "#fde68a";
          ctx.fillRect(gx + c * cell + 2, gy + r * cell + 2, cell - 4, cell - 4);
        }
        ctx.fillStyle = isKey && !placedMask[r][c] ? "#cbd5e1" : "#000000";
        ctx.fillText(grid[r][c], cx, cy);
      }
    }

    // Word bank below
    const cols = 3;
    const bankTop = gy + gridSize + h * 0.05;
    const colW = (w * 0.8) / cols;
    const bx = w * 0.1;
    ctx.fillStyle = "#0f172a";
    ctx.font = `bold ${Math.round(w * 0.025)}px sans-serif`;
    ctx.textAlign = "left";
    placedWords.forEach((word, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      ctx.fillText(`□  ${word}`, bx + col * colW, bankTop + row * (h * 0.036));
    });

    return dataUrlToBookAsset(
      canvas.toDataURL("image/png"),
      isKey ? "word-search-answer-key.png" : "word-search.png",
      "image/png"
    );
  };

  const results = [await renderPage(false)];
  if (includeAnswerKey) results.push(await renderPage(true));
  return results;
}

/**
 * Generates a real solvable Maze using recursive backtracking (+ optional Solution page).
 */
export async function generateMazeAssets(
  trimW: number,
  trimH: number,
  difficulty: "easy" | "medium" | "hard",
  includeSolution = true
): Promise<BookAsset[]> {
  const cols = difficulty === "easy" ? 10 : difficulty === "medium" ? 16 : 22;
  const rows = cols;
  type Cell = { top: boolean; right: boolean; bottom: boolean; left: boolean; visited: boolean };
  const cells: Cell[][] = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => ({
      top: true, right: true, bottom: true, left: true, visited: false,
    }))
  );

  const stack: [number, number][] = [[0, 0]];
  cells[0][0].visited = true;
  while (stack.length > 0) {
    const [r, c] = stack[stack.length - 1];
    const neighbors: [number, number, "top" | "right" | "bottom" | "left", "top" | "right" | "bottom" | "left"][] = [];
    if (r > 0 && !cells[r - 1][c].visited) neighbors.push([r - 1, c, "top", "bottom"]);
    if (c < cols - 1 && !cells[r][c + 1].visited) neighbors.push([r, c + 1, "right", "left"]);
    if (r < rows - 1 && !cells[r + 1][c].visited) neighbors.push([r + 1, c, "bottom", "top"]);
    if (c > 0 && !cells[r][c - 1].visited) neighbors.push([r, c - 1, "left", "right"]);
    if (neighbors.length === 0) {
      stack.pop();
      continue;
    }
    const [nr, nc, wallA, wallB] = neighbors[Math.floor(Math.random() * neighbors.length)];
    cells[r][c][wallA] = false;
    cells[nr][nc][wallB] = false;
    cells[nr][nc].visited = true;
    stack.push([nr, nc]);
  }
  // Open entrance & exit
  cells[0][0].left = false;
  cells[rows - 1][cols - 1].right = false;

  // BFS shortest path for solution
  const parent = new Map<string, string>();
  const q: [number, number][] = [[0, 0]];
  const seen = new Set<string>(["0,0"]);
  while (q.length > 0) {
    const [r, c] = q.shift()!;
    if (r === rows - 1 && c === cols - 1) break;
    const moves: [number, number, boolean][] = [
      [r - 1, c, !cells[r][c].top],
      [r, c + 1, !cells[r][c].right],
      [r + 1, c, !cells[r][c].bottom],
      [r, c - 1, !cells[r][c].left],
    ];
    for (const [nr, nc, open] of moves) {
      const key = `${nr},${nc}`;
      if (open && nr >= 0 && nr < rows && nc >= 0 && nc < cols && !seen.has(key)) {
        seen.add(key);
        parent.set(key, `${r},${c}`);
        q.push([nr, nc]);
      }
    }
  }
  const path: [number, number][] = [];
  let cur: string | undefined = `${rows - 1},${cols - 1}`;
  while (cur) {
    const [r, c] = cur.split(",").map(Number);
    path.push([r, c]);
    cur = parent.get(cur);
  }
  path.reverse();

  const renderMaze = async (showSol: boolean) => {
    const { canvas, ctx, w, h } = makeCanvas(trimW, trimH);
    drawHeader(
      ctx,
      w,
      showSol ? "Maze Solution" : `${difficulty.toUpperCase()} Maze Challenge`,
      showSol ? "Verified shortest path from Start to Finish" : "Can you find the path from START to FINISH?"
    );
    const size = Math.min(w * 0.82, h * 0.68);
    const cs = size / cols;
    const mx = (w - size) / 2;
    const my = h * 0.17;

    if (showSol && path.length > 1) {
      ctx.strokeStyle = "#ef4444";
      ctx.lineWidth = Math.max(4, cs * 0.24);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      path.forEach(([r, c], idx) => {
        const px = mx + c * cs + cs / 2;
        const py = my + r * cs + cs / 2;
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
    }

    ctx.strokeStyle = "#000000";
    ctx.lineWidth = Math.max(2, cs * 0.09);
    ctx.lineCap = "square";
    ctx.beginPath();
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const x = mx + c * cs;
        const y = my + r * cs;
        if (cells[r][c].top) { ctx.moveTo(x, y); ctx.lineTo(x + cs, y); }
        if (cells[r][c].right) { ctx.moveTo(x + cs, y); ctx.lineTo(x + cs, y + cs); }
        if (cells[r][c].bottom) { ctx.moveTo(x, y + cs); ctx.lineTo(x + cs, y + cs); }
        if (cells[r][c].left) { ctx.moveTo(x, y); ctx.lineTo(x, y + cs); }
      }
    }
    ctx.stroke();

    ctx.fillStyle = "#0f172a";
    ctx.font = `bold ${Math.round(w * 0.02)}px sans-serif`;
    ctx.textAlign = "right";
    ctx.fillText("START →", mx - 8, my + cs * 0.65);
    ctx.textAlign = "left";
    ctx.fillText("→ END", mx + size + 8, my + size - cs * 0.35);

    return dataUrlToBookAsset(
      canvas.toDataURL("image/png"),
      showSol ? `maze-${difficulty}-solution.png` : `maze-${difficulty}.png`,
      "image/png"
    );
  };

  const out = [await renderMaze(false)];
  if (includeSolution) out.push(await renderMaze(true));
  return out;
}

/**
 * Generates a real valid 9×9 Sudoku puzzle (+ optional Solution page).
 */
export async function generateSudokuAssets(
  trimW: number,
  trimH: number,
  difficulty: "easy" | "medium" | "hard",
  includeSolution = true
): Promise<BookAsset[]> {
  // Base valid Latin Sudoku solution shuffled safely via band/row/col/digit permutations
  const pattern = (r: number, c: number) => (r * 3 + Math.floor(r / 3) + c) % 9;
  const shuffle = <T,>(arr: T[]) => {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const rBase = [0, 1, 2];
  const rows = shuffle(rBase).flatMap((g) => shuffle(rBase).map((r) => g * 3 + r));
  const cols = shuffle(rBase).flatMap((g) => shuffle(rBase).map((c) => g * 3 + c));
  const nums = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  const solution = rows.map((r) => cols.map((c) => nums[pattern(r, c)]));
  const blanks = difficulty === "easy" ? 34 : difficulty === "medium" ? 45 : 54;
  const puzzle = solution.map((row) => [...row]);
  const indices = shuffle(Array.from({ length: 81 }, (_, i) => i)).slice(0, blanks);
  for (const idx of indices) {
    puzzle[Math.floor(idx / 9)][idx % 9] = 0;
  }

  const renderSudoku = async (showSol: boolean) => {
    const { canvas, ctx, w, h } = makeCanvas(trimW, trimH);
    drawHeader(
      ctx,
      w,
      showSol ? "Sudoku — Solution" : `${difficulty.toUpperCase()} Sudoku`,
      showSol ? "Completed 9×9 grid" : "Fill every row, column, and 3×3 box with digits 1–9."
    );
    const size = Math.min(w * 0.82, h * 0.62);
    const cs = size / 9;
    const sx = (w - size) / 2;
    const sy = h * 0.19;

    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 1.5;
    for (let i = 0; i <= 9; i += 1) {
      ctx.beginPath();
      ctx.moveTo(sx + i * cs, sy);
      ctx.lineTo(sx + i * cs, sy + size);
      ctx.moveTo(sx, sy + i * cs);
      ctx.lineTo(sx + size, sy + i * cs);
      ctx.stroke();
    }

    ctx.strokeStyle = "#000000";
    ctx.lineWidth = 5;
    for (let i = 0; i <= 9; i += 3) {
      ctx.beginPath();
      ctx.moveTo(sx + i * cs, sy);
      ctx.lineTo(sx + i * cs, sy + size);
      ctx.moveTo(sx, sy + i * cs);
      ctx.lineTo(sx + size, sy + i * cs);
      ctx.stroke();
    }

    ctx.font = `bold ${Math.round(cs * 0.56)}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let r = 0; r < 9; r += 1) {
      for (let c = 0; c < 9; c += 1) {
        const val = showSol ? solution[r][c] : puzzle[r][c];
        if (!val) continue;
        ctx.fillStyle = showSol && puzzle[r][c] === 0 ? "#4f46e5" : "#000000";
        ctx.fillText(String(val), sx + c * cs + cs / 2, sy + r * cs + cs / 2 + 2);
      }
    }

    return dataUrlToBookAsset(
      canvas.toDataURL("image/png"),
      showSol ? `sudoku-${difficulty}-solution.png` : `sudoku-${difficulty}.png`,
      "image/png"
    );
  };

  const out = [await renderSudoku(false)];
  if (includeSolution) out.push(await renderSudoku(true));
  return out;
}

/**
 * Generates a printable Math Drill Practice Worksheet (+ optional Answer Key).
 */
export async function generateMathDrillAssets(
  trimW: number,
  trimH: number,
  difficulty: "easy" | "medium" | "hard",
  includeSolution = true
): Promise<BookAsset[]> {
  const count = 16;
  const maxN = difficulty === "easy" ? 10 : difficulty === "medium" ? 25 : 99;
  type Problem = { a: number; b: number; op: "+" | "-" | "×"; ans: number };
  const problems: Problem[] = [];

  for (let i = 0; i < count; i += 1) {
    const ops: ("+" | "-" | "×")[] =
      difficulty === "easy" ? ["+", "-"] : difficulty === "medium" ? ["+", "-", "×"] : ["+", "-", "×"];
    const op = ops[Math.floor(Math.random() * ops.length)];
    let a = Math.floor(Math.random() * maxN) + 1;
    let b = Math.floor(Math.random() * (op === "×" ? 12 : maxN)) + 1;
    if (op === "-" && b > a) [a, b] = [b, a];
    const ans = op === "+" ? a + b : op === "-" ? a - b : a * b;
    problems.push({ a, b, op, ans });
  }

  const renderSheet = async (showAns: boolean) => {
    const { canvas, ctx, w, h } = makeCanvas(trimW, trimH);
    drawHeader(
      ctx,
      w,
      showAns ? "Math Practice — Answer Key" : `${difficulty.toUpperCase()} Math Drills`,
      showAns ? "Checked answers" : "Solve each problem carefully!"
    );
    const cols = 2;
    const startY = h * 0.18;
    const rowH = (h * 0.74) / (count / cols);
    const colW = (w * 0.82) / cols;
    const startX = w * 0.11;

    ctx.font = `bold ${Math.round(w * 0.036)}px monospace`;
    ctx.textAlign = "left";
    problems.forEach((pr, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const x = startX + col * colW;
      const y = startY + row * rowH;
      ctx.fillStyle = "#0f172a";
      const eq = `${idx + 1}.  ${pr.a} ${pr.op} ${pr.b} = `;
      ctx.fillText(eq, x, y);
      if (showAns) {
        ctx.fillStyle = "#4f46e5";
        ctx.fillText(String(pr.ans), x + colW * 0.62, y);
      } else {
        ctx.strokeStyle = "#64748b";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + colW * 0.56, y + 6);
        ctx.lineTo(x + colW * 0.82, y + 6);
        ctx.stroke();
      }
    });

    return dataUrlToBookAsset(
      canvas.toDataURL("image/png"),
      showAns ? `math-drill-${difficulty}-solution.png` : `math-drill-${difficulty}.png`,
      "image/png"
    );
  };

  const out = [await renderSheet(false)];
  if (includeSolution) out.push(await renderSheet(true));
  return out;
}

/**
 * Generates a numbered Dot-to-Dot puzzle page (Star, Heart, or House shape).
 */
export async function generateDotToDotAsset(
  trimW: number,
  trimH: number,
  shape: "star" | "heart" | "house" = "star"
): Promise<BookAsset> {
  const { canvas, ctx, w, h } = makeCanvas(trimW, trimH);
  drawHeader(
    ctx,
    w,
    `Dot-to-Dot: ${shape[0].toUpperCase() + shape.slice(1)}`,
    "Connect the numbers in order from 1 to finish!"
  );

  const cx = w / 2;
  const cy = h * 0.53;
  const R = Math.min(w, h) * 0.32;
  const pts: [number, number][] = [];

  if (shape === "star") {
    for (let i = 0; i < 20; i += 1) {
      const ang = (i * Math.PI) / 10 - Math.PI / 2;
      const rad = i % 2 === 0 ? R : R * 0.45;
      pts.push([cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad]);
    }
  } else if (shape === "heart") {
    for (let i = 0; i < 24; i += 1) {
      const t = (i / 24) * Math.PI * 2;
      const hx = 16 * Math.pow(Math.sin(t), 3);
      const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
      pts.push([cx + (hx / 18) * R, cy + (hy / 18) * R]);
    }
  } else {
    pts.push(
      [cx - R * 0.65, cy + R * 0.6],
      [cx - R * 0.65, cy - R * 0.05],
      [cx - R * 0.85, cy - R * 0.05],
      [cx, cy - R * 0.72],
      [cx + R * 0.85, cy - R * 0.05],
      [cx + R * 0.65, cy - R * 0.05],
      [cx + R * 0.65, cy + R * 0.6],
      [cx + R * 0.2, cy + R * 0.6],
      [cx + R * 0.2, cy + R * 0.15],
      [cx - R * 0.2, cy + R * 0.15],
      [cx - R * 0.2, cy + R * 0.6]
    );
  }

  ctx.fillStyle = "#000000";
  ctx.font = `bold ${Math.round(w * 0.025)}px sans-serif`;
  ctx.textAlign = "center";
  pts.forEach(([x, y], i) => {
    ctx.beginPath();
    ctx.arc(x, y, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillText(String(i + 1), x, y - 14);
  });

  return dataUrlToBookAsset(
    canvas.toDataURL("image/png"),
    `dot-to-dot-${shape}.png`,
    "image/png"
  );
}
