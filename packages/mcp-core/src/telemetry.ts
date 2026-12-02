export interface McpUsageMetrics {
  requestsTotal: number
  toolCallsTotal: number
  errorsTotal: number
  authFailuresTotal: number
  scopeDenialsTotal: number
  rateLimitsTotal: number
  timeoutsTotal: number
  cancellationsTotal: number
  activeRequests: number
  byCapability: Record<
    string,
    {
      calls: number
      errors: number
      lastDurationMs: number
      p95DurationMs: number
    }
  >
}

export class McpMetricsCollector {
  private requestsTotal = 0
  private toolCallsTotal = 0
  private errorsTotal = 0
  private authFailuresTotal = 0
  private scopeDenialsTotal = 0
  private rateLimitsTotal = 0
  private timeoutsTotal = 0
  private cancellationsTotal = 0
  private activeRequests = 0
  private readonly samples = new Map<
    string,
    { calls: number; errors: number; durations: number[] }
  >()

  beginRequest(): void {
    this.requestsTotal += 1
    this.activeRequests += 1
  }

  endRequest(): void {
    this.activeRequests = Math.max(0, this.activeRequests - 1)
  }

  recordAuthFailure(): void {
    this.authFailuresTotal += 1
    this.errorsTotal += 1
  }

  recordScopeDenial(): void {
    this.scopeDenialsTotal += 1
    this.errorsTotal += 1
  }

  recordRateLimit(): void {
    this.rateLimitsTotal += 1
    this.errorsTotal += 1
  }

  recordCapability(
    capability: string,
    outcome: "success" | "error" | "timeout" | "cancelled",
    durationMs: number,
  ): void {
    this.toolCallsTotal += 1
    if (outcome === "timeout") this.timeoutsTotal += 1
    if (outcome === "cancelled") this.cancellationsTotal += 1
    if (outcome !== "success") this.errorsTotal += 1

    const entry = this.samples.get(capability) ?? {
      calls: 0,
      errors: 0,
      durations: [],
    }
    entry.calls += 1
    if (outcome !== "success") entry.errors += 1
    entry.durations.push(Math.max(0, Math.round(durationMs)))
    if (entry.durations.length > 200) entry.durations.shift()
    this.samples.set(capability, entry)
  }

  snapshot(): McpUsageMetrics {
    const byCapability: McpUsageMetrics["byCapability"] = {}
    for (const [key, entry] of this.samples.entries()) {
      const sorted = [...entry.durations].sort((a, b) => a - b)
      const p95Index = Math.max(
        0,
        Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95)),
      )
      byCapability[key] = {
        calls: entry.calls,
        errors: entry.errors,
        lastDurationMs: entry.durations[entry.durations.length - 1] ?? 0,
        p95DurationMs: sorted[p95Index] ?? 0,
      }
    }

    return {
      requestsTotal: this.requestsTotal,
      toolCallsTotal: this.toolCallsTotal,
      errorsTotal: this.errorsTotal,
      authFailuresTotal: this.authFailuresTotal,
      scopeDenialsTotal: this.scopeDenialsTotal,
      rateLimitsTotal: this.rateLimitsTotal,
      timeoutsTotal: this.timeoutsTotal,
      cancellationsTotal: this.cancellationsTotal,
      activeRequests: this.activeRequests,
      byCapability,
    }
  }
}
