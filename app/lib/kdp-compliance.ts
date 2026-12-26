import type { BookProjectV2 } from "./studio-types";

export interface ComplianceIssue {
  id: string;
  severity: "warn" | "risk";
  field: "Title" | "Subtitle" | "Keywords" | "Description";
  term: string;
  reason: string;
}

const RESTRICTED_RULES: {
  pattern: RegExp;
  term: string;
  severity: "warn" | "risk";
  reason: string;
}[] = [
  {
    pattern: /\b(best[\s-]?seller|bestselling|#1|number one|top rated)\b/i,
    term: "Bestseller / #1 claim",
    severity: "risk",
    reason: "Amazon KDP prohibits unverified sales/ranking claims in metadata.",
  },
  {
    pattern: /\b(free|bonus free|zero cost)\b/i,
    term: "Free",
    severity: "warn",
    reason: "Avoid promotional price terms like 'free' in titles and backend keywords.",
  },
  {
    pattern: /\b(amazon|kindle|kdp|audible)\b/i,
    term: "Amazon / Kindle",
    severity: "risk",
    reason: "Do not include Amazon trademarked names in backend keywords or titles.",
  },
  {
    pattern: /\b(disney|pixar|marvel|pokemon|pokémon|minecraft|roblox|barbie|lego|peppa|paw patrol|bluey|hello kitty|harry potter|nike|star wars)\b/i,
    term: "Possible Brand / IP Trademark",
    severity: "risk",
    reason: "Protected third-party IP can trigger immediate KDP rejection or account suspension.",
  },
  {
    pattern: /\b(workbook|coloring book|journal|notebook)\b.*\b(workbook|coloring book|journal|notebook)\b/i,
    term: "Repeated genre phrase",
    severity: "warn",
    reason: "Keyword stuffing reduces readability and risks KDP metadata flags.",
  },
  {
    pattern: /!{2,}|\${2,}/,
    term: "Excessive punctuation",
    severity: "warn",
    reason: "Avoid repeated exclamation marks or dollar signs in Amazon metadata.",
  },
];

export function scanKdpCompliance(project: BookProjectV2): ComplianceIssue[] {
  const issues: ComplianceIssue[] = [];
  const targets: { field: ComplianceIssue["field"]; text: string }[] = [
    { field: "Title", text: project.title || "" },
    { field: "Subtitle", text: project.subtitle || "" },
    { field: "Keywords", text: (project.listing.keywords || []).join(" | ") },
    {
      field: "Description",
      text: (project.listing.descriptionHtml || "").replace(/<[^>]+>/g, " "),
    },
  ];

  for (const t of targets) {
    if (!t.text.trim()) continue;
    for (const rule of RESTRICTED_RULES) {
      if (rule.pattern.test(t.text)) {
        issues.push({
          id: `${t.field}-${rule.term}`,
          severity: rule.severity,
          field: t.field,
          term: rule.term,
          reason: rule.reason,
        });
      }
    }
  }

  return issues;
}

/**
 * Reorders pages so all answer-key / solution pages are moved cleanly to the back of the book.
 */
export function groupAnswerKeysAtBack<T extends { name: string }>(pages: T[]): {
  reordered: T[];
  movedCount: number;
} {
  const isKey = (name: string) => /answer|solution/i.test(name);
  const main: T[] = [];
  const keys: T[] = [];
  for (const p of pages) {
    if (isKey(p.name)) keys.push(p);
    else main.push(p);
  }
  return {
    reordered: [...main, ...keys],
    movedCount: keys.length,
  };
}
