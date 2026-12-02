"use client"

import { useQueryClient } from "@tanstack/react-query"
import { useRouter } from "next/navigation"
import { useState, type ComponentProps } from "react"
import { signOutIdentity } from "@/features/identity/auth.service"
import {
  IdentityVerification,
  MfaEnrollmentFlow,
  type SecurityUserContext,
} from "@/features/identity/components/identity-verification"
import type { MfaFactorSummary } from "@/features/identity/types"
import { QueryProvider } from "@/providers/query-provider"

function MfaVerifyPanelInner({
  mode,
  factors,
  nextPath,
  userContext,
}: {
  mode: "enrollment" | "login-challenge"
  factors: MfaFactorSummary[]
  nextPath: string
  userContext: SecurityUserContext
}) {
  const router = useRouter()
  const queryClient = useQueryClient()
  const [signingOut, setSigningOut] = useState(false)

  async function handleSignOut() {
    if (signingOut) return
    setSigningOut(true)
    await signOutIdentity(queryClient, "local")
    router.replace("/auth")
    router.refresh()
  }

  function handleVerifiedNavigation() {
    router.replace(nextPath)
    router.refresh()
  }

  if (mode === "enrollment") {
    return (
      <MfaEnrollmentFlow
        mode="dialog"
        open
        mandatory
        variant="mandatory"
        userContext={userContext}
        nextLabel="Continue to Rabit"
        signOutPending={signingOut}
        onSignOut={handleSignOut}
        onCompleted={handleVerifiedNavigation}
      />
    )
  }

  return (
    <IdentityVerification
      mode="dialog"
      open
      dismissible={false}
      purpose="new_session"
      factors={factors}
      title="Verify your identity"
      description="Enter the 6-digit code from your authenticator app to unlock your Rabit session."
      submitLabel="Verify and continue"
      pendingLabel="Checking code…"
      recoverySupported
      userContext={userContext}
      signOutPending={signingOut}
      onSignOut={handleSignOut}
      onVerified={handleVerifiedNavigation}
    />
  )
}

export function MfaVerifyPanel(
  props: ComponentProps<typeof MfaVerifyPanelInner>,
) {
  return (
    <QueryProvider>
      <MfaVerifyPanelInner {...props} />
    </QueryProvider>
  )
}
