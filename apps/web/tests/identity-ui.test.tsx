// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react"
import { afterEach, beforeEach, expect, it, vi } from "vitest"
import { AccountSettingsPanel } from "@/features/identity/components/account-settings-panel"
import {
  AccountNavAction,
  resetAccountNavCache,
} from "@/features/identity/components/account-nav-action"
import { GoogleAuthPanel } from "@/features/identity/components/google-auth-panel"
import {
  IdentityVerification,
  MfaEnrollmentFlow,
} from "@/features/identity/components/identity-verification"
import { OnboardingWorkflow } from "@/features/identity/components/onboarding-workflow"
import { SecurityActivityTimeline } from "@/features/identity/components/security-activity-timeline"
import { SecuritySettingsPanel } from "@/features/identity/components/security-settings-panel"
import type { SecurityEventRecord } from "@/features/identity/types"

const { getSessionMock, onAuthStateChangeMock } = vi.hoisted(() => ({
  getSessionMock: vi.fn(),
  onAuthStateChangeMock: vi.fn(),
}))

vi.mock("@/config/env-schema", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/config/env-schema")>()
  return {
    ...actual,
    getSupabaseConfig: () => ({
      url: "https://example.supabase.co",
      anonKey: "anon-key",
    }),
  }
})

vi.mock("@/lib/supabase/client", () => ({
  createSupabaseBrowserClient: () => ({
    auth: {
      getSession: getSessionMock,
      onAuthStateChange: onAuthStateChangeMock,
      signOut: vi.fn(),
    },
  }),
}))

const replaceMock = vi.fn()
const refreshMock = vi.fn()

vi.mock("@tanstack/react-query", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@tanstack/react-query")>()
  return {
    ...actual,
    useQueryClient: () => ({ clear: vi.fn() }),
  }
})

vi.mock("@/lib/theme/store", () => ({
  useThemeStudio: (
    selector: (s: {
      library: { themes: unknown[]; favorites: string[]; active: null }
    }) => unknown,
  ) => selector({ library: { themes: [], favorites: [], active: null } }),
}))

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    replace: replaceMock,
    refresh: refreshMock,
    push: vi.fn(),
    back: vi.fn(),
  }),
  usePathname: () => "/onboarding",
}))

vi.mock("@/hooks/use-appearance", () => ({
  useAppearance: () => ({
    preference: "dark",
    resolved: "dark",
    setPreference: vi.fn(),
  }),
}))

const sampleFactors = [
  {
    id: "11111111-1111-4111-8111-111111111111",
    friendlyName: "1Password",
    factorType: "totp" as const,
    status: "verified" as const,
    createdAt: "2026-11-29T00:00:00Z",
    updatedAt: "2026-11-29T00:00:00Z",
  },
]

it("paginates recent activity and keeps outcome labels and dates with each event", () => {
  const recent: SecurityEventRecord[] = Array.from(
    { length: 7 },
    (_, index) => ({
      id: `event-${index}`,
      eventType: index < 5 ? "auth.signin" : "mfa.challenge_failed",
      outcome: index < 5 ? "success" : "failure",
      requestId: null,
      metadata: null,
      occurredAt: index < 5 ? "2026-11-30T12:00:00Z" : "2026-11-27T12:00:00Z",
    }),
  )
  const { rerender } = render(
    <SecurityActivityTimeline events={recent} timeZone="UTC" />,
  )

  expect(screen.getAllByRole("listitem")).toHaveLength(5)
  expect(screen.getByRole("status")).toHaveTextContent("1–5 of 7")
  expect(screen.getByRole("button", { name: "Previous page" })).toBeDisabled()
  fireEvent.click(screen.getByRole("button", { name: "Next page" }))

  expect(screen.getByRole("status")).toHaveTextContent("6–7 of 7")
  expect(screen.getAllByText("Failed")).toHaveLength(2)
  expect(
    screen.getAllByRole("listitem")[0]?.querySelector("time"),
  ).toHaveAttribute("datetime", recent[5]!.occurredAt)
  expect(screen.getByRole("button", { name: /^Page 2$/ })).toHaveAttribute(
    "aria-current",
    "page",
  )
  expect(screen.getByRole("button", { name: "Next page" })).toBeDisabled()
  fireEvent.click(screen.getByRole("button", { name: "Previous page" }))
  expect(screen.getAllByText("Signed in with Google")).toHaveLength(5)

  rerender(<SecurityActivityTimeline events={[]} timeZone="UTC" />)
  expect(screen.getByText("No security events yet.")).toBeVisible()
  expect(
    screen.queryByRole("navigation", { name: "Security activity pages" }),
  ).toBeNull()
})

