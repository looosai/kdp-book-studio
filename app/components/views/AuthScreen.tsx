"use client";

import Link from "next/link";
import { ArrowRight, BookOpen, Lock, Mail, User } from "lucide-react";
import type { OAuthProvider } from "../../lib/studio-supabase-auth";

interface AuthScreenProps {
  authMode: "login" | "register" | "forgot";
  setAuthMode: (mode: "login" | "register" | "forgot") => void;
  authName: string;
  setAuthName: (val: string) => void;
  authEmail: string;
  setAuthEmail: (val: string) => void;
  authPassword: string;
  setAuthPassword: (val: string) => void;
  authError: string | null;
  setAuthError: (val: string | null) => void;
  authInfo: string | null;
  pendingVerifyEmail: string | null;
  authBusy: boolean;
  onSubmit: (e: React.FormEvent) => void;
  onResendVerification: () => void;
  onOAuthSignIn: (provider: OAuthProvider) => void;
}

export function AuthScreen({
  authMode,
  setAuthMode,
  authName,
  setAuthName,
  authEmail,
  setAuthEmail,
  authPassword,
  setAuthPassword,
  authError,
  setAuthError,
  authInfo,
  pendingVerifyEmail,
  authBusy,
  onSubmit,
  onResendVerification,
  onOAuthSignIn,
}: AuthScreenProps) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#070b24] via-[#0e153d] to-[#1e2761] p-4">
      <div className="w-full max-w-md rounded-3xl bg-white border border-slate-200 shadow-2xl p-7 space-y-6">
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-md">
            <BookOpen className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900">
              KDP Book Studio
            </h1>
            <p className="text-xs text-slate-500">
              Pro Publishing Workbench • Pre-flight • 3D Mockups
            </p>
          </div>
        </div>

        {authMode !== "forgot" ? (
          <div className="grid grid-cols-2 rounded-xl bg-slate-100 p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                setAuthMode("login");
                setAuthError(null);
              }}
              className={`py-2 rounded-lg transition ${
                authMode === "login"
                  ? "bg-white text-slate-900 shadow-2xs"
                  : "text-slate-600"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode("register");
                setAuthError(null);
              }}
              className={`py-2 rounded-lg transition ${
                authMode === "register"
                  ? "bg-white text-slate-900 shadow-2xs"
                  : "text-slate-600"
              }`}
            >
              Create Account
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-between text-xs border-b border-slate-100 pb-2">
            <span className="font-semibold text-slate-800">Reset your password</span>
            <button
              type="button"
              onClick={() => {
                setAuthMode("login");
                setAuthError(null);
              }}
              className="text-indigo-600 font-semibold hover:underline"
            >
              Back to Sign In
            </button>
          </div>
        )}

        <form onSubmit={onSubmit} className="space-y-4">
          {authMode === "register" && (
            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-600">
                Creator Name
              </span>
              <div className="relative">
                <User className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={authName}
                  onChange={(e) => setAuthName(e.target.value)}
                  placeholder="Alex Rivera"
                  className="w-full border border-slate-300 rounded-xl pl-9 pr-3 py-2 text-sm"
                />
              </div>
            </label>
          )}

          <label className="block space-y-1">
            <span className="text-xs font-medium text-slate-600">Email</span>
            <div className="relative">
              <Mail className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="email"
                required
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                placeholder="author@example.com"
                className="w-full border border-slate-300 rounded-xl pl-9 pr-3 py-2 text-sm"
              />
            </div>
          </label>

          {authMode !== "forgot" && (
            <label className="block space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-600">Password</span>
                {authMode === "login" && (
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode("forgot");
                      setAuthError(null);
                    }}
                    className="text-[11px] font-semibold text-indigo-600 hover:underline"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full border border-slate-300 rounded-xl pl-9 pr-3 py-2 text-sm"
                />
              </div>
            </label>
          )}

          {authInfo && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900 font-medium">
              {authInfo}
            </div>
          )}

          {authError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800 font-medium">
              {authError}
            </div>
          )}

          <button
            type="submit"
            disabled={authBusy}
            className="w-full py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-60"
          >
            {authBusy
              ? "Please wait..."
              : authMode === "register"
                ? "Create Account & Send Verification"
                : authMode === "forgot"
                  ? "Send Password Reset Link"
                  : "Sign In"}
          </button>
        </form>

        {authMode !== "forgot" && (
          <div className="space-y-3">
            <div className="flex items-center gap-3 text-[11px] text-slate-400">
              <div className="flex-1 h-px bg-slate-200" />
              <span>or continue with</span>
              <div className="flex-1 h-px bg-slate-200" />
            </div>

            <button
              type="button"
              disabled={authBusy}
              onClick={() => onOAuthSignIn("google")}
              className="w-full flex items-center justify-center gap-2.5 py-2.5 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-semibold transition disabled:opacity-50"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
              </svg>
              Continue with Google
            </button>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={authBusy}
                onClick={() => onOAuthSignIn("github")}
                className="flex items-center justify-center gap-2 py-2 px-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold transition disabled:opacity-50"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 fill-slate-900" aria-hidden="true">
                  <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.02 1.76 2.69 1.25 3.34.96.1-.74.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.04 0 0 .96-.31 3.15 1.18a10.9 10.9 0 0 1 5.74 0c2.19-1.49 3.15-1.18 3.15-1.18.62 1.58.23 2.75.11 3.04.74.81 1.18 1.83 1.18 3.09 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.13 0 1.54-.01 2.78-.01 3.16 0 .31.21.68.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
                </svg>
                GitHub
              </button>
              <button
                type="button"
                disabled={authBusy}
                onClick={() => onOAuthSignIn("apple")}
                className="flex items-center justify-center gap-2 py-2 px-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold transition disabled:opacity-50"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 fill-slate-900" aria-hidden="true">
                  <path d="M16.37 12.63c.02 2.41 2.11 3.21 2.13 3.22-.02.06-.33 1.14-1.1 2.26-.66.97-1.35 1.94-2.44 1.96-1.07.02-1.41-.63-2.63-.63-1.22 0-1.6.61-2.61.65-1.05.04-1.85-1.05-2.52-2.02-1.37-1.98-2.42-5.6-1.01-8.04.7-1.22 1.95-1.99 3.31-2.01 1.03-.02 2.01.7 2.64.7.63 0 1.82-.86 3.06-.73.52.02 1.99.21 2.93 1.59-.08.05-1.75 1.02-1.73 3.05Zm-2.02-5.73c.56-.68.93-1.62.83-2.56-.8.03-1.78.53-2.35 1.21-.51.59-.96 1.55-.84 2.46.9.07 1.8-.45 2.36-1.11Z" />
                </svg>
                Apple
              </button>
            </div>
          </div>
        )}

        {(pendingVerifyEmail || authMode === "register") && (
          <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
            <span className="text-slate-500 truncate">
              {pendingVerifyEmail || "Need another link?"}
            </span>
            <button
              type="button"
              disabled={authBusy}
              onClick={onResendVerification}
              className="font-semibold text-indigo-600 hover:underline shrink-0"
            >
              Resend email
            </button>
          </div>
        )}

        <div className="pt-2 border-t border-slate-100 text-center">
          <Link
            href="/welcome"
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-indigo-600 transition"
          >
            Explore features &amp; pricing
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </div>
    </div>
  );
}
