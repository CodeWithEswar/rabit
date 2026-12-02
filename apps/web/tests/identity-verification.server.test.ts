import { beforeEach, describe, expect, it, vi } from "vitest"
import type { ServerIdentityContext } from "@/features/identity/types"

const rpcMock = vi.fn()

vi.mock("server-only", () => ({}))
vi.mock("@/lib/supabase/admin", () => ({
  hasSupabaseAdminConfig: () => true,
  createSupabaseAdminClient: () => ({ rpc: rpcMock }),
}))

const { verifyAndAuthorizeOperation } =
  await import("@/features/identity/verification.server")

function makeIdentity(
  overrides: Partial<ServerIdentityContext> = {},
): ServerIdentityContext {
  return {
    configured: true,
    state: "authenticated",
    user: {
      id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1",
      email: "ada@example.com",
      googleConnected: true,
      suggestedDisplayName: "Ada",
      createdAt: "2026-11-01T00:00:00Z",
      lastSignInAt: "2026-11-29T12:00:00Z",
    },
    currentAssurance: "aal2",
    nextAssurance: "aal2",
    recentAuthAt: Date.now() - 60_000,
    recentlyAuthenticated: true,
    sessionId: "11111111-1111-4111-8111-111111111111",
    sessionSummary: {
      sessionId: "11111111-1111-4111-8111-111111111111",
      browser: "Chrome",
      os: "Windows",
      deviceCategory: "Desktop",
      createdAt: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
      lastRefreshedAt: new Date().toISOString(),
      assuranceLevel: "aal2",
      withinMaxLifetime: true,
      withinSensitiveIdle: true,
    },
    lastVerifiedAt: new Date(Date.now() - 120_000).toISOString(),
    factors: [
      {
        id: "ffffffff-ffff-4fff-8fff-ffffffffffff",
        friendlyName: "1Password",
        factorType: "totp",
        status: "verified",
        createdAt: "2026-11-01T00:00:00Z",
        updatedAt: "2026-11-01T00:00:00Z",
      },
    ],
    profile: null,
    onboarding: null,
    preferences: null,
    interests: [],
    goals: [],
    appearance: null,
    customThemes: [],
    favoriteThemes: { builtin: [], custom: [] },
    ...overrides,
  }
}

beforeEach(() => {
  rpcMock.mockReset()
})

describe("Centralized server verification guard", () => {
  it("rejects sessions exceeding maximum lifetime", async () => {
    const result = await verifyAndAuthorizeOperation({
      identity: makeIdentity({
        sessionSummary: {
          ...makeIdentity().sessionSummary!,
          withinMaxLifetime: false,
        },
      }),
      purpose: "security_update",
    })
    expect(result).toMatchObject({
      ok: false,
      status: 401,
      reason: "session_expired",
    })
    expect(rpcMock).not.toHaveBeenCalled()
  })

  it("requires fresh TOTP when grant expires or idle threshold is exceeded", async () => {
    rpcMock.mockResolvedValueOnce({
      data: [
        {
          grant_id: "g-1",
          verified_at: new Date(Date.now() - 2 * 60 * 1000).toISOString(),
          expires_at: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
          consumed_at: null,
          assurance_level: "aal2",
        },
      ],
      error: null,
    })

    const idleCheck = await verifyAndAuthorizeOperation({
      identity: makeIdentity({
        sessionSummary: {
          ...makeIdentity().sessionSummary!,
          withinSensitiveIdle: false,
        },
      }),
      purpose: "revoke_sessions",
    })
    expect(idleCheck).toMatchObject({
      ok: false,
      status: 428,
      reason: "verification_required",
      challenge: { method: "totp", purpose: "revoke_sessions" },
    })
  })

  it("consumes single-use grant atomically for critical operations", async () => {
    rpcMock.mockResolvedValueOnce({
      data: [
        {
          grant_id: "g-critical",
          verified_at: new Date().toISOString(),
          expires_at: new Date(Date.now() + 60_000).toISOString(),
          consumed_at: new Date().toISOString(),
          assurance_level: "aal2",
        },
      ],
      error: null,
    })

    const res = await verifyAndAuthorizeOperation({
      identity: makeIdentity(),
      purpose: "delete_account",
      resourceKey: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1",
    })
    expect(res).toMatchObject({
      ok: true,
      grantId: "g-critical",
      consumed: true,
      assuranceLevel: "aal2",
    })
    expect(rpcMock).toHaveBeenCalledWith(
      "service_check_or_consume_verification_grant",
      expect.objectContaining({
        p_purpose: "delete_account",
        p_require_aal2: true,
        p_single_use: true,
      }),
    )
  })

  it("requires mandatory MFA enrollment for authorize_mcp, delete_account, and sensitive actions without MFA", async () => {
    const noMfaIdentity = makeIdentity({
      currentAssurance: "aal1",
      nextAssurance: "aal1",
      factors: [],
      recentAuthAt: Date.now() - 20 * 60 * 1000,
    })

    const mcpCheck = await verifyAndAuthorizeOperation({
      identity: noMfaIdentity,
      purpose: "authorize_mcp",
    })
    expect(mcpCheck).toMatchObject({
      ok: false,
      status: 428,
      challenge: { method: "mfa_enrollment_required" },
    })

    const deleteCheck = await verifyAndAuthorizeOperation({
      identity: noMfaIdentity,
      purpose: "delete_account",
      resourceKey: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1",
    })
    expect(deleteCheck).toMatchObject({
      ok: false,
      status: 428,
      challenge: { method: "mfa_enrollment_required" },
    })

    const securityUpdateCheck = await verifyAndAuthorizeOperation({
      identity: noMfaIdentity,
      purpose: "security_update",
    })
    expect(securityUpdateCheck).toMatchObject({
      ok: false,
      status: 428,
      challenge: { method: "mfa_enrollment_required" },
    })
  })
})
