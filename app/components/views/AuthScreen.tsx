"use client";

import Link from "next/link";
import { ArrowRight, BookOpen, Lock, Mail, User } from "lucide-react";

interface AuthScreenProps {
  authMode: "login" | "register";
  setAuthMode: (mode: "login" | "register") => void;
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

          <label className="block space-y-1">
            <span className="text-xs font-medium text-slate-600">Password</span>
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
                : "Sign In"}
          </button>
        </form>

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
