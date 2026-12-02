import { isMfaGateState } from "@rabit/auth"
import type { ReactNode } from "react"
import { IdentityShell } from "@/features/identity/components/identity-shell"
import { getServerIdentityContext } from "@/features/identity/identity.server"
import "@/features/identity/identity.css"

export const dynamic = "force-dynamic"

export default async function McpSettingsLayout({
  children,
}: {
  children: ReactNode
}) {
  const identity = await getServerIdentityContext()
  const authenticated = Boolean(
    identity.user &&
    identity.state !== "session_expired" &&
    !isMfaGateState(identity.state),
  )

  return (
    <IdentityShell
      authenticated={authenticated}
      showSettingsNav={authenticated}
    >
      {children}
    </IdentityShell>
  )
}
