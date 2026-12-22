import { create } from "zustand";
import {
  apiClient,
  setStoredBusinessId,
  setStoredToken,
  getStoredToken,
  getStoredRefreshToken,
  setStoredRefreshToken,
} from "@/lib/api-client";
import { endpoints } from "@/lib/endpoints";
import { refreshAccessToken, setSessionExpiredHandler } from "@/lib/token-refresh";

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  avatarUrl: string | null;
}

export interface Business {
  businessId: string;
  businessName: string;
  businessSlug: string;
  role: string;
}

interface AuthState {
  user: AuthUser | null;
  business: Business | null;
  setUser: (user: AuthUser | null) => void;
  setBusiness: (business: Business | null) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  business: null,
  setUser: (user) => set({ user }),
  setBusiness: (business) => set({ business }),
}));

interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

interface LoginResponse {
  user: AuthUser;
  tokens: TokenPair;
}

interface RegisterInput {
  fullName: string;
  email: string;
  phone?: string;
  password: string;
}

/** Returns the path to redirect to after a successful auth. */
async function afterAuthenticated(user: AuthUser, tokens: TokenPair): Promise<string> {
  setStoredToken(tokens.accessToken);
  // Persisted so the 12h access token can be renewed silently instead of
  // forcing a fresh sign-in every day.
  setStoredRefreshToken(tokens.refreshToken);
  useAuthStore.getState().setUser(user);

  const businesses = await apiClient.get<Business[]>(endpoints.memberships.myBusinesses);
  const firstBusiness = businesses[0];
  if (firstBusiness) {
    setStoredBusinessId(firstBusiness.businessId);
    useAuthStore.getState().setBusiness(firstBusiness);
    return "/dashboard";
  }

  // No business yet — send to Settings to complete the Business Profile
  return "/settings";
}

/** Returns the redirect path ("/dashboard" or "/onboarding"). */
export async function login(email: string, password: string): Promise<string> {
  const response = await apiClient.post<LoginResponse>(endpoints.auth.login, { email, password });
  return afterAuthenticated(response.user, response.tokens);
}

/** Returns the redirect path ("/dashboard" or "/onboarding"). */
export async function register(input: RegisterInput): Promise<string> {
  const response = await apiClient.post<LoginResponse>(endpoints.auth.register, {
    fullName: input.fullName,
    email: input.email,
    phone: input.phone || undefined,
    password: input.password,
  });
  return afterAuthenticated(response.user, response.tokens);
}


export function signOut(): void {
  setStoredToken(undefined);
  setStoredRefreshToken(undefined);
  setStoredBusinessId(undefined);
  useAuthStore.getState().setUser(null);
  useAuthStore.getState().setBusiness(null);
}

/**
 * Signs out and revokes the session server-side, so the refresh token cannot
 * be used again. Local state is cleared even if the network call fails.
 */
export async function signOutEverywhere(): Promise<void> {
  const refreshToken = getStoredRefreshToken();
  try {
    if (refreshToken) {
      await apiClient.post(endpoints.auth.logout, { refreshToken });
    }
  } catch {
    // Already-revoked or offline — the local clear below is what matters.
  } finally {
    signOut();
  }
}

/**
 * Lets the token-refresh layer clear auth state when a session cannot be
 * renewed. Registered once at app startup.
 */
setSessionExpiredHandler(() => {
  signOut();
});

export function isAuthenticated(): boolean {
  // A refresh token alone still counts: the access token may have expired
  // while the session itself is perfectly valid and renewable.
  return Boolean(getStoredToken() || getStoredRefreshToken());
}

/** Rehydrates the auth store from the stored token by fetching the current user. */
export async function restoreSession(): Promise<boolean> {
  if (!getStoredToken() && !getStoredRefreshToken()) return false;

  // Returning to the app after the 12h access token expired: renew up front so
  // the first screen does not flash an error before the interceptor recovers.
  if (!getStoredToken() && getStoredRefreshToken()) {
    const renewed = await refreshAccessToken();
    if (!renewed) {
      signOut();
      return false;
    }
  }

  try {
    const user = await apiClient.get<AuthUser>(endpoints.auth.me);
    useAuthStore.getState().setUser(user);

    const businesses = await apiClient.get<Business[]>(endpoints.memberships.myBusinesses);
    const firstBusiness = businesses[0];
    if (firstBusiness) {
      setStoredBusinessId(firstBusiness.businessId);
      useAuthStore.getState().setBusiness(firstBusiness);
    }
    return true;
  } catch {
    signOut();
    return false;
  }
}
