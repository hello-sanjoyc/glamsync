export interface AppErrorDetail {
  field?: string;
  message: string;
}

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details: AppErrorDetail[];
  public readonly isOperational: boolean;

  constructor(
    statusCode: number,
    code: string,
    message: string,
    details: AppErrorDetail[] = [],
  ) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = true;
    Object.setPrototypeOf(this, AppError.prototype);
  }

  static badRequest(code: string, message: string, details: AppErrorDetail[] = []): AppError {
    return new AppError(400, code, message, details);
  }

  static unauthorized(code = 'UNAUTHORIZED', message = 'Authentication required'): AppError {
    return new AppError(401, code, message);
  }

  static forbidden(code = 'FORBIDDEN', message = 'You do not have access to this resource'): AppError {
    return new AppError(403, code, message);
  }

  static notFound(code = 'NOT_FOUND', message = 'Resource not found'): AppError {
    return new AppError(404, code, message);
  }

  static conflict(code: string, message: string): AppError {
    return new AppError(409, code, message);
  }

  static unprocessable(code: string, message: string, details: AppErrorDetail[] = []): AppError {
    return new AppError(422, code, message, details);
  }

  static tooManyRequests(code = 'RATE_LIMITED', message = 'Too many requests'): AppError {
    return new AppError(429, code, message);
  }

  static internal(code = 'INTERNAL_ERROR', message = 'An unexpected error occurred'): AppError {
    return new AppError(500, code, message);
  }

  static serviceUnavailable(code = 'SERVICE_UNAVAILABLE', message = 'Service temporarily unavailable'): AppError {
    return new AppError(503, code, message);
  }
}
