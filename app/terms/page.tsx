import Link from "next/link";
import { ArrowLeft, BookOpen } from "lucide-react";

export const metadata = {
  title: "Terms of Service — KDP Book Studio",
  description: "Terms of service for using KDP Book Studio.",
};

export default function TermsOfServicePage() {
  return (
    <div className="min-h-screen bg-[#f5f7fc] text-slate-900 px-5 py-10">
      <div className="max-w-3xl mx-auto bg-white border border-slate-200 rounded-3xl p-8 shadow-2xs space-y-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
              <BookOpen className="h-4 w-4" />
            </div>
            <span className="font-bold text-sm">KDP Book Studio</span>
          </div>
          <Link
            href="/welcome"
            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back
          </Link>
        </div>

        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">Terms of Service</h1>
          <p className="text-xs text-slate-500">Last updated: December 27, 2026</p>
        </div>

        <div className="space-y-4 text-sm text-slate-700 leading-relaxed">
          <section className="space-y-1.5">
            <h2 className="font-bold text-slate-900">1. Use of the Service</h2>
            <p>
              KDP Book Studio provides browser-based tools to prepare, pre-flight, and export print-ready book files. You retain full ownership of all artwork, text, and exported PDFs you create.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="font-bold text-slate-900">2. Publishing Responsibility</h2>
            <p>
              Royalty estimates, spine widths, barcode checks, and compliance scans are provided as helpful guides. Always review final proofs in Amazon KDP&apos;s official Print Previewer and verify copyright, trademark, and AI-disclosure requirements before publishing.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="font-bold text-slate-900">3. Availability</h2>
            <p>
              The service is provided &ldquo;as is&rdquo; without warranties of any kind. We recommend keeping periodic backups of your project bundles and exported files.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
