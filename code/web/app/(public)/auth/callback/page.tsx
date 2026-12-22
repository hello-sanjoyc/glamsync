"use client";
import { Suspense, useEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  setStoredToken,
  setStoredRefreshToken,
  setStoredBusinessId,
  apiClient,
} from "@/lib/api-client";
import { useAuthStore, type AuthUser, type Business } from "@/lib/auth";
import { endpoints } from "@/lib/endpoints";

/**
 * Landing page for the Google OAuth callback redirect from Fastify.
 * URL: /auth/callback?token=...&refreshToken=...&error=...
 *
 * Fastify redirects here after completing the OAuth flow. We store the
 * tokens, fetch the user and businesses, then navigate to /dashboard.
 */
function AuthCallbackHandler() {
  const router = useRouter();
  const params = useSearchParams();
  const handled = useRef(false);

  useEffect(() => {
    if (handled.current) return;
    handled.current = true;

    const token = params.get("token");
    const refreshToken = params.get("refreshToken");
    const error = params.get("error");

    if (error || !token) {
      const reason = error ?? "missing_token";
      router.replace(`/login?error=${encodeURIComponent(reason)}`);
      return;
    }

    (async () => {
      try {
        setStoredToken(token);
        // Fastify redirects here with both tokens; persisting the refresh token
        // keeps Google sign-ins from expiring after 12h like password logins.
        if (refreshToken) setStoredRefreshToken(refreshToken);

        const user = await apiClient.get<AuthUser>(endpoints.auth.me);
        useAuthStore.getState().setUser(user);

        const businesses = await apiClient.get<Business[]>(endpoints.memberships.myBusinesses);
        const first = businesses[0];
        if (first) {
          setStoredBusinessId(first.businessId);
          useAuthStore.getState().setBusiness(first);
          router.replace("/dashboard");
        } else {
          // New user — no business yet, complete Business Profile in Settings
          router.replace("/settings");
        }
      } catch {
        setStoredToken(undefined);
        setStoredRefreshToken(undefined);
        router.replace("/login?error=auth_failed");
      }
    })();
  }, [params, router]);

  return <SigningInSpinner />;
}

function SigningInSpinner() {
  return (
    <div className="mesh-bg flex min-h-screen items-center justify-center">
      <div className="text-center">
        <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-rosePrimary border-t-transparent" />
        <p className="text-sm text-plumMuted">Signing you in…</p>
      </div>
    </div>
  );
}

/**
 * useSearchParams() opts a page into client-side rendering, which Next refuses
 * to prerender unless the reading component sits inside a Suspense boundary.
 * The handler is therefore isolated below, with the same spinner as fallback
 * so the visible result is identical either way.
 */
export default function AuthCallbackPage() {
  return (
    <Suspense fallback={<SigningInSpinner />}>
      <AuthCallbackHandler />
    </Suspense>
  );
}
