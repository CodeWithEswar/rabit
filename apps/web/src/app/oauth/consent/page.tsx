import { isMfaGateState, sanitizeInternalPath } from "@rabit/auth"
import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { OAuthConsentPanel } from "@/features/identity/components/oauth-consent-panel"
import { getServerIdentityContext } from "@/features/identity/identity.server"
import { createSupabaseServerClient } from "@/lib/supabase/server"
import "@/features/identity/identity.css"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Authorize MCP Client",
  description:
    "Review and approve permissions requested by an external Rabit MCP client.",
  robots: { index: false, follow: false },
}

export default async function OAuthConsentPage({
  searchParams,
}: {
  searchParams: Promise<{ authorization_id?: string }>
}) {
  const { authorization_id: authorizationId } = await searchParams
  const consentTarget = authorizationId
    ? `/oauth/consent?authorization_id=${encodeURIComponent(authorizationId)}`
    : "/oauth/consent"
  const safeNext = sanitizeInternalPath(consentTarget, "/docs")

  const identity = await getServerIdentityContext()

  if (identity.state === "anonymous" || identity.state === "session_expired") {
    redirect(`/auth?next=${encodeURIComponent(safeNext)}`)
  }

  if (isMfaGateState(identity.state)) {
    redirect(`/auth/verify?next=${encodeURIComponent(safeNext)}`)
  }

  if (identity.state === "onboarding_required") {
    redirect(`/onboarding?next=${encodeURIComponent(safeNext)}`)
  }

  let clientInfo: {
    id: string
    name: string
    redirectHost: string
    requestedScopes: string[]
  } | null = null
  let initialError: string | null = null

  if (!authorizationId || !authorizationId.trim()) {
    initialError = "Missing authorization request identifier."
  } else {
    const supabase = await createSupabaseServerClient()
    const { data, error } =
      await supabase.auth.oauth.getAuthorizationDetails(authorizationId)

    if (error || !data) {
      initialError =
        "This authorization request is invalid, expired, or has already been completed."
    } else if ("redirect_url" in data && !("client" in data)) {
      redirect(data.redirect_url)
    } else if ("client" in data && data.client) {
      const oauthDetails = data as unknown as {
        client: { id: string; name?: string | null }
        redirect_uri?: string
        scope?: string
      }
      let redirectHost = ""
      try {
        redirectHost = oauthDetails.redirect_uri
          ? new URL(oauthDetails.redirect_uri).origin
          : ""
      } catch {
        redirectHost = ""
      }
      const rawScope =
        typeof oauthDetails.scope === "string"
          ? oauthDetails.scope.split(/\s+/).filter(Boolean)
          : []
      clientInfo = {
        id: oauthDetails.client.id,
        name: oauthDetails.client.name || "External MCP client",
        redirectHost,
        requestedScopes: rawScope,
      }
    }
  }

  return (
    <OAuthConsentPanel
      authorizationId={authorizationId ?? ""}
      client={clientInfo}
      factors={identity.factors}
      username={identity.profile?.username ?? null}
      displayName={
        identity.profile?.display_name ||
        identity.user?.suggestedDisplayName ||
        "Rabit Learner"
      }
      avatarSeed={identity.profile?.avatar_seed ?? null}
      avatarVersion={identity.profile?.avatar_version ?? 1}
      initialError={initialError}
    />
  )
}
