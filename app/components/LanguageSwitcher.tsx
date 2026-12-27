"use client";

import { Globe } from "lucide-react";
import { LOCALE_LIST, type Locale } from "../lib/i18n";

interface LanguageSwitcherProps {
  locale: Locale;
  onChange: (next: Locale) => void;
  compact?: boolean;
}

export function LanguageSwitcher({
  locale,
  onChange,
  compact = false,
}: LanguageSwitcherProps) {
  return (
    <label
      className={`inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer ${
        compact ? "" : "shadow-2xs"
      }`}
      title="Language / اللغة / Langue"
    >
      <Globe className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
      <select
        aria-label="Select language"
        value={locale}
        onChange={(e) => onChange(e.target.value as Locale)}
        className="bg-transparent outline-none cursor-pointer text-xs font-semibold text-slate-700"
      >
        {LOCALE_LIST.map((item) => (
          <option key={item.code} value={item.code} className="text-slate-900">
            {item.nativeLabel}
          </option>
        ))}
      </select>
    </label>
  );
}