beforeEach(() => {
  resetAccountNavCache()
  getSessionMock.mockReset()
  onAuthStateChangeMock.mockReset()
  getSessionMock.mockResolvedValue({ data: { session: null } })
  onAuthStateChangeMock.mockReturnValue({
    data: { subscription: { unsubscribe: vi.fn() } },
  })
  if (typeof globalThis.ResizeObserver === "undefined") {
    globalThis.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  }
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

it("renders unified Google-only auth panel without extra providers or password inputs", () => {
  render(<GoogleAuthPanel nextPath="/docs" configured />)

  expect(
    screen.getByRole("heading", { name: "Welcome to Rabit" }),
  ).toBeVisible()
  expect(
    screen.getByRole("button", { name: "Continue with Google" }),
  ).toBeEnabled()
  expect(screen.queryByLabelText(/password/i)).not.toBeInTheDocument()
  expect(
    screen.queryByRole("button", { name: /github/i }),
  ).not.toBeInTheDocument()
  expect(
    screen.getByRole("link", { name: "Continue browsing documentation" }),
  ).toHaveAttribute("href", "/docs")
})

it("shows error alerts for cancelled or misconfigured sign-in attempts", () => {
  render(
    <GoogleAuthPanel
      nextPath="/docs"
      initialError="cancelled"
      configured={false}
    />,
  )

  expect(screen.getByRole("alert")).toHaveTextContent(
    "Google sign-in was cancelled.",
  )
  expect(
    screen.getByRole("button", { name: "Continue with Google" }),
  ).toBeDisabled()
})

it("submits server TOTP verification through IdentityVerification and surfaces rejections", async () => {
  const fetchMock = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(
      Response.json(
        { error: { code: "VALIDATION_ERROR", message: "Code rejected." } },
        { status: 400 },
      ),
    )
    .mockResolvedValueOnce(
      Response.json({
        verified: true,
        grantId: "grant-1",
        verifiedAt: "2026-11-29T12:00:00Z",
      }),
    )
  vi.stubGlobal("fetch", fetchMock)

  const onVerified = vi.fn()
  const { container } = render(
    <IdentityVerification
      mode="page"
      purpose="new_session"
      factors={sampleFactors}
      onVerified={onVerified}
    />,
  )

  const otpInput = container.querySelector("input")
  expect(otpInput).not.toBeNull()
  fireEvent.change(otpInput!, { target: { value: "654321" } })

  const submitBtn = screen.getByRole("button", { name: "Verify and continue" })
  fireEvent.click(submitBtn)

  expect(await screen.findByRole("alert")).toHaveTextContent("Code rejected.")
  expect(onVerified).not.toHaveBeenCalled()

  fireEvent.click(submitBtn)
  await waitFor(() =>
    expect(onVerified).toHaveBeenCalledWith({
      verified: true,
      grantId: "grant-1",
      verifiedAt: "2026-11-29T12:00:00Z",
    }),
  )
  expect(fetchMock).toHaveBeenCalledWith(
    "/api/identity/verify",
    expect.objectContaining({ method: "POST" }),
  )
})

it("never triggers onVerified when IdentityVerification dialog is cancelled", () => {
  const onVerified = vi.fn()
  const onCancel = vi.fn()

  render(
    <IdentityVerification
      mode="dialog"
      open
      purpose="delete_account"
      factors={sampleFactors}
      onCancel={onCancel}
      onVerified={onVerified}
    />,
  )

  expect(
    screen.getByRole("heading", { name: "Verify your identity" }),
  ).toBeVisible()
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }))

  expect(onCancel).toHaveBeenCalledOnce()
  expect(onVerified).not.toHaveBeenCalled()
})

