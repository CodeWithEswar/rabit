"use client"

import type { VerificationChallenge } from "@rabit/auth"
import {
  listEnabledScopes,
  type ScopeDefinition,
} from "@rabit/mcp-core/contracts"
import {
  Avatar,
  Badge,
  Button,
  Checkbox,
  InlineMessage,
  toast,
} from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import { useState } from "react"
import { RabitMcpMark } from "@/components/brand"
import { IdentityCard } from "@/features/identity/components/identity-layout"
import { IdentityShell } from "@/features/identity/components/identity-shell"
import { useIdentityVerificationDialog } from "@/features/identity/components/identity-verification"
import type { MfaFactorSummary } from "@/features/identity/types"
import { groupScopesByDomain } from "@/features/mcp/contracts"

export function OAuthConsentPanel({
  authorizationId,
  client,
  factors,
  displayName,
  username,
  avatarSeed,
  avatarVersion,
  initialError,
}: {
  authorizationId: string
  client: {
    id: string
    name: string
    redirectHost: string
    requestedScopes: string[]
  } | null
  factors: MfaFactorSummary[]
  displayName: string
  username: string | null
  avatarSeed: string | null
  avatarVersion: number
  initialError: string | null
}) {
  const enabledScopes: ScopeDefinition[] = listEnabledScopes()
  const scopeGroups = groupScopesByDomain(enabledScopes)
  const [selectedScopes, setSelectedScopes] = useState<string[]>(() => {
    const requestedSet = new Set(client?.requestedScopes ?? [])
    const matched = enabledScopes
      .filter((s) => requestedSet.has(s.id))
      .map((s) => s.id)
    // Do not preselect optional personal scopes unnecessarily when the client did not request specific scopes.
    return matched.length > 0 ? matched : ["docs:read"]
  })

  const [submitting, setSubmitting] = useState<"allow" | "deny" | null>(null)
  const [errorMsg, setErrorMsg] = useState(initialError ?? "")
  const { openVerification, dialog: verificationDialog } =
    useIdentityVerificationDialog(factors)

  function toggleScope(scopeId: string) {
    setSelectedScopes((prev) =>
      prev.includes(scopeId)
        ? prev.filter((item) => item !== scopeId)
        : [...prev, scopeId],
    )
  }

  async function submitDecision(decision: "allow" | "deny") {
    if (!authorizationId || submitting) return
    setErrorMsg("")
    if (decision === "allow" && selectedScopes.length === 0) {
      setErrorMsg("Select at least one permission scope or deny access.")
      return
    }

    setSubmitting(decision)
    try {
      const res = await fetch("/api/identity/oauth/consent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          authorizationId,
          decision,
          scopes: decision === "allow" ? selectedScopes : [],
        }),
      })

      const payload = (await res.json().catch(() => null)) as {
        redirectUrl?: string
        verificationRequired?: VerificationChallenge
        error?: { code?: string; message?: string }
      } | null

      if (res.status === 428 && payload?.verificationRequired && client) {
        setSubmitting(null)
        openVerification({
          ...payload.verificationRequired,
          resourceKey: client.id,
          reauthNextPath: `/oauth/consent?authorization_id=${encodeURIComponent(authorizationId)}`,
          onVerified: () => submitDecision("allow"),
        })
        return
      }

      if (!res.ok || !payload?.redirectUrl) {
        setErrorMsg(
          payload?.error?.message ??
            "Unable to complete authorization request.",
        )
        return
      }

      toast.success(
        decision === "allow" ? "Client authorized." : "Authorization denied.",
      )
      window.location.assign(payload.redirectUrl)
    } catch {
      setErrorMsg("Unable to reach authorization service.")
    } finally {
      setSubmitting(null)
    }
  }

  return (
    <IdentityShell
      authenticated
      mobileTitle="Authorize MCP"
      mobileExplicitBackHref="/docs"
    >
      <main className="identity-split-main">
        <IdentityCard scene="mcp" showBrandHeader={false}>
          <div className="identity-auth-stack">
            <div
              style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}
            >
              <RabitMcpMark size={40} />
              <div className="identity-step-heading" style={{ gap: "0.15rem" }}>
                <h1>
                  {client
                    ? `${client.name} wants to access Rabit`
                    : "Authorize MCP client"}
                </h1>
                {client?.redirectHost && (
                  <p>Callback destination: {client.redirectHost}</p>
                )}
              </div>
            </div>

            <div className="identity-onboarding-avatar">
              <Avatar
                seed={avatarSeed}
                version={avatarVersion}
                name={displayName}
                size="lg"
                shape="rounded"
                decorative
              />
              <div className="identity-onboarding-avatar-copy">
                <strong>{displayName}</strong>
                <span>
                  {username ? `@${username}` : "Signed in with Google"}
                </span>
              </div>
            </div>

            {errorMsg && (
              <InlineMessage variant="danger" role="alert">
                {errorMsg}
              </InlineMessage>
            )}

            {client && !initialError && (
              <div style={{ display: "grid", gap: "0.75rem" }}>
                {scopeGroups.map((group) => (
                  <div
                    key={group.domain}
                    style={{ display: "grid", gap: "0.45rem" }}
                  >
                    <div
                      style={{
                        fontSize: "0.75rem",
                        fontWeight: 600,
                        textTransform: "uppercase",
                        letterSpacing: "0.04em",
                        color: "var(--text-secondary)",
                      }}
                    >
                      {group.label}
                    </div>
                    {group.scopes.map((scope) => {
                      const checked = selectedScopes.includes(scope.id)
                      return (
                        <label
                          key={scope.id}
                          style={{
                            display: "flex",
                            alignItems: "flex-start",
                            gap: "0.65rem",
                            padding: "0.75rem",
                            borderRadius: "var(--radius-lg)",
                            border: "1px solid var(--border-inner)",
                            background: "var(--surface-recessed)",
                            cursor: "pointer",
                          }}
                        >
                          <Checkbox
                            checked={checked}
                            onCheckedChange={() => toggleScope(scope.id)}
                            aria-label={scope.name}
                          />
                          <div
                            style={{ display: "grid", gap: "0.2rem", flex: 1 }}
                          >
                            <div
                              style={{
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "space-between",
                                gap: "0.45rem",
                                flexWrap: "wrap",
                                fontSize: "0.875rem",
                                fontWeight: 600,
                              }}
                            >
                              <span>{scope.name}</span>
                              <div
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  gap: "0.35rem",
                                }}
                              >
                                <Badge tone="note">
                                  {scope.operation === "write"
                                    ? "Read / Write"
                                    : "Read-only"}
                                </Badge>
                                <code
                                  style={{
                                    fontSize: "0.75rem",
                                    color: "var(--text-secondary)",
                                  }}
                                >
                                  {scope.id}
                                </code>
                              </div>
                            </div>
                            <span
                              style={{
                                fontSize: "0.8125rem",
                                color: "var(--text-secondary)",
                                lineHeight: 1.4,
                              }}
                            >
                              {scope.description}
                            </span>
                          </div>
                        </label>
                      )
                    })}
                  </div>
                ))}
              </div>
            )}

            <div className="rabit-identity-form-actions">
              <Button
                type="button"
                variant="outline"
                disabled={!client || submitting !== null}
                loading={submitting === "deny"}
                onClick={() => void submitDecision("deny")}
              >
                Deny
              </Button>
              <Button
                type="button"
                variant="primary"
                leading={<Icon name="lock" size={16} />}
                disabled={
                  !client || Boolean(initialError) || submitting !== null
                }
                loading={submitting === "allow"}
                loadingText="Authorizing…"
                onClick={() => void submitDecision("allow")}
              >
                Allow access
              </Button>
            </div>
          </div>
        </IdentityCard>
      </main>
      {verificationDialog}
    </IdentityShell>
  )
}
