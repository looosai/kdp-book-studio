import type { BookProjectV2, BrandPreset } from "./studio-types";

const PRESETS_KEY = "kdp_book_studio_brand_presets_v1";

function canUseStorage(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

export function loadBrandPresets(): BrandPreset[] {
  if (!canUseStorage()) return [];
  try {
    const raw = window.localStorage.getItem(PRESETS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as BrandPreset[]) : [];
  } catch {
    return [];
  }
}

export function saveBrandPresets(presets: BrandPreset[]): void {
  if (!canUseStorage()) return;
  try {
    window.localStorage.setItem(PRESETS_KEY, JSON.stringify(presets));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function createBrandPresetFromProject(
  project: BookProjectV2,
  name: string
): BrandPreset {
  return {
    id: `preset-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: name.trim() || `${project.author} Brand`,
    author: project.author,
    imprintName: project.matter.imprintName,
    trimWidthIn: project.trimWidthIn,
    trimHeightIn: project.trimHeightIn,
    paperStock: project.paperStock,
    includeBlankBacks: project.includeBlankBacks,
    fullBleedArt: project.fullBleedArt,
    spineColorHex: project.spineColorHex,
    cleanup: { ...project.cleanup },
    matter: { ...project.matter },
    aiDisclosureNotes: project.aiDisclosureNotes,
    createdAt: new Date().toISOString(),
  };
}

export function applyBrandPresetToProject(
  project: BookProjectV2,
  preset: BrandPreset
): BookProjectV2 {
  return {
    ...project,
    author: preset.author,
    trimWidthIn: preset.trimWidthIn,
    trimHeightIn: preset.trimHeightIn,
    paperStock: preset.paperStock,
    includeBlankBacks: preset.includeBlankBacks,
    fullBleedArt: preset.fullBleedArt,
    spineColorHex: preset.spineColorHex,
    cleanup: { ...preset.cleanup },
    matter: { ...preset.matter },
    aiDisclosureNotes: preset.aiDisclosureNotes,
  };
}
