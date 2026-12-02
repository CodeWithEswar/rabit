import "server-only"

import { isMfaGateState } from "@rabit/auth"
import { redirect } from "next/navigation"
import { getServerIdentityContext } from "@/features/identity/identity.server"

export async function requireWorkspacePageAccess(currentPath: string) {
  const identity = await getServerIdentityContext()

  if (
    identity.state === "anonymous" ||
    identity.state === "session_expired" ||
    !identity.user
  ) {
    redirect(`/auth?next=${encodeURIComponent(currentPath)}`)
  }

  if (
    isMfaGateState(identity.state) ||
    identity.currentAssurance !== "aal2"
  ) {
    redirect(`/auth/verify?next=${encodeURIComponent(currentPath)}`)
  }

  if (identity.state === "onboarding_required") {
    redirect(`/onboarding?next=${encodeURIComponent(currentPath)}`)
  }

  return {
    userId: identity.user.id,
    displayName:
      identity.profile?.display_name ??
      identity.profile?.username ??
      identity.user.email ??
      "Learner",
    identity,
  }
}
