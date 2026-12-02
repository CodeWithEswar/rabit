import { createHash } from "node:crypto"
import { McpPolicyError } from "./contracts"

const SENSITIVE_KEY_PATTERN =
  /(authorization|token|secret|password|mfa|recovery|cookie|private|api[-_]?key|service[-_]?role|content|notes?)/i

export type LogLevel = "debug" | "info" | "warn" | "error"

const LEVEL_RANK: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
}

export function redactLogPayload(value: unknown, depth = 0): unknown {
  if (depth > 5) return "[Truncated]"
  if (value === null || value === undefined) return value
  if (typeof value === "string") {
    if (
      /^Bearer\s+/i.test(value) ||
      value.startsWith("sb_secret_") ||
      value.startsWith("sbp_")
    ) {
      return "[REDACTED]"
    }
    return value.length > 256 ? `${value.slice(0, 256)}…` : value
  }
  if (typeof value === "number" || typeof value === "boolean") return value
  if (Array.isArray(value)) {
    return value.slice(0, 20).map((item) => redactLogPayload(item, depth + 1))
  }
  if (typeof value === "object") {
    const out: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(value)) {
      if (SENSITIVE_KEY_PATTERN.test(k)) {
        out[k] = "[REDACTED]"
      } else {
        out[k] = redactLogPayload(v, depth + 1)
      }
    }
    return out
  }
  return String(value)
}

export class McpStructuredLogger {
  private readonly minRank: number

  constructor(
    private readonly service = "rabit-mcp",
    level: LogLevel = "info",
    private readonly sink: (line: string) => void = (line) => {
      process.stderr.write(`${line}\n`)
    },
  ) {
    this.minRank = LEVEL_RANK[level]
  }

  log(
    level: LogLevel,
    message: string,
    fields: Record<string, unknown> = {},
  ): void {
    if (LEVEL_RANK[level] < this.minRank) return
    const safeFields = redactLogPayload(fields) as Record<string, unknown>
    const entry = {
      timestamp: new Date().toISOString(),
      level,
      service: this.service,
      message,
      ...safeFields,
    }
    this.sink(JSON.stringify(entry))
  }
}

export type RateLimitDecision = {
  allowed: boolean
  remaining: number
  retryAfterSeconds: number
}

export type RateLimitStore = (
  bucketKey: string,
  limit: number,
  windowSeconds: number,
) => Promise<RateLimitDecision>

export class MemoryRateLimiter {
  private readonly buckets = new Map<
    string,
    { count: number; resetAt: number }
  >()
  private readonly maxBuckets = 5000

  check(
    bucketKey: string,
    limit: number,
    windowSeconds: number,
  ): RateLimitDecision {
    const now = Date.now()
    const windowMs = Math.max(1, windowSeconds) * 1000
    const existing = this.buckets.get(bucketKey)

    if (!existing || existing.resetAt <= now) {
      if (this.buckets.size >= this.maxBuckets) {
        const oldestKey = this.buckets.keys().next().value
        if (oldestKey) this.buckets.delete(oldestKey)
      }
      this.buckets.set(bucketKey, { count: 1, resetAt: now + windowMs })
      return {
        allowed: true,
        remaining: Math.max(0, limit - 1),
        retryAfterSeconds: 0,
      }
    }

    existing.count += 1
    const allowed = existing.count <= limit
    return {
      allowed,
      remaining: Math.max(0, limit - existing.count),
      retryAfterSeconds: allowed
        ? 0
        : Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    }
  }
}

export function createRateLimitEvaluator(distributedStore?: RateLimitStore) {
  const localLimiter = new MemoryRateLimiter()
  return async function enforceMcpRateLimit(options: {
    authenticated: boolean
    operation: "read" | "write"
    capabilityName: string
    subjectKey: string
  }): Promise<RateLimitDecision> {
    const limit =
      options.operation === "write" ? 20 : options.authenticated ? 120 : 60
    const bucketKey = `mcp:${options.operation}:${options.capabilityName}:${options.subjectKey}`

    if (distributedStore) {
      return distributedStore(bucketKey, limit, 60)
    }
    return localLimiter.check(bucketKey, limit, 60)
  }
}

/** Deterministic SHA-256 digest over canonical JSON input for idempotency & approvals. */
export function computeCanonicalInputDigest(value: unknown): string {
  const normalized = canonicalizeValue(value)
  return createHash("sha256").update(JSON.stringify(normalized)).digest("hex")
}

function canonicalizeValue(value: unknown): unknown {
  if (value === null || typeof value !== "object") return value
  if (Array.isArray(value)) return value.map(canonicalizeValue)
  const sorted: Record<string, unknown> = {}
  for (const key of Object.keys(value).sort()) {
    sorted[key] = canonicalizeValue((value as Record<string, unknown>)[key])
  }
  return sorted
}

export function assertMatchingIdempotencyDigest(
  existingDigest: string,
  incomingInput: unknown,
): void {
  const incomingDigest = computeCanonicalInputDigest(incomingInput)
  if (existingDigest !== incomingDigest) {
    throw new McpPolicyError(
      "CONFLICT",
      "Idempotency key cannot be reused with different operation parameters.",
      409,
    )
  }
}
