"use client"

import type { VerificationChallenge } from "@rabit/auth"
import {
  listEnabledScopes,
  type ScopeDefinition,
} from "@rabit/mcp-core/contracts"
import {
  Avatar,
  Badge,
  BevelFrame,
  Button,
  Checkbox,
  InlineMessage,
  toast,
} from "@rabit/ui"
import { Icon, type IconName } from "@rabit/ui/icons"
import { useMemo, useState } from "react"
import { RabitMcpMark } from "@/components/brand"
import { DotMatrixBackground } from "@/components/dot-matrix-background"
import { IdentityShell } from "@/features/identity/components/identity-shell"
import { useIdentityVerificationDialog } from "@/features/identity/components/identity-verification"
import type { MfaFactorSummary } from "@/features/identity/types"
import { McpClientBadge } from "@/features/mcp/components/mcp-console-layout"
import {
  detectClientIconKey,
  groupScopesByDomain,
} from "@/features/mcp/contracts"

const domainIcons: Record<string, IconName> = {
  docs: "book",
  profile: "user",
  themes: "settings",
  learning: "brain",
  workspace: "folder",
}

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
  const enabledScopes: ScopeDefinition[] = useMemo(() => listEnabledScopes(), [])
  const scopeGroups = useMemo(
    () => groupScopesByDomain(enabledScopes),
    [enabledScopes],
  )
  const [selectedScopes, setSelectedScopes] = useState<string[]>(() => {
    const requestedSet = new Set(client?.requestedScopes ?? [])
    const matched = enabledScopes
      .filter((s) => requestedSet.has(s.id))
      .map((s) => s.id)
    // Do not preselect optional personal scopes unnecessarily when the client did not request specific scopes.
    return matched.length > 0 ? matched : ["docs:read"]
  })

  const [expandedDomains, setExpandedDomains] = useState<
    Record<string, boolean>
  >(() => {
    const initial: Record<string, boolean> = {}
    const defaultSet = new Set(selectedScopes)
    for (const group of scopeGroups) {
      initial[group.domain] = group.scopes.some((s) => defaultSet.has(s.id))
    }
    if (!Object.values(initial).some(Boolean) && scopeGroups[0]) {
      initial[scopeGroups[0].domain] = true
    }
    return initial
  })

  const [submitting, setSubmitting] = useState<"allow" | "deny" | null>(null)
  const [errorMsg, setErrorMsg] = useState(initialError ?? "")
  const { openVerification, dialog: verificationDialog } =
    useIdentityVerificationDialog(factors)

  const clientIconKey = detectClientIconKey(client?.name ?? "")
  const allExpanded = scopeGroups.every((g) => Boolean(expandedDomains[g.domain]))
  const activeDomainCount = scopeGroups.filter((g) =>
    g.scopes.some((s) => selectedScopes.includes(s.id)),
  ).length

  function toggleScope(scopeId: string) {
    setSelectedScopes((prev) =>
      prev.includes(scopeId)
        ? prev.filter((item) => item !== scopeId)
        : [...prev, scopeId],
    )
  }

  function toggleFolder(domain: string) {
    setExpandedDomains((prev) => ({
      ...prev,
      [domain]: !prev[domain],
    }))
  }

  function toggleAllFolders() {
    const nextOpen = !allExpanded
    const nextState: Record<string, boolean> = {}
    for (const group of scopeGroups) {
      nextState[group.domain] = nextOpen
    }
    setExpandedDomains(nextState)
  }

  function toggleDomainScopes(groupScopes: readonly ScopeDefinition[]) {
    const ids = groupScopes.map((s) => s.id)
    const allSelected = ids.every((id) => selectedScopes.includes(id))
    setSelectedScopes((prev) => {
      if (allSelected) {
        return prev.filter((id) => !ids.includes(id))
      }
      const next = new Set(prev)
      for (const id of ids) next.add(id)
      return [...next]
    })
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
      <main
        className="identity-split-main oauth-consent-main"
        data-client={clientIconKey}
      >
        <div className="oauth-consent-backdrop" aria-hidden="true">
          <DotMatrixBackground
            spacing={20}
            dotRadius={0.85}
            opacity={0.34}
            animated={false}
            edgeFade
          />
          <span className="oauth-consent-backdrop-glow" />
        </div>
        <BevelFrame
          depth="strong"
          className="oauth-consent-card"
          innerClassName="oauth-consent-card-inner"
        >
          <div className="oauth-consent-hero" data-client={clientIconKey}>
            <DotMatrixBackground
              spacing={16}
              dotRadius={0.75}
              opacity={0.28}
              animated={false}
              edgeFade
            />
            <span className="oauth-consent-hero-aura" aria-hidden="true" />
            <div className="oauth-consent-pair" aria-hidden="true">
              <McpClientBadge client={clientIconKey} size="lg" />
              <div className="oauth-consent-bridge">
                <span className="oauth-consent-bridge-line" />
                <span className="oauth-consent-bridge-lock">
                  <Icon name="lock" size={12} />
                </span>
                <span className="oauth-consent-bridge-line" />
              </div>
              <span className="oauth-consent-rabit-tile">
                <RabitMcpMark size={30} />
              </span>
            </div>

            <div className="oauth-consent-heading">
              <h1>
                {client
                  ? `${client.name} wants to access Rabit`
                  : "Authorize MCP client"}
              </h1>
              {client?.redirectHost && (
                <p className="oauth-consent-callback">
                  <span>Redirects to</span>
                  <code>{client.redirectHost}</code>
                </p>
              )}
            </div>
          </div>

          <div className="oauth-consent-account">
            <Avatar
              seed={avatarSeed}
              version={avatarVersion}
              name={displayName}
              size="md"
              shape="rounded"
              decorative
            />
            <div className="identity-onboarding-avatar-copy">
              <strong>{displayName}</strong>
              <span>
                {username ? `@${username}` : "Signed in with Google"}
              </span>
            </div>
            <Badge tone="success" className="oauth-consent-session-badge">
              Signed in
            </Badge>
          </div>

          {errorMsg && (
            <InlineMessage variant="danger" role="alert">
              {errorMsg}
            </InlineMessage>
          )}

          {client && !initialError && (
            <section
              className="oauth-consent-permissions"
              aria-labelledby="oauth-permissions-title"
            >
              <div className="oauth-consent-permissions-head">
                <h2 id="oauth-permissions-title">Permissions</h2>
                <button
                  type="button"
                  className="oauth-consent-toggle-all"
                  onClick={toggleAllFolders}
                >
                  {allExpanded ? "Collapse all" : "Expand all"}
                </button>
              </div>

              <div className="oauth-folder-list">
                {scopeGroups.map((group) => {
                  const isOpen = Boolean(expandedDomains[group.domain])
                  const selectedInGroup = group.scopes.filter((s) =>
                    selectedScopes.includes(s.id),
                  )
                  const allChecked =
                    selectedInGroup.length === group.scopes.length
                  const someChecked = selectedInGroup.length > 0 && !allChecked

                  return (
                    <div
                      key={group.domain}
                      className="oauth-folder"
                      data-open={isOpen || undefined}
                    >
                      <div className="oauth-folder-head">
                        <button
                          type="button"
                          className="oauth-folder-trigger"
                          aria-expanded={isOpen}
                          aria-controls={`oauth-folder-${group.domain}`}
                          onClick={() => toggleFolder(group.domain)}
                        >
                          <span className="oauth-folder-icon" aria-hidden="true">
                            <Icon
                              name={domainIcons[group.domain] ?? "folder"}
                              size={16}
                            />
                          </span>
                          <span className="oauth-folder-title">
                            {group.label}
                          </span>
                          <Badge
                            tone={
                              selectedInGroup.length > 0
                                ? "information"
                                : "note"
                            }
                          >
                            {selectedInGroup.length}/{group.scopes.length}
                          </Badge>
                          <span
                            className="oauth-folder-chevron"
                            aria-hidden="true"
                          >
                            <Icon name="chevron" size={16} />
                          </span>
                        </button>

                        <div className="oauth-folder-check">
                          <Checkbox
                            checked={
                              allChecked
                                ? true
                                : someChecked
                                  ? "indeterminate"
                                  : false
                            }
                            onCheckedChange={() =>
                              toggleDomainScopes(group.scopes)
                            }
                            aria-label={`Select all ${group.label} permissions`}
                          />
                        </div>
                      </div>

                      {isOpen && (
                        <div
                          id={`oauth-folder-${group.domain}`}
                          className="oauth-folder-body"
                        >
                          {group.scopes.map((scope) => {
                            const checked = selectedScopes.includes(scope.id)
                            return (
                              <label
                                key={scope.id}
                                className="oauth-scope-item"
                                data-checked={checked || undefined}
                              >
                                <Checkbox
                                  checked={checked}
                                  onCheckedChange={() => toggleScope(scope.id)}
                                  aria-label={scope.name}
                                />
                                <span className="oauth-scope-copy">
                                  <span className="oauth-scope-top">
                                    <strong>{scope.name}</strong>
                                    <span className="oauth-scope-tags">
                                      <Badge
                                        tone={
                                          scope.operation === "write"
                                            ? "warning"
                                            : "note"
                                        }
                                      >
                                        {scope.operation === "write"
                                          ? "Read / Write"
                                          : "Read-only"}
                                      </Badge>
                                      <code>{scope.id}</code>
                                    </span>
                                  </span>
                                  <span className="oauth-scope-desc">
                                    {scope.description}
                                  </span>
                                </span>
                              </label>
                            )
                          })}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </section>
          )}

          <div className="oauth-consent-footer">
            <p className="oauth-consent-summary">
              {selectedScopes.length > 0
                ? `Granting ${selectedScopes.length} permission${selectedScopes.length === 1 ? "" : "s"} across ${activeDomainCount} domain${activeDomainCount === 1 ? "" : "s"}.`
                : "Select at least one permission to authorize."}
            </p>
            <div className="oauth-consent-actions">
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
                  !client ||
                  Boolean(initialError) ||
                  selectedScopes.length === 0 ||
                  submitting !== null
                }
                loading={submitting === "allow"}
                loadingText="Authorizing…"
                onClick={() => void submitDecision("allow")}
              >
                Allow
              </Button>
            </div>
          </div>
        </BevelFrame>
      </main>
      {verificationDialog}
    </IdentityShell>
  )
}