it("advances through onboarding profile validation and optional skip flow", async () => {
  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input)
    if (url.includes("/api/identity/username")) {
      return Response.json({ valid: true, available: true })
    }
    return Response.json({ ok: true })
  })
  vi.stubGlobal("fetch", fetchMock)

  render(
    <OnboardingWorkflow
      nextPath="/docs"
      initialDensity="comfortable"
      initialDraft={{
        currentStep: "profile",
        completedSteps: [],
        skippedSteps: [],
        displayName: "Ada Lovelace",
        username: "ada_lovelace",
        bio: "",
        experience: null,
        interests: [],
        goals: [],
        dailyStudyMinutes: null,
      }}
    />,
  )

  expect(
    screen.getByRole("heading", { name: "Set up your profile" }),
  ).toBeVisible()
  expect(
    screen.getByRole("progressbar", { name: "Onboarding progress" }),
  ).toHaveAttribute("aria-valuenow", "1")

  fireEvent.click(screen.getByRole("button", { name: "Continue" }))

  await waitFor(() =>
    expect(
      screen.getByRole("heading", { name: "Experience level" }),
    ).toBeVisible(),
  )

  expect(fetchMock).toHaveBeenCalledWith(
    expect.stringContaining("/api/identity/username?candidate=ada_lovelace"),
    expect.anything(),
  )
  expect(fetchMock).toHaveBeenCalledWith(
    "/api/identity/onboarding",
    expect.objectContaining({ method: "PATCH" }),
  )

  fireEvent.click(screen.getByRole("button", { name: "Skip for now" }))

  await waitFor(() =>
    expect(
      screen.getByRole("heading", { name: "Topics of interest" }),
    ).toBeVisible(),
  )
})

it("renders fetched geometric avatar in AccountNavAction without nested label wrapper hiding mobile avatar", async () => {
  const session = {
    user: {
      id: "user-123",
      email: "ada@rabit.dev",
      user_metadata: { full_name: "Ada Lovelace" },
    },
  }
  getSessionMock.mockResolvedValue({ data: { session } })
  onAuthStateChangeMock.mockImplementation(
    (cb: (event: string, s: typeof session | null) => void) => {
      cb("INITIAL_SESSION", session)
      return { data: { subscription: { unsubscribe: vi.fn() } } }
    },
  )

  const fetchMock = vi.fn<typeof fetch>().mockResolvedValue({
    ok: true,
    status: 200,
    json: async () => ({
      authenticated: true,
      profile: {
        displayName: "Ada Lovelace",
        username: "ada_lovelace",
        avatarSeed: "a".repeat(64),
        avatarVersion: 1,
      },
    }),
  } as Response)
  vi.stubGlobal("fetch", fetchMock)

  render(<AccountNavAction className="docs-account-action" />)

  const trigger = await screen.findByRole("button", { name: "Ada Lovelace" })
  await waitFor(() => {
    expect(
      trigger.querySelector(".ui-avatar svg[data-avatar-family]"),
    ).not.toBeNull()
  })

  expect(trigger.querySelectorAll(".ui-button-label")).toHaveLength(1)
  expect(
    trigger.querySelector(".rabit-account-trigger-label"),
  ).toHaveTextContent("@ada_lovelace")
  expect(trigger.querySelector(".rabit-account-trigger-chevron")).not.toBeNull()
  expect(fetchMock).toHaveBeenCalledTimes(1)
  expect(fetchMock).toHaveBeenCalledWith(
    "/api/identity/account",
    expect.objectContaining({ cache: "no-store" }),
  )
})

