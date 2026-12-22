import { appConfig } from "@/lib/app-config";
import axios, {
  AxiosError,
  type AxiosRequestConfig,
  type RawAxiosRequestHeaders,
} from "axios";

type ApiSuccessEnvelope<T> = {
  success: true;
  message?: string;
  data: T;
  meta: Record<string, unknown>;
};

type ApiErrorEnvelope = {
  success: false;
  error: {
    code: string;
    message: string;
    details: Array<{ field?: string; message: string }>;
  };
  meta: Record<string, unknown>;
};

const TOKEN_STORAGE_KEY = "glamsync_token";
const REFRESH_STORAGE_KEY = "glamsync_refresh_token";
const BUSINESS_STORAGE_KEY = "glamsync_business_id";

/**
 * Pluggable synchronous key/value store for auth credentials.
 *
 * The web app backs this with localStorage. React Native has no localStorage,
 * so the mobile app installs its own adapter at startup (see setAuthStorage)
 * — e.g. a synchronous MMKV/SecureStore wrapper — and the rest of this module,
 * plus lib/auth.ts, works unchanged on both platforms.
 */
export interface AuthStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const webStorage: AuthStorage = {
  getItem: (key) => (typeof window === "undefined" ? null : localStorage.getItem(key)),
  setItem: (key, value) => {
    if (typeof window !== "undefined") localStorage.setItem(key, value);
  },
  removeItem: (key) => {
    if (typeof window !== "undefined") localStorage.removeItem(key);
  },
};

let authStorage: AuthStorage = webStorage;

/** Replace the credential store (call once, before any API request). */
export function setAuthStorage(storage: AuthStorage) {
  authStorage = storage;
}

// An error response from the API. Still a plain Error, carrying the
// server's error code/message plus any field-level validation details.
export class ApiRequestError extends Error {
  code?: string;
  statusCode?: number;
  details?: Array<{ field?: string; message: string }>;

  constructor(
    message: string,
    statusCode?: number,
    code?: string,
    details?: Array<{ field?: string; message: string }>,
  ) {
    super(message);
    this.name = "ApiRequestError";
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export type ApiRequestOptions = Omit<RequestInit, "body"> & {
  baseUrl?: string;
  body?: BodyInit | Record<string, unknown> | null;
  /** Any plain object of query params; values are stringified, arrays repeat the key. */
  query?: object;
  /** Explicit business id for this call; defaults to the stored "current business". */
  businessId?: string;
  /** Skip attaching the Authorization header (e.g. public booking endpoints). */
  skipAuth?: boolean;
};

function buildUrl(endpoint: string, query?: object, baseUrl = appConfig.apiUrl) {
  const path = endpoint.startsWith("/api/")
    ? endpoint
    : `${appConfig.apiPrefix}/${endpoint.replace(/^\/+/, "")}`;

  const url = endpoint.startsWith("http")
    ? new URL(endpoint)
    : new URL(`${baseUrl}${path}`);

  if (query) {
    Object.entries(query as Record<string, unknown>).forEach(([key, value]) => {
      const values = Array.isArray(value) ? value : [value];
      values.forEach((item) => {
        if (item !== undefined && item !== null) {
          url.searchParams.append(key, String(item));
        }
      });
    });
  }

  return url.toString();
}

function headersToObject(
  headers: ApiRequestOptions["headers"],
): RawAxiosRequestHeaders | undefined {
  if (!headers) return undefined;

  if (headers instanceof Headers) {
    return Object.fromEntries(headers.entries());
  }

  if (Array.isArray(headers)) {
    return Object.fromEntries(headers);
  }

  return headers as RawAxiosRequestHeaders;
}

export function getStoredToken(): string | undefined {
  return authStorage.getItem(TOKEN_STORAGE_KEY) ?? undefined;
}

export function setStoredToken(token: string | undefined) {
  if (token) authStorage.setItem(TOKEN_STORAGE_KEY, token);
  else authStorage.removeItem(TOKEN_STORAGE_KEY);
}

export function getStoredRefreshToken(): string | undefined {
  return authStorage.getItem(REFRESH_STORAGE_KEY) ?? undefined;
}

export function setStoredRefreshToken(token: string | undefined) {
  if (token) authStorage.setItem(REFRESH_STORAGE_KEY, token);
  else authStorage.removeItem(REFRESH_STORAGE_KEY);
}

export function getStoredBusinessId(): string | undefined {
  return authStorage.getItem(BUSINESS_STORAGE_KEY) ?? undefined;
}

export function setStoredBusinessId(businessId: string | undefined) {
  if (businessId) authStorage.setItem(BUSINESS_STORAGE_KEY, businessId);
  else authStorage.removeItem(BUSINESS_STORAGE_KEY);
}

export const axiosClient = axios.create();

export async function apiRequest<T>(
  endpoint: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const { baseUrl, body, businessId, headers, method, query, signal, skipAuth } = options;

  try {
    const requestHeaders = headersToObject(headers) ?? {};

    if (!skipAuth) {
      const token = getStoredToken();
      if (token && !requestHeaders.Authorization && !requestHeaders.authorization) {
        requestHeaders.Authorization = `Bearer ${token}`;
      }

      const resolvedBusinessId = businessId ?? getStoredBusinessId();
      if (resolvedBusinessId && !requestHeaders["x-business-id"]) {
        requestHeaders["x-business-id"] = resolvedBusinessId;
      }
    }

    const response = await axiosClient.request({
      data: body,
      headers: requestHeaders,
      method,
      signal: signal ?? undefined,
      url: buildUrl(endpoint, query, baseUrl),
    } satisfies AxiosRequestConfig);

    const responseBody = response.data as ApiSuccessEnvelope<T> | T;

    if (
      responseBody &&
      typeof responseBody === "object" &&
      "success" in responseBody &&
      "data" in responseBody
    ) {
      return (responseBody as ApiSuccessEnvelope<T>).data;
    }

    return responseBody as T;
  } catch (error) {
    if (error instanceof AxiosError) {
      const body = error.response?.data as ApiErrorEnvelope | undefined;
      throw new ApiRequestError(
        body?.error?.message ?? "The request could not be completed.",
        error.response?.status,
        body?.error?.code,
        body?.error?.details,
      );
    }

    throw error;
  }
}

export const apiClient = {
  delete: <T>(endpoint: string, options?: ApiRequestOptions) =>
    apiRequest<T>(endpoint, { ...options, method: "DELETE" }),
  get: <T>(endpoint: string, options?: ApiRequestOptions) =>
    apiRequest<T>(endpoint, { ...options, method: "GET" }),
  patch: <T>(endpoint: string, body?: object, options?: ApiRequestOptions) =>
    apiRequest<T>(endpoint, { ...options, body: body as Record<string, unknown>, method: "PATCH" }),
  post: <T>(endpoint: string, body?: object, options?: ApiRequestOptions) =>
    apiRequest<T>(endpoint, { ...options, body: body as Record<string, unknown>, method: "POST" }),
  put: <T>(endpoint: string, body?: object, options?: ApiRequestOptions) =>
    apiRequest<T>(endpoint, { ...options, body: body as Record<string, unknown>, method: "PUT" }),
};
