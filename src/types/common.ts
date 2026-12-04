/**
 * Cross-cutting, domain-agnostic types shared by every feature module.
 * Domain types (Course, Exam, …) live inside their feature's `types/` folder.
 */

/** Opaque identifier (UUID in PostgreSQL / Supabase). */
export type Id = string;

/** ISO-8601 timestamp string, as returned by PostgreSQL `timestamptz`. */
export type ISODateTimeString = string;

/** ISO-8601 calendar date string (`YYYY-MM-DD`), PostgreSQL `date`. */
export type ISODateString = string;

/** Standard audit columns present on every persisted entity. */
export interface Timestamps {
  createdAt: ISODateTimeString;
  updatedAt: ISODateTimeString;
}

/** Base shape for persisted, user-owned entities. */
export interface Entity extends Timestamps {
  id: Id;
}

/**
 * Explicit success/failure result for data-access and server actions.
 * Preferred over throwing for expected failures (validation, not found, …).
 */
export type Result<TData, TError = AppError> =
  | { ok: true; data: TData }
  | { ok: false; error: TError };

/** Normalised application error shape crossing the data-access boundary. */
export interface AppError {
  code:
    | "VALIDATION"
    | "NOT_FOUND"
    | "UNAUTHORIZED"
    | "FORBIDDEN"
    | "CONFLICT"
    | "UNKNOWN";
  message: string;
  /** Field-level messages, keyed by field path (for forms). */
  fieldErrors?: Record<string, string[]>;
}

/** Offset pagination request. */
export interface PageRequest {
  page: number;
  pageSize: number;
}

/** Paginated response envelope. */
export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}