it("renders AccountSettingsPanel cards, tracks dirty profile edits, cancels cleanly, and saves valid updates", async () => {
  const fetchMock = vi.fn<typeof fetch>().mockResolvedValue({
    ok: true,
    status: 200,
    json: async () => ({ ok: true }),
  } as Response)
  vi.stubGlobal("fetch", fetchMock)

  render(
    <AccountSettingsPanel
      email="ada@rabit.dev"
      factors={[
        {
          id: "f-1",
          friendlyName: "Authenticator",
          factorType: "totp",
          status: "verified",
          createdAt: "2026-11-29T00:00:00Z",
          updatedAt: "2026-11-29T00:00:00Z",
        },
      ]}
      profile={{
        id: "user-123",
        display_name: "Ada Lovelace",
        username: "ada_lovelace",
        bio: "Analytical engines.",
        experience: "advanced",
        avatar_seed: "b".repeat(64),
        avatar_version: 1,
        avatar_created_at: "2026-11-29T00:00:00Z",
        avatar_public_id: "pub-1",
        created_at: "2026-11-29T00:00:00Z",
        updated_at: "2026-11-29T00:00:00Z",
      }}
      initialInterests={["algorithms"]}
      initialGoals={["problem_solving"]}
      initialDailyStudyMinutes={30}
      cloudAppearance={null}
      cloudThemes={[]}
      favoriteBuiltinThemes={[]}
    />,
  )

  expect(
    screen.getByRole("heading", { name: "Account settings" }),
  ).toBeVisible()
  expect(screen.getByText("Google account")).toBeVisible()
  expect(screen.getByText("1 verified")).toBeVisible()

  const saveBtn = screen.getByRole("button", { name: "Save changes" })
  const cancelButtons = screen.getAllByRole("button", { name: "Cancel" })
  const cancelProfileBtn = cancelButtons[0]!
  expect(saveBtn).toBeDisabled()
  expect(cancelProfileBtn).toBeDisabled()

  const displayNameInput = screen.getByRole("textbox", {
    name: /Display name/i,
  })
  fireEvent.change(displayNameInput, { target: { value: "Ada King" } })
  expect(saveBtn).toBeEnabled()
  expect(cancelProfileBtn).toBeEnabled()

  fireEvent.click(cancelProfileBtn)
  expect(displayNameInput).toHaveValue("Ada Lovelace")
  expect(saveBtn).toBeDisabled()

  fireEvent.change(displayNameInput, { target: { value: "Ada Byron" } })
  fireEvent.click(saveBtn)

  await waitFor(() =>
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/identity/account",
      expect.objectContaining({ method: "PATCH" }),
    ),
  )
})

const fixtureEnrollment = {
  factorId: "11111111-1111-4111-8111-111111111111",
  friendlyName: "Authenticator app",
  qrCode:
    "data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 10'%3E%3Crect width='10' height='10' fill='%23000'/%3E%3C/svg%3E",
  secret: "JBSWY3DPEHPK3PXP",
}

