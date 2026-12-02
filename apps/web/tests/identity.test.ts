import {
  appearanceSyncSchema,
  authorizeIdentity,
  computeOperationDigest,
  deleteAccountSchema,
  deriveIdentityState,
  isMfaEnrollmentState,
  isMfaGateState,
  onboardingCompletionSchema,
  operationPolicies,
  parseUserAgentSummary,
  profileStepSchema,
  sanitizeInternalPath,
  securityPolicy,
  totpCodeSchema,
  usernameSchema,
  verificationPurposes,
  type IdentityActor,
} from "@rabit/auth"
import { describe, expect, it } from "vitest"
import { resolveSafeBackAction } from "@/components/mobile-navigation"

describe("Identity state derivation", () => {
  it("handles anonymous and expired sessions", () => {
    expect(
      deriveIdentityState({
        authenticated: false,
        currentAssurance: null,
        nextAssurance: null,
        onboardingCompleted: false,
      }),
    ).toBe("anonymous")

    expect(
      deriveIdentityState({
        authenticated: false,
        expired: true,
        currentAssurance: null,
        nextAssurance: null,
        onboardingCompleted: false,
      }),
    ).toBe("session_expired")
  })

  it("enforces mandatory MFA enrollment and AAL2 upgrade before onboarding and full access", () => {
    const newAccountNoFactor = deriveIdentityState({
      authenticated: true,
      currentAssurance: "aal1",
      nextAssurance: "aal1",
      hasVerifiedMfaFactor: false,
      onboardingCompleted: false,
    })
    expect(newAccountNoFactor).toBe("mfa_enrollment_required")
    expect(isMfaGateState(newAccountNoFactor)).toBe(true)
    expect(isMfaEnrollmentState(newAccountNoFactor)).toBe(true)

    const existingAccountNoFactor = deriveIdentityState({
      authenticated: true,
      currentAssurance: "aal1",
      nextAssurance: "aal1",
      hasVerifiedMfaFactor: false,
      onboardingCompleted: true,
    })
    expect(existingAccountNoFactor).toBe("mfa_enrollment_required")

    const returningChallenge = deriveIdentityState({
      authenticated: true,
      currentAssurance: "aal1",
      nextAssurance: "aal2",
      hasVerifiedMfaFactor: true,
      onboardingCompleted: true,
    })
    expect(returningChallenge).toBe("mfa_verification_required")
    expect(isMfaGateState(returningChallenge)).toBe(true)
    expect(isMfaEnrollmentState(returningChallenge)).toBe(false)

    expect(
      deriveIdentityState({
        authenticated: true,
        currentAssurance: "aal2",
        nextAssurance: "aal2",
        hasVerifiedMfaFactor: true,
        onboardingCompleted: false,
      }),
    ).toBe("onboarding_required")

    expect(
      deriveIdentityState({
        authenticated: true,
        currentAssurance: "aal2",
        nextAssurance: "aal2",
        hasVerifiedMfaFactor: true,
        onboardingCompleted: true,
      }),
    ).toBe("authenticated")
  })
})

describe("Redirect path sanitization", () => {
  it("preserves allowed internal destinations", () => {
    expect(sanitizeInternalPath("/docs/getting-started?tab=overview#top")).toBe(
      "/docs/getting-started?tab=overview#top",
    )
    expect(sanitizeInternalPath("/settings/security")).toBe(
      "/settings/security",
    )
    expect(sanitizeInternalPath("/onboarding?next=%2Fdocs")).toBe(
      "/onboarding?next=%2Fdocs",
    )
  })

  it("rejects open redirects, auth loops, and untrusted paths", () => {
    expect(sanitizeInternalPath("https://evil.example/steal")).toBe("/docs")
    expect(sanitizeInternalPath("//evil.example")).toBe("/docs")
    expect(sanitizeInternalPath("/\\evil")).toBe("/docs")
    expect(sanitizeInternalPath("/auth")).toBe("/docs")
    expect(sanitizeInternalPath("/auth/callback?code=123")).toBe("/docs")
    expect(sanitizeInternalPath("/unknown-external-route")).toBe("/docs")
  })
})

describe("Authorization policies", () => {
  const actor: IdentityActor = {
    id: "11111111-1111-4111-8111-111111111111",
    capabilities: ["profile:read", "profile:write", "mfa:manage"],
    assurance: "aal1",
    onboardingCompleted: true,
    recentAuthAt: 1_700_000_000_000,
    audience: "rabit-web",
  }

  it("enforces capability, AAL2, and recent authentication age", () => {
    expect(authorizeIdentity(null, "profile:read")).toEqual({
      allowed: false,
      reason: "unauthenticated",
    })
    expect(
      authorizeIdentity(actor, "mfa:manage", { requireAal2: true }),
    ).toEqual({
      allowed: false,
      reason: "forbidden",
    })
    expect(
      authorizeIdentity({ ...actor, assurance: "aal2" }, "mfa:manage", {
        requireAal2: true,
        maxAuthAgeSeconds: 900,
        nowMs: 1_700_001_000_000,
      }),
    ).toEqual({
      allowed: false,
      reason: "forbidden",
    })
    expect(
      authorizeIdentity({ ...actor, assurance: "aal2" }, "mfa:manage", {
        requireAal2: true,
        maxAuthAgeSeconds: 900,
        nowMs: 1_700_000_100_000,
      }),
    ).toEqual({ allowed: true })
  })
})

