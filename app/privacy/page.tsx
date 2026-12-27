import Link from "next/link";
import { ArrowLeft, BookOpen } from "lucide-react";

export const metadata = {
  title: "Privacy Policy — KDP Book Studio",
  description: "How KDP Book Studio handles your account and project data.",
};

export default function PrivacyPolicyPage() {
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
          <h1 className="text-2xl font-bold tracking-tight">Privacy Policy</h1>
          <p className="text-xs text-slate-500">Last updated: December 27, 2026</p>
        </div>

        <div className="space-y-4 text-sm text-slate-700 leading-relaxed">
          <section className="space-y-1.5">
            <h2 className="font-bold text-slate-900">1. Information We Collect</h2>
            <p>
              When you create an account using email or an OAuth provider (such as Google or GitHub), we collect your email address, display name, and authentication identifiers solely to verify your identity and isolate your book projects.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="font-bold text-slate-900">2. How Your Projects Are Stored</h2>
            <p>
              Book illustrations, covers, and settings are stored locally in your browser&apos;s IndexedDB. When cloud sync is enabled, project metadata and optional backups you explicitly upload are stored privately in Supabase with Row Level Security (RLS) so only your authenticated account can access them.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="font-bold text-slate-900">3. Third-Party Services</h2>
            <p>
              We use Supabase for authentication and optional cloud storage, and Vercel for hosting. If you enter your own Gemini API key in the AI Studio, it is stored locally in your browser and sent only to Google&apos;s Gemini API to fulfill your requests. We do not sell your personal information or artwork.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="font-bold text-slate-900">4. Data Deletion &amp; Control</h2>
            <p>
              You can delete individual projects at any time inside the app, clear local browser data, or request full account deletion by contacting the site administrator.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
