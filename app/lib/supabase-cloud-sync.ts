import { createClient, isSupabaseConfigured } from "./supabase/client";
import { normalizeProject, type BookProjectV2 } from "./studio-types";

export interface CloudSyncStatus {
  available: boolean;
  message: string;
}

/**
 * Checks whether the optional Supabase `kdp_projects` table is ready.
 * Falls back gracefully to local IndexedDB when schema.sql hasn't been executed yet.
 */
export async function checkCloudSyncReady(): Promise<CloudSyncStatus> {
  if (!isSupabaseConfigured()) {
    return { available: false, message: "Supabase not configured" };
  }
  try {
    const supabase = createClient();
    const { error } = await supabase
      .from("kdp_projects")
      .select("id")
      .limit(1);
    if (error) {
      return {
        available: false,
        message: "Run supabase/schema.sql to enable cross-device cloud sync.",
      };
    }
    return { available: true, message: "Supabase Cloud Sync active" };
  } catch {
    return {
      available: false,
      message: "Cloud sync offline — using local IndexedDB.",
    };
  }
}

export async function pushProjectMetadataToCloud(
  userId: string,
  project: BookProjectV2
): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured()) return { ok: false, error: "Not configured" };
  try {
    const supabase = createClient();
    // Store lightweight metadata + structure in Postgres so rows stay fast
    // even when projects contain 80+ high-res base64 images locally.
    const cloudPayload = {
      ...project,
      pagesCount: project.pages.length,
      approvedCount: project.pages.filter((p) => p.approved).length,
      pages: [],
      frontCover: null,
      backCover: null,
      templateOverlayDataUrl: null,
    };

    const { error } = await supabase.from("kdp_projects").upsert(
      {
        id: project.id,
        user_id: userId,
        title: project.title,
        trim_label: `${project.trimWidthIn}x${project.trimHeightIn}`,
        paper_stock: project.paperStock,
        status: project.status,
        page_count: project.pages.length,
        metadata: cloudPayload,
        updated_at: project.updatedAt || new Date().toISOString(),
      },
      { onConflict: "id" }
    );
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Cloud push failed",
    };
  }
}

export async function pullCloudProjects(
  userId: string
): Promise<BookProjectV2[]> {
  if (!isSupabaseConfigured()) return [];
  try {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("kdp_projects")
      .select("id, metadata, updated_at")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false });
    if (error || !Array.isArray(data)) return [];
    return data
      .filter((row) => row.metadata && typeof row.metadata === "object")
      .map((row) =>
        normalizeProject({
          ...(row.metadata as Partial<BookProjectV2>),
          id: String(row.id),
          updatedAt: String(row.updated_at || ""),
        })
      );
  } catch {
    return [];
  }
}

export async function deleteProjectFromCloud(
  userId: string,
  projectId: string
): Promise<void> {
  if (!isSupabaseConfigured()) return;
  try {
    const supabase = createClient();
    await supabase
      .from("kdp_projects")
      .delete()
      .eq("id", projectId)
      .eq("user_id", userId);
  } catch {
    // Graceful no-op when offline or table missing
  }
}

export interface CloudAssetItem {
  name: string;
  sizeBytes: number;
  createdAt: string;
}

/**
 * Uploads a project snapshot or PDF export to the user's private `kdp-assets` Supabase Storage bucket.
 */
export async function uploadCloudAsset(
  userId: string,
  filename: string,
  blob: Blob
): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured()) return { ok: false, error: "Supabase not configured" };
  try {
    const supabase = createClient();
    const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, "_");
    const path = `${userId}/${safeName}`;
    const { error } = await supabase.storage
      .from("kdp-assets")
      .upload(path, blob, { upsert: true });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Cloud upload failed",
    };
  }
}

export async function listCloudAssets(userId: string): Promise<CloudAssetItem[]> {
  if (!isSupabaseConfigured()) return [];
  try {
    const supabase = createClient();
    const { data, error } = await supabase.storage.from("kdp-assets").list(userId, {
      limit: 50,
      sortBy: { column: "created_at", order: "desc" },
    });
    if (error || !Array.isArray(data)) return [];
    return data
      .filter((item) => item.name && !item.name.endsWith("/"))
      .map((item) => ({
        name: item.name,
        sizeBytes: Number((item.metadata as { size?: number } | null)?.size || 0),
        createdAt: String(item.created_at || ""),
      }));
  } catch {
    return [];
  }
}

export async function downloadCloudAsset(
  userId: string,
  filename: string
): Promise<Blob | null> {
  if (!isSupabaseConfigured()) return null;
  try {
    const supabase = createClient();
    const { data, error } = await supabase.storage
      .from("kdp-assets")
      .download(`${userId}/${filename}`);
    if (error || !data) return null;
    return data;
  } catch {
    return null;
  }
}

/**
 * Generates a standalone single-file HTML Proof Review Packet you can share
 * with clients, co-authors, or VAs (opens cleanly in any browser offline).
 */
export function buildShareableProofHtmlBlob(project: BookProjectV2): Blob {
  const esc = (s: string) =>
    (s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  const approved = project.pages.filter((p) => p.approved);
  const pageCards = approved
    .map(
      (p, i) =>
        `<div class="card"><img src="${p.dataUrl}" alt="${esc(p.name)}" /><div class="cap">Page ${i + 1} • ${esc(p.name)} (${p.widthPx}×${p.heightPx}px)</div></div>`
    )
    .join("\n");

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Proof Review — ${esc(project.title)}</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; background: #f1f5f9; color: #0f172a; margin: 0; padding: 32px; }
  header { max-width: 1100px; margin: 0 auto 24px; background: #fff; border-radius: 16px; padding: 24px; box-shadow: 0 2px 12px rgba(15,23,42,.08); }
  h1 { margin: 0 0 6px; font-size: 24px; }
  .meta { color: #475569; font-size: 13px; }
  .grid { max-width: 1100px; margin: 0 auto; display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 16px; }
  .card { background: #fff; border-radius: 12px; padding: 12px; border: 1px solid #e2e8f0; }
  .card img { width: 100%; aspect-ratio: 3/4; object-fit: contain; background: #fff; border: 1px solid #e2e8f0; border-radius: 8px; }
  .cap { font-size: 11px; color: #475569; margin-top: 8px; text-align: center; }
</style>
</head>
<body>
<header>
  <h1>${esc(project.title)}</h1>
  <div class="meta">${esc(project.subtitle)}</div>
  <div class="meta" style="margin-top:8px">Author: <strong>${esc(project.author)}</strong> • Trim: ${project.trimWidthIn}" × ${project.trimHeightIn}" • Format: ${esc(project.bookFormat)} • Approved Pages: ${approved.length} • Generated ${new Date().toLocaleDateString()}</div>
</header>
<main class="grid">${pageCards || "<p>No approved illustrations yet.</p>"}</main>
</body>
</html>`;
  return new Blob([html], { type: "text/html;charset=utf-8" });
}