describe("Identity validation schemas", () => {
  it("validates usernames and rejects reserved handles", () => {
    expect(usernameSchema.parse("  Ada_Lovelace  ")).toBe("ada_lovelace")
    expect(usernameSchema.safeParse("ab").success).toBe(false)
    expect(usernameSchema.safeParse("1alice").success).toBe(false)
    expect(usernameSchema.safeParse("alice-bob").success).toBe(false)
    expect(usernameSchema.safeParse("admin").success).toBe(false)
    expect(usernameSchema.safeParse("rabit").success).toBe(false)
  })

  it("validates profile step, TOTP codes, deletion, and onboarding payloads", () => {
    expect(
      profileStepSchema.safeParse({
        displayName: "Ada Lovelace",
        username: "ada_lovelace",
        bio: "Analytical Engine researcher",
      }).success,
    ).toBe(true)

    expect(totpCodeSchema.safeParse("123456").success).toBe(true)
    expect(totpCodeSchema.safeParse("12ab56").success).toBe(false)
    expect(totpCodeSchema.safeParse("12345").success).toBe(false)

    expect(
      deleteAccountSchema.safeParse({ confirmation: "DELETE" }).success,
    ).toBe(true)
    expect(
      deleteAccountSchema.safeParse({ confirmation: "delete" }).success,
    ).toBe(false)

    expect(
      onboardingCompletionSchema.safeParse({
        displayName: "Ada Lovelace",
        username: "ada_lovelace",
        bio: "",
        experience: "intermediate",
        interests: ["algorithms", "getting-started"],
        goals: ["cs-fundamentals"],
        dailyStudyMinutes: 30,
        completedSteps: [
          "profile",
          "experience",
          "interests",
          "goals",
          "appearance",
        ],
        skippedSteps: [],
      }).success,
    ).toBe(true)

    expect(
      appearanceSyncSchema.safeParse({
        appearanceMode: "dark",
        activeCustomThemeId: null,
        builtinThemeKey: "rabit-obsidian",
        systemLightThemeKey: "rabit-white",
        systemDarkThemeKey: "rabit-black",
        interfaceFontKey: null,
        readingFontKey: null,
        codeFontKey: null,
        density: "comfortable",
        expectedRevision: 1,
      }).success,
    ).toBe(true)
  })
})

describe("Central security policy and operation registry", () => {
  it("disables email/SMS OTP fallbacks, enforces mandatory 2FA, and requires TOTP across sensitive/critical actions", () => {
    expect(securityPolicy.requireMandatoryMfa).toBe(true)
    expect(securityPolicy.allowDisableMfa).toBe(false)
    expect(securityPolicy.allowEmailOtpVerification).toBe(false)
    expect(securityPolicy.allowSmsOtpVerification).toBe(false)
    expect(securityPolicy.requireMfaOnNewSession).toBe(true)
    expect(securityPolicy.freshVerificationForCriticalActions).toBe(true)
    expect(securityPolicy.recentVerificationMinutes).toBe(15)
    expect(securityPolicy.sensitiveOperationIdleMinutes).toBe(30)
    expect(securityPolicy.maximumSessionDays).toBe(7)

    for (const purpose of verificationPurposes) {
      expect(operationPolicies[purpose]).toBeDefined()
      expect(operationPolicies[purpose].requireEnrolledMfa).toBe(true)
    }
    expect(operationPolicies.delete_account.freshness).toBe("fresh")
    expect(operationPolicies.delete_account.singleUse).toBe(true)
    expect(operationPolicies.disable_mfa.singleUse).toBe(true)
    expect(operationPolicies.authorize_mcp.singleUse).toBe(true)
    expect(operationPolicies.security_update.freshness).toBe("recent")
    expect(operationPolicies.security_update.singleUse).toBe(false)
  })

  it("computes deterministic operation digests and parses descriptive user agents", async () => {
    const d1 = await computeOperationDigest("remove_factor", "factor-1")
    const d2 = await computeOperationDigest("remove_factor", "factor-2")
    const d3 = await computeOperationDigest("disable_mfa", "factor-1")
    expect(d1).toMatch(/^[a-f0-9]{64}$/)
    expect(d1).not.toBe(d2)
    expect(d1).not.toBe(d3)

    expect(
      parseUserAgentSummary(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/134.0.0.0 Safari/537.36",
      ),
    ).toEqual({ browser: "Chrome", os: "Windows", deviceCategory: "Desktop" })

    expect(
      parseUserAgentSummary(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1",
      ),
    ).toEqual({ browser: "Safari", os: "iOS", deviceCategory: "Mobile" })
  })

  it("resolves safe back targets across explicit hrefs, same-origin history, and cross-origin referrals", () => {
    expect(
      resolveSafeBackAction({
        explicitHref: "/settings/account",
        referrer: "",
        origin: "https://rabit.dev",
        historyLength: 1,
        fallbackHref: "/docs",
        currentPathname: "/settings/security",
      }),
    ).toEqual({ type: "href", href: "/settings/account" })

    expect(
      resolveSafeBackAction({
        referrer: "https://rabit.dev/docs/getting-started",
        origin: "https://rabit.dev",
        historyLength: 2,
        fallbackHref: "/docs",
        currentPathname: "/auth",
      }),
    ).toEqual({ type: "history" })

    expect(
      resolveSafeBackAction({
        referrer: "https://rabit.dev/auth/callback?code=abc",
        origin: "https://rabit.dev",
        historyLength: 3,
        fallbackHref: "/docs",
        currentPathname: "/onboarding",
      }),
    ).toEqual({ type: "href", href: "/docs" })

    expect(
      resolveSafeBackAction({
        referrer: "https://external.example/search",
        origin: "https://rabit.dev",
        historyLength: 4,
        fallbackHref: "/docs",
        currentPathname: "/auth",
      }),
    ).toEqual({ type: "href", href: "/docs" })
  })
})
