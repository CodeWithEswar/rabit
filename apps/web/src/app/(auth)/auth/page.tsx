import { isMfaGateState, sanitizeInternalPath } from "@rabit/auth"
import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { GoogleAuthPanel } from "@/features/identity/components/google-auth-panel"
import { IdentityLayout } from "@/features/identity/components/identity-layout"
import { getServerIdentityContext } from "@/features/identity/identity.server"
import "@/features/identity/identity.css"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Sign in",
  description:
    "Sign in or create a Rabit account with Google to personalize your learning experience.",
}

export default async function AuthPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>
}) {
  const { next, error } = await searchParams
  const safeNext = sanitizeInternalPath(next, "/docs")
  const identity = await getServerIdentityContext()

  if (isMfaGateState(identity.state)) {
    redirect(`/auth/verify?next=${encodeURIComponent(safeNext)}`)
  }
  if (identity.state === "onboarding_required") {
    redirect(`/onboarding?next=${encodeURIComponent(safeNext)}`)
  }
  if (identity.state === "authenticated") {
    redirect(safeNext)
  }

  return (
    <IdentityLayout scene="auth">
      <GoogleAuthPanel
        nextPath={safeNext}
        initialError={error}
        configured={identity.configured}
      />
    </IdentityLayout>
  )
}
