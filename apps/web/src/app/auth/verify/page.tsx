import { isMfaEnrollmentState, sanitizeInternalPath } from "@rabit/auth"
import { Badge } from "@rabit/ui"
import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { AppearanceSwitch } from "@/components/appearance-switch"
import { RabitBrand } from "@/components/brand"
import { DotMatrixBackground } from "@/components/dot-matrix-background"
import { MfaVerifyPanel } from "@/features/identity/components/mfa-verify-panel"
import { getServerIdentityContext } from "@/features/identity/identity.server"
import "@/features/identity/identity.css"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Required security verification",
  description:
    "Set up or verify your authenticator application to access your Rabit account.",
  robots: { index: false, follow: false },
}

export default async function MfaVerifyPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>
}) {
  const { next } = await searchParams
  const safeNext = sanitizeInternalPath(next, "/docs")
  const identity = await getServerIdentityContext()

  if (identity.state === "anonymous" || identity.state === "session_expired") {
    redirect(`/auth?next=${encodeURIComponent(safeNext)}`)
  }
  if (identity.state === "onboarding_required") {
    redirect(`/onboarding?next=${encodeURIComponent(safeNext)}`)
  }
  if (identity.state === "authenticated") {
    redirect(safeNext)
  }

  const verifiedTotp = identity.factors.filter(
    (factor) => factor.factorType === "totp" && factor.status === "verified",
  )

  const requiresEnrollment =
    isMfaEnrollmentState(identity.state) || verifiedTotp.length === 0

  return (
    <main className="identity-security-host">
      <DotMatrixBackground opacity={0.28} spacing={20} interactive={false} />
      <header className="identity-security-host-bar">
        <div className="identity-security-host-brand">
          <RabitBrand size="sm" />
          <Badge tone="note">Required verification</Badge>
        </div>
        <AppearanceSwitch />
      </header>
      <MfaVerifyPanel
        mode={requiresEnrollment ? "enrollment" : "login-challenge"}
        factors={verifiedTotp}
        nextPath={safeNext}
        userContext={{
          displayName: identity.user?.suggestedDisplayName ?? "Rabit Learner",
          email: identity.user?.email ?? null,
          providerLabel: "Google",
        }}
      />
    </main>
  )
}
