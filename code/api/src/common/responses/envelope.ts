export interface SuccessMeta {
  requestId: string;
  [key: string]: unknown;
}

export interface SuccessEnvelope<T> {
  success: true;
  message?: string;
  data: T;
  meta: SuccessMeta;
}

export interface PaginationMeta extends SuccessMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedEnvelope<T> {
  success: true;
  data: T[];
  meta: PaginationMeta;
}

export interface ErrorEnvelope {
  success: false;
  error: {
    code: string;
    message: string;
    details: Array<{ field?: string; message: string }>;
  };
  meta: SuccessMeta;
}

export function successResponse<T>(data: T, requestId: string, message?: string): SuccessEnvelope<T> {
  return {
    success: true,
    ...(message ? { message } : {}),
    data,
    meta: { requestId },
  };
}

export function paginatedResponse<T>(
  data: T[],
  requestId: string,
  page: number,
  limit: number,
  total: number,
): PaginatedEnvelope<T> {
  return {
    success: true,
    data,
    meta: {
      requestId,
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export function errorResponse(
  code: string,
  message: string,
  requestId: string,
  details: Array<{ field?: string; message: string }> = [],
): ErrorEnvelope {
  return {
    success: false,
    error: { code, message, details },
    meta: { requestId },
  };
}
