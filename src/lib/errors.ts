export type DomainErrorCode =
  | "VALIDATION_ERROR"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "RATE_LIMITED"
  | "EXTERNAL_SOURCE_ERROR"
  | "QUOTA_EXHAUSTED"
  | "LEASE_CONFLICT"
  | "INTERNAL_ERROR";

/**
 * Base typed error for ExamAhead server and domain boundaries.
 * Never includes sensitive credentials or raw stack traces in public messages.
 */
export class DomainError extends Error {
  readonly code: DomainErrorCode;
  readonly statusCode: number;
  readonly details?: Record<string, unknown>;

  constructor(
    code: DomainErrorCode,
    message: string,
    statusCode = 500,
    details?: Record<string, unknown>
  ) {
    super(message);
    this.name = "DomainError";
    this.code = code;
    this.statusCode = statusCode;
    this.details = details;
  }
}

export class ValidationError extends DomainError {
  constructor(message = "Invalid request payload", details?: Record<string, unknown>) {
    super("VALIDATION_ERROR", message, 400, details);
    this.name = "ValidationError";
  }
}

export class UnauthorizedError extends DomainError {
  constructor(message = "Authentication required") {
    super("UNAUTHORIZED", message, 401);
    this.name = "UnauthorizedError";
  }
}

export class ForbiddenError extends DomainError {
  constructor(message = "Forbidden") {
    super("FORBIDDEN", message, 403);
    this.name = "ForbiddenError";
  }
}

export class NotFoundError extends DomainError {
  constructor(message = "Resource not found") {
    super("NOT_FOUND", message, 404);
    this.name = "NotFoundError";
  }
}

export class RateLimitError extends DomainError {
  constructor(message = "Too many requests", retryAfterSec?: number) {
    super("RATE_LIMITED", message, 429, retryAfterSec ? { retryAfterSec } : undefined);
    this.name = "RateLimitError";
  }
}

export class ExternalSourceError extends DomainError {
  constructor(message = "External source request failed", details?: Record<string, unknown>) {
    super("EXTERNAL_SOURCE_ERROR", message, 502, details);
    this.name = "ExternalSourceError";
  }
}

export class QuotaExhaustedError extends DomainError {
  constructor(message = "Free-tier quota exhausted", details?: Record<string, unknown>) {
    super("QUOTA_EXHAUSTED", message, 429, details);
    this.name = "QuotaExhaustedError";
  }
}

export class LeaseConflictError extends DomainError {
  constructor(message = "Ingestion lease lost or held by another worker") {
    super("LEASE_CONFLICT", message, 409);
    this.name = "LeaseConflictError";
  }
}

export function isDomainError(err: unknown): err is DomainError {
  return err instanceof DomainError;
}
