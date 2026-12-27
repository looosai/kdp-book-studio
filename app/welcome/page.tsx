import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Calculator,
  CheckCircle2,
  Cloud,
  Grid3X3,
  QrCode,
  ShieldCheck,
  Sparkles,
  Wand2,
} from "lucide-react";

const FEATURES = [
  {
    icon: ShieldCheck,
    title: "Print Pre-Flight & Score",
    desc: "Effective 300 DPI checks, outer 4% safe-margin scanning, perceptual dHash duplicate detection, and a 0–100 KDP Print-Readiness Score.",
  },
  {
    icon: Wand2,
    title: "Line-Art Cleanup Studio",
    desc: "Strip muddy gray backgrounds from AI coloring pages with a live before/after wipe slider and crisp decorative border frames.",
  },
  {
    icon: BookOpen,
    title: "Full-Wrap Cover + 3D Mockup",
    desc: "Paperback & Hardcover case-wrap PDFs with WYSIWYG typography, back-cover sample thumbnails, auto-matched spine ink, and 3D PNG mockups.",
  },
  {
    icon: QrCode,
    title: "Vector QR & EAN-13 Barcodes",
    desc: "Generate scannable review QR codes on your Thank You page or back cover, plus validated ISBN-13 vector barcodes in the reserved box.",
  },
  {
    icon: Grid3X3,
    title: "Activity Book Generators",
    desc: "Build Word Searches, Mazes, 9×9 Sudoku, Math Drills, Dot-to-Dot, Tracing Sheets, and Journals — and group all Answer Keys at the back.",
  },
  {
    icon: Calculator,
    title: "Royalty Matrix & Compliance",
    desc: "Compare 7 Amazon marketplaces, Paperback vs Hardcover, Expanded Distribution (40%), goal pricing, and restricted-term scanning.",
  },
  {
    icon: Sparkles,
    title: "A+ Banners & AI Studio",
    desc: "Export 970×600 Amazon A+ Content banners, preview an Amazon listing simulator, and generate SEO keywords, descriptions & prompts.",
  },
  {
    icon: Cloud,
    title: "Cloud Sync & Client Proofs",
    desc: "RLS-protected Supabase sync, private cloud backup snapshots, portable .json bundles, and shareable single-file HTML proof packets.",
  },
];

export default function WelcomeLandingPage() {
  return (
    <div className="min-h-screen bg-[#070b24] text-slate-100">
      {/* Navbar */}
      <header className="max-w-6xl mx-auto px-6 py-5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-900/50">
            <BookOpen className="h-5 w-5 text-white" />
          </div>
          <span className="font-bold text-base tracking-tight">KDP Book Studio</span>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="text-xs font-medium text-slate-300 hover:text-white px-3 py-2"
          >
            Sign In
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition"
          >
            Launch Studio
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section className="max-w-5xl mx-auto px-6 pt-14 pb-20 text-center space-y-6">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-500/15 border border-indigo-400/30 text-indigo-200 text-xs font-semibold">
          <Sparkles className="h-3.5 w-3.5 text-amber-300" />
          Amazon KDP Publishing Workbench • Paperback &amp; Hardcover
        </div>
        <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight leading-tight">
          Publish Print-Ready KDP Books{" "}
          <span className="bg-gradient-to-r from-indigo-400 via-violet-400 to-fuchsia-400 bg-clip-text text-transparent">
            Without Rejections
          </span>
        </h1>
        <p className="text-base sm:text-lg text-slate-300 max-w-2xl mx-auto leading-relaxed">
          Pre-flight illustrations, clean gray AI line art, generate puzzle books, design full-wrap covers with real barcodes, model royalties, and export upload-ready PDFs + A+ Content in one browser studio.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-4 pt-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl bg-gradient-to-r from-indigo-500 to-violet-600 hover:opacity-95 text-white font-semibold text-sm shadow-xl shadow-indigo-900/40 transition"
          >
            Open Free Studio
            <ArrowRight className="h-4 w-4" />
          </Link>
          <a
            href="#features"
            className="px-7 py-3.5 rounded-2xl border border-white/15 bg-white/5 hover:bg-white/10 text-slate-100 font-semibold text-sm transition"
          >
            Explore Features
          </a>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-6 pt-4 text-xs text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
            Paperback &amp; Hardcover math
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
            300 DPI Pre-flight Scanner
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
            Private Supabase Cloud Sync
          </span>
        </div>
      </section>

      {/* Feature Grid */}
      <section id="features" className="max-w-6xl mx-auto px-6 py-16 space-y-10">
        <div className="text-center space-y-2">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Everything Serious Indie Publishers Need
          </h2>
          <p className="text-sm text-slate-400">
            Built for coloring books, puzzle books, kids&apos; workbooks, journals, and multi-volume series.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 space-y-3 hover:border-indigo-400/40 transition"
              >
                <div className="h-10 w-10 rounded-xl bg-indigo-500/20 text-indigo-300 flex items-center justify-center">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="font-bold text-sm text-white">{f.title}</h3>
                <p className="text-xs text-slate-300/85 leading-relaxed">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Pricing preview */}
      <section className="max-w-5xl mx-auto px-6 py-16 space-y-8">
        <div className="text-center space-y-2">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Simple, Creator-Friendly Plans
          </h2>
          <p className="text-sm text-slate-400">
            Start building immediately with your verified account.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
          <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-7 flex flex-col gap-4">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400">Starter</div>
            <div className="text-3xl font-extrabold">$0 <span className="text-sm font-normal text-slate-400">/ month</span></div>
            <ul className="space-y-2 text-xs text-slate-300 flex-1">
              <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" /> Full Pre-flight, DPI &amp; duplicate scanner</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" /> Interior &amp; Full-Wrap Cover PDF exports</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" /> Activity generators &amp; Royalty Calculator</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" /> Local IndexedDB + Supabase Auth</li>
            </ul>
            <Link href="/" className="mt-2 block text-center py-2.5 rounded-xl border border-white/20 hover:bg-white/10 text-xs font-semibold transition">
              Start Free
            </Link>
          </div>

          <div className="rounded-3xl border border-indigo-400/50 bg-gradient-to-br from-indigo-950/90 to-violet-950/70 p-7 flex flex-col gap-4 shadow-xl shadow-indigo-950/40">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-300">Pro Studio</span>
              <span className="px-2 py-0.5 rounded-full bg-indigo-500/30 text-indigo-200 text-[10px] font-bold">Full Suite</span>
            </div>
            <div className="text-3xl font-extrabold">$19 <span className="text-sm font-normal text-slate-300">/ month</span></div>
            <ul className="space-y-2 text-xs text-slate-200 flex-1">
              <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" /> Cross-device Cloud Sync &amp; Storage history</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" /> A+ Content Banners &amp; 3D Mockup PNGs</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" /> AI SEO Studio &amp; Multi-language localization</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" /> Unlimited Series &amp; Brand Presets</li>
            </ul>
            <Link href="/" className="mt-2 block text-center py-2.5 rounded-xl border border-transparent bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-semibold transition">
              Launch Studio
            </Link>
          </div>
        </div>
      </section>

      <footer className="max-w-6xl mx-auto px-6 py-8 border-t border-white/10 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-400">
        <span>KDP Book Studio — Independent publishing workbench for creators.</span>
        <div className="flex items-center gap-4">
          <Link href="/privacy" className="hover:text-white transition">
            Privacy Policy
          </Link>
          <Link href="/terms" className="hover:text-white transition">
            Terms of Service
          </Link>
        </div>
      </footer>
    </div>
  );
}
