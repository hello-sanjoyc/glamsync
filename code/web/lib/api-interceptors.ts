"use client";

/**
 * Registers Axios interceptors that fire toast notifications centrally for
 * every API response. Call once from a client-side provider.
 *
 * Rules:
 *  - GET / HEAD / OPTIONS  → never show a success toast (read-only, too noisy)
 *  - POST / PATCH / PUT / DELETE → show server's `message` if present
 *  - Any HTTP error → always show toast.error (the interceptor throws ApiRequestError
 *    so React Query also sees the error, but the toast is shown here, not per-call)
 */

import { AxiosError, type InternalAxiosRequestConfig } from "axios";
import { toast as _toast } from "react-toastify";
import { axiosClient, ApiRequestError, getStoredRefreshToken } from "@/lib/api-client";
import { refreshAccessToken, notifySessionExpired } from "@/lib/token-refresh";

type ApiSuccessEnvelope = {
  success: true;
  message?: string;
  data: unknown;
};

type ApiErrorEnvelope = {
  success: false;
  error: { code: string; message: string; details: Array<{ field?: string; message: string }> };
};

const MUTATING = new Set(["post", "patch", "put", "delete"]);

/** Marks a request we have already retried once, so a failure cannot loop. */
type RetryableConfig = InternalAxiosRequestConfig & { _retriedAfterRefresh?: boolean };

let registered = false;

export function initApiInterceptors() {
  if (registered || typeof window === "undefined") return;
  registered = true;

  // ── Response success interceptor ───────────────────────────────────────────
  axiosClient.interceptors.response.use(
    (response) => {
      const method = (response.config.method ?? "").toLowerCase();
      if (!MUTATING.has(method)) return response;

      const body = response.data as ApiSuccessEnvelope | unknown;
      if (
        body &&
        typeof body === "object" &&
        "success" in body &&
        (body as ApiSuccessEnvelope).success === true
      ) {
        const msg = (body as ApiSuccessEnvelope).message;
        if (msg) _toast.success(msg);
      }

      return response;
    },

    // ── Response error interceptor ────────────────────────────────────────────
    (error: AxiosError) => {
      // Network / timeout — no server body
      if (!error.response) {
        _toast.error("Network error — please check your connection.");
        return Promise.reject(error);
      }

      const status = error.response.status;
      const body = error.response.data as ApiErrorEnvelope | undefined;
      const message =
        body?.error?.message ?? "Something went wrong. Please try again.";

      // ── 401 → try once to renew the access token, then replay the request ──
      //
      // Skipped when: this request was already retried (no loops), the failing
      // call IS /auth/refresh or a login/register (no token to renew yet), or
      // no refresh token is stored at all.
      const config = error.config as RetryableConfig | undefined;
      const isAuthEndpoint = Boolean(config?.url?.includes("/auth/"));

      if (
        status === 401 &&
        config &&
        !config._retriedAfterRefresh &&
        !isAuthEndpoint &&
        getStoredRefreshToken()
      ) {
        config._retriedAfterRefresh = true;

        return refreshAccessToken().then((accessToken) => {
          if (!accessToken) {
            // Session is genuinely gone — let the app sign out and redirect.
            notifySessionExpired();
            return Promise.reject(
              new ApiRequestError(
                "Your session has expired. Please sign in again.",
                401,
                body?.error?.code,
                body?.error?.details,
              ),
            );
          }

          config.headers.Authorization = `Bearer ${accessToken}`;
          return axiosClient.request(config);
        });
      }

      // 401 = session expired; DashboardShell handles the redirect silently
      if (status !== 401) {
        _toast.error(message);
      }

      // Re-throw as ApiRequestError so React Query / callers still see a typed error
      return Promise.reject(
        new ApiRequestError(
          message,
          status,
          body?.error?.code,
          body?.error?.details,
        ),
      );
    },
  );
}
