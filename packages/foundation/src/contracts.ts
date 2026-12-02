import { z } from "zod"

export const operationId = z.string().regex(/^[a-z][a-z0-9.-]{0,63}$/)
export const pagination = z.object({
  page: z.coerce.number().int().min(1).max(100_000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(12),
  search: z.string().trim().max(120).default(""),
})

export const errorMessages = {
  VALIDATION_ERROR: "Check the information and try again.",
  INVALID_REQUEST: "The request could not be processed.",
  UNAUTHENTICATED: "Sign in to continue.",
  FORBIDDEN: "You do not have access to this operation.",
  NOT_FOUND: "The requested item could not be found.",
  CONFLICT: "The item has changed. Refresh and try again.",
  RATE_LIMITED: "Too many requests. Try again shortly.",
  NETWORK_ERROR: "Could not reach Rabit. Check your connection and try again.",
  REQUEST_TIMEOUT: "The request took too long. Try again.",
  CANCELLED: "The operation was cancelled.",
  SERVICE_UNAVAILABLE: "The service is temporarily unavailable.",
  INVALID_RESPONSE: "The service returned an unexpected response.",
  STORAGE_ERROR: "Your changes could not be stored on this device.",
  UNKNOWN_ERROR: "Something went wrong. Try again.",
} as const

export type ErrorCode = keyof typeof errorMessages
export type FieldErrors = Record<string, string[]>
export type AppError = {
  code: ErrorCode
  message: string
  fieldErrors?: FieldErrors
  requestId?: string
  retryAfter?: number
  status?: number
}

export type ApiResult<T> =
  { ok: true; data: T; requestId?: string } | { ok: false; error: AppError }

export function appError(
  code: ErrorCode,
  details: Omit<Partial<AppError>, "code" | "message"> = {},
): AppError {
  return { ...details, code, message: errorMessages[code] }
}

export const fieldErrors = z.record(
  z
    .string()
    .max(120)
    .regex(/^[a-z\d_-]+(?:\.[a-z\d_-]+)*$/i)
    .refine(
      (path) =>
        !path
          .split(".")
          .some((part) =>
            ["__proto__", "constructor", "prototype"].includes(part),
          ),
    ),
  z.array(z.string().max(240)).max(4),
)

export function domainEvent<T extends z.ZodType>(payload: T) {
  return z.strictObject({
    id: z.uuid(),
    type: operationId,
    version: z.number().int().positive(),
    occurredAt: z.iso.datetime({ offset: true }),
    correlationId: z.uuid().optional(),
    payload,
  })
}

export type Actor = { id: string; capabilities: readonly string[] }
export type AccessDecision =
  | { allowed: true }
  | { allowed: false; reason: "unauthenticated" | "forbidden" }

export function authorize(
  actor: Actor | null,
  capability: string,
): AccessDecision {
  if (!actor) return { allowed: false, reason: "unauthenticated" }
  return actor.capabilities.includes(capability)
    ? { allowed: true }
    : { allowed: false, reason: "forbidden" }
}

export type RateLimitRequest = {
  operation: string
  actorId: string
  limit: number
  windowMs: number
}
export type RateLimitDecision = {
  allowed: boolean
  remaining: number
  retryAfterMs: number
}
export interface RateLimiter {
  check(request: RateLimitRequest): Promise<RateLimitDecision>
}

export interface FileStorage {
  read(key: string, signal?: AbortSignal): Promise<Blob | undefined>
  write(key: string, value: Blob, signal?: AbortSignal): Promise<void>
  remove(key: string, signal?: AbortSignal): Promise<void>
}

export type LogEntry = {
  level: "debug" | "info" | "warn" | "error"
  module: string
  operation: string
  code?: ErrorCode
  requestId?: string
  correlationId?: string
  durationMs?: number
}

const safeIdentifier = /^[\w.-]{1,100}$/
export function safeRequestId(value: string | null | undefined) {
  return value && safeIdentifier.test(value) ? value : undefined
}

export function log(entry: LogEntry) {
  const {
    level,
    module,
    operation,
    code,
    requestId,
    correlationId,
    durationMs,
  } = entry
  console[level]({
    module: safeRequestId(module),
    operation: safeRequestId(operation),
    code,
    requestId: safeRequestId(requestId),
    correlationId: safeRequestId(correlationId),
    durationMs: Number.isFinite(durationMs) ? durationMs : undefined,
  })
}
