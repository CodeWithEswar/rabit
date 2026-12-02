import { isMfaGateState } from "@rabit/auth"
import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { IdentityShell } from "@/features/identity/components/identity-shell"
import { SecuritySettingsPanel } from "@/features/identity/components/security-settings-panel"
import {
  getServerIdentityContext,
  listSecurityEvents,
} from "@/features/identity/identity.server"
import "@/features/identity/identity.css"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Security settings",
  description:
    "Manage Google sign-in, two-factor authentication, sessions, and security activity.",
}

export default async function SecuritySettingsPage() {
  const identity = await getServerIdentityContext()

  if (identity.state === "anonymous" || identity.state === "session_expired") {
    redirect(`/auth?next=${encodeURIComponent("/settings/security")}`)
  }

  if (isMfaGateState(identity.state)) {
    redirect(`/auth/verify?next=${encodeURIComponent("/settings/security")}`)
  }

  if (identity.state === "onboarding_required") {
    redirect(`/onboarding?next=${encodeURIComponent("/settings/security")}`)
  }

  const events = identity.user ? await listSecurityEvents(identity.user.id) : []

  return (
    <IdentityShell authenticated showSettingsNav>
      <SecuritySettingsPanel
        email={identity.user?.email ?? null}
        lastSignInAt={identity.user?.lastSignInAt ?? null}
        currentAssurance={identity.currentAssurance}
        sessionSummary={identity.sessionSummary}
        lastVerifiedAt={identity.lastVerifiedAt}
        factors={identity.factors}
        events={events}
      />
    </IdentityShell>
  )
}