it("walks through mandatory multi-step MFA enrollment with masked setup key and cannot be dismissed", () => {
  const onCompleted = vi.fn()
  const onSignOut = vi.fn()

  render(
    <MfaEnrollmentFlow
      mode="dialog"
      open
      mandatory
      variant="mandatory"
      fixtureEnrollment={fixtureEnrollment}
      userContext={{
        displayName: "Ada Lovelace",
        email: "ada@example.com",
      }}
      onSignOut={onSignOut}
      onCompleted={onCompleted}
    />,
  )

  expect(screen.getByText("Required verification")).toBeVisible()
  expect(
    screen.getByRole("heading", { name: "Secure your account" }),
  ).toBeVisible()
  expect(screen.queryByRole("button", { name: "Close dialog" })).toBeNull()

  fireEvent.click(screen.getByRole("button", { name: "Set up authenticator" }))
  expect(
    screen.getByRole("heading", { name: "Scan authenticator code" }),
  ).toBeVisible()

  fireEvent.click(
    screen.getByRole("button", { name: /Can't scan the QR code/i }),
  )
  expect(screen.getByText(/JBSW •••• •••• 3PXP/)).toBeVisible()
  fireEvent.click(screen.getByRole("button", { name: "Reveal setup key" }))
  expect(screen.getByText("JBSW Y3DP EHPK 3PXP")).toBeVisible()

  fireEvent.click(screen.getByRole("button", { name: "Continue" }))
  expect(
    screen.getByRole("heading", { name: "Verify authenticator" }),
  ).toBeVisible()

  fireEvent.click(screen.getByRole("button", { name: "Verify code" }))
  expect(
    screen.getByRole("heading", { name: "Recovery options" }),
  ).toBeVisible()

  fireEvent.click(screen.getByRole("button", { name: "Complete setup" }))
  expect(
    screen.getByRole("heading", {
      name: "Two-factor authentication enabled",
    }),
  ).toBeVisible()

  fireEvent.click(screen.getByRole("button", { name: "Continue to Rabit" }))
  expect(onCompleted).toHaveBeenCalledWith({
    factorId: fixtureEnrollment.factorId,
    friendlyName: fixtureEnrollment.friendlyName,
  })
})

it("displays mandatory 2FA status, hides single-factor removal, and offers replacement in SecuritySettingsPanel", () => {
  const queryClient = new QueryClient()
  const { rerender } = render(
    <QueryClientProvider client={queryClient}>
      <SecuritySettingsPanel
        email="ada@example.com"
        lastSignInAt="2026-11-30T10:00:00Z"
        currentAssurance="aal2"
        sessionSummary={{
          sessionId: "11111111-1111-4111-8111-111111111111",
          browser: "Chrome",
          os: "Windows",
          deviceCategory: "Desktop",
          createdAt: "2026-11-30T09:00:00Z",
          lastRefreshedAt: "2026-11-30T10:00:00Z",
          assuranceLevel: "aal2",
          withinMaxLifetime: true,
          withinSensitiveIdle: true,
        }}
        lastVerifiedAt="2026-11-30T10:00:00Z"
        factors={sampleFactors}
        events={[]}
      />
    </QueryClientProvider>,
  )

  expect(screen.getByText("Enabled — Required")).toBeVisible()
  expect(
    screen.getByRole("button", { name: "Replace authenticator" }),
  ).toBeVisible()
  expect(screen.queryByRole("button", { name: "Remove" })).toBeNull()
  expect(screen.queryByRole("button", { name: /disable 2fa/i })).toBeNull()

  rerender(
    <QueryClientProvider client={queryClient}>
      <SecuritySettingsPanel
        email="ada@example.com"
        lastSignInAt="2026-11-30T10:00:00Z"
        currentAssurance="aal2"
        sessionSummary={{
          sessionId: "11111111-1111-4111-8111-111111111111",
          browser: "Chrome",
          os: "Windows",
          deviceCategory: "Desktop",
          createdAt: "2026-11-30T09:00:00Z",
          lastRefreshedAt: "2026-11-30T10:00:00Z",
          assuranceLevel: "aal2",
          withinMaxLifetime: true,
          withinSensitiveIdle: true,
        }}
        lastVerifiedAt="2026-11-30T10:00:00Z"
        factors={[
          ...sampleFactors,
          {
            id: "22222222-2222-4222-8222-222222222222",
            friendlyName: "Backup phone",
            factorType: "totp",
            status: "verified",
            createdAt: "2026-11-30T00:00:00Z",
            updatedAt: "2026-11-30T00:00:00Z",
          },
        ]}
        events={[]}
      />
    </QueryClientProvider>,
  )

  expect(screen.getAllByRole("button", { name: "Remove" })).toHaveLength(2)
})
