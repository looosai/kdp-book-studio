"use client";

import { createClient, isSupabaseConfigured } from "./supabase/client";

const MISSING_CONFIG_ERROR =
  "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to .env.local and restart the dev server.";

export type OAuthProvider = "google" | "github" | "apple";

export interface StudioUser {
  id: string;
  name: string;
  email: string;
  emailConfirmedAt: string | null;
}

function isUserVerified(user: {
  email_confirmed_at?: string | null;
  app_metadata?: Record<string, unknown>;
}): boolean {
  if (user.email_confirmed_at) return true;
  const provider =
    typeof user.app_metadata?.provider === "string"
      ? user.app_metadata.provider
      : "email";
  return provider !== "email";
}

function mapUser(user: {
  id: string;
  email?: string | null;
  email_confirmed_at?: string | null;
  user_metadata?: Record<string, unknown>;
}): StudioUser {
  const email = user.email ?? "";
  const metaName =
    typeof user.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name
      : "";
  return {
    id: user.id,
    name: metaName.trim() || email.split("@")[0] || "Creator",
    email,
    emailConfirmedAt: user.email_confirmed_at ?? null,
  };
}

export async function getVerifiedSupabaseUser(): Promise<StudioUser | null> {
  if (!isSupabaseConfigured()) return null;
  const supabase = createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user || !isUserVerified(user)) return null;
  return mapUser(user);
}

export async function signUpWithSupabaseEmail(input: {
  name: string;
  email: string;
  password: string;
}): Promise<
  | { ok: true; needsConfirmation: boolean; user: StudioUser | null }
  | { ok: false; error: string }
> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: MISSING_CONFIG_ERROR };
  }
  const supabase = createClient();
  const email = input.email.trim().toLowerCase();
  const cleanName = input.name.trim() || email.split("@")[0] || "Creator";

  const { data, error } = await supabase.auth.signUp({
    email,
    password: input.password,
    options: {
      emailRedirectTo: `${window.location.origin}/auth/callback`,
      data: { full_name: cleanName },
    },
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  const confirmed = Boolean(data.user?.email_confirmed_at && data.session);
  return {
    ok: true,
    needsConfirmation: !confirmed,
    user: data.user && confirmed ? mapUser(data.user) : null,
  };
}

export async function signInWithSupabaseEmail(input: {
  email: string;
  password: string;
}): Promise<{ ok: true; user: StudioUser } | { ok: false; error: string }> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: MISSING_CONFIG_ERROR };
  }
  const supabase = createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: input.email.trim().toLowerCase(),
    password: input.password,
  });

  if (error || !data.user) {
    return { ok: false, error: error?.message || "Sign in failed." };
  }

  if (!data.user.email_confirmed_at) {
    await supabase.auth.signOut();
    return {
      ok: false,
      error: "Please verify your email address before signing in.",
    };
  }

  return { ok: true, user: mapUser(data.user) };
}

export async function resendSupabaseSignupEmail(
  email: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: MISSING_CONFIG_ERROR };
  }
  const supabase = createClient();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email: email.trim().toLowerCase(),
    options: {
      emailRedirectTo: `${window.location.origin}/auth/callback`,
    },
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function signOutSupabaseUser(): Promise<void> {
  if (!isSupabaseConfigured()) return;
  const supabase = createClient();
  await supabase.auth.signOut();
}

export async function requestSupabasePasswordReset(
  email: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: MISSING_CONFIG_ERROR };
  }
  const supabase = createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(
    email.trim().toLowerCase(),
    {
      redirectTo: `${window.location.origin}/auth/callback?type=recovery&next=/reset-password`,
    }
  );
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function updateSupabasePassword(
  newPassword: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: MISSING_CONFIG_ERROR };
  }
  if (newPassword.length < 6) {
    return { ok: false, error: "Password must be at least 6 characters." };
  }
  const supabase = createClient();
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function signInWithSupabaseOAuth(
  provider: OAuthProvider
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: MISSING_CONFIG_ERROR };
  }
  const supabase = createClient();
  const { error } = await supabase.auth.signInWithOAuth({
    provider,
    options: {
      redirectTo: `${window.location.origin}/auth/callback`,
      ...(provider === "google"
        ? { queryParams: { access_type: "offline", prompt: "select_account" } }
        : {}),
    },
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}