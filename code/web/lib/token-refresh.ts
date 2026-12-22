import axios from "axios";
import { appConfig } from "@/lib/app-config";
import { endpoints } from "@/lib/endpoints";
import {
  getStoredRefreshToken,
  setStoredRefreshToken,
  setStoredToken,
} from "@/lib/api-client";

/**
 * Access-token renewal against POST /auth/refresh.
 *
 * The server issues STRICTLY SINGLE-USE refresh tokens: each refresh revokes
 * the presented token and returns a new pair in the same token family. Presenting
 * an already-spent token is treated as theft/replay — the server revokes the
 * entire family (SESSION_REUSE_DETECTED), signing the user out of every device.
 *
 * Two rules follow, and both matter:
 *
 *  1. Single-flight. If several requests 401 at once (a dashboard screen fires
 *     many queries in parallel), they must not each POST the same refresh token
 *     — the first would succeed and the rest would look like replay, logging the
 *     user out. Every caller therefore awaits ONE shared in-flight promise.
 *
 *  2. Store-before-return. The rotated refresh token is persisted before the
 *     promise resolves, so a later refresh never re-presents a spent token.
 *
 * This module deliberately uses a bare axios instance rather than the shared
 * apiClient: the shared client carries the response interceptor that triggers
 * refresh, and routing this call through it would recurse.
 */

interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

let inFlight: Promise<string | null> | null = null;

/** Called when refresh fails terminally and the session cannot be recovered. */
let onSessionExpired: (() => void) | null = null;

export function setSessionExpiredHandler(handler: () => void) {
  onSessionExpired = handler;
}

async function performRefresh(): Promise<string | null> {
  const refreshToken = getStoredRefreshToken();
  if (!refreshToken) return null;

  try {
    const response = await axios.post(
      `${appConfig.apiUrl}${appConfig.apiPrefix}${endpoints.auth.refresh}`,
      { refreshToken },
      { headers: { "Content-Type": "application/json" } },
    );

    const tokens = response.data?.data?.tokens as TokenPair | undefined;
    if (!tokens?.accessToken || !tokens?.refreshToken) return null;

    // Persist the rotated pair BEFORE resolving, so no later caller can
    // re-present the token we just spent.
    setStoredToken(tokens.accessToken);
    setStoredRefreshToken(tokens.refreshToken);

    return tokens.accessToken;
  } catch {
    // Expired, revoked, or reuse-detected — all unrecoverable. Clearing the
    // refresh token stops any retry loop; the caller signs the user out.
    setStoredRefreshToken(undefined);
    return null;
  }
}

/**
 * Returns a fresh access token, or null if the session cannot be renewed.
 * Concurrent callers share one network round-trip.
 */
export function refreshAccessToken(): Promise<string | null> {
  inFlight ??= performRefresh().finally(() => {
    inFlight = null;
  });

  return inFlight;
}

/** Invoked by the interceptor once refresh has definitively failed. */
export function notifySessionExpired() {
  onSessionExpired?.();
}
