import type { JumpStrategy } from "../../../structures/search/jump-search-state"

export interface JumpSizeValidationResult {
  ok: boolean
  jumpSize: number | null
  error?: string
}

export function normalizeJumpStrategy(value?: string): JumpStrategy {
  return value === "custom" ? "custom" : "automatic"
}

export function computeAutomaticJumpSize(length: number): number | null {
  if (length <= 0) return null
  return Math.max(1, Math.floor(Math.sqrt(length)))
}

export function resolveJumpSize(
  length: number,
  strategy: JumpStrategy,
  customJumpSize?: number,
): JumpSizeValidationResult {
  if (length === 0) {
    if (
      strategy === "custom" &&
      customJumpSize !== undefined &&
      (!Number.isInteger(customJumpSize) || customJumpSize < 1)
    ) {
      return {
        ok: false,
        jumpSize: null,
        error: "Custom jump size must be a positive integer >= 1.",
      }
    }
    return { ok: true, jumpSize: null }
  }

  if (strategy === "automatic") {
    return {
      ok: true,
      jumpSize: Math.max(1, Math.floor(Math.sqrt(length))),
    }
  }

  if (
    customJumpSize === undefined ||
    !Number.isFinite(customJumpSize) ||
    !Number.isInteger(customJumpSize)
  ) {
    return {
      ok: false,
      jumpSize: null,
      error: "Custom jump size must be a whole integer >= 1.",
    }
  }

  if (customJumpSize < 1 || customJumpSize > length) {
    return {
      ok: false,
      jumpSize: null,
      error: `Custom jump size must be between 1 and array length (${length}).`,
    }
  }

  return { ok: true, jumpSize: customJumpSize }
}
