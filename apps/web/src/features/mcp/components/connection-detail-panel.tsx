"use client"

import type { VerificationChallenge } from "@rabit/auth"
import { securityEventLabels } from "@rabit/auth"
import { getScopeDefinition } from "@rabit/mcp-core/contracts"
import { useConfirmation } from "@rabit/foundation/interactions"
import { Badge, Button, InlineMessage, toast } from "@rabit/ui"
import { useQueryClient } from "@tanstack/react-query"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { useIdentityVerificationDialog } from "@/features/identity/components/identity-verification"
import { identityKeys } from "@/features/identity/query-keys"
import type { MfaFactorSummary } from "@/features/identity/types"
import {
  formatMcpTimestamp,
  mcpKeys,
  type McpConnectionDetailResponse,
} from "../contracts"
import { McpClientBadge, McpConsoleLayout } from "./mcp-console-layout"

export function ConnectionDetailPanel({
  userId,
  factors,
  detail,
}: {
  userId: string
  factors: MfaFactorSummary[]
  detail: McpConnectionDetailResponse
}) {
  const router = useRouter()
  const queryClient = useQueryClient()
  const { confirm, dialog: confirmDialog } = useConfirmation()
  const { openVerification, dialog: verificationDialog } =
    useIdentityVerificationDialog(factors)

  const [revoking, setRevoking] = useState(false)
  const [errorMsg, setErrorMsg] = useState("")

  const {
    connection,
    recentActivity,
    relatedSecurityEvents,
    revocationSemantics,
  } = detail

  async function submitRevocation() {
    setRevoking(true)
    setErrorMsg("")
    try {
      const res = await fetch(
        `/api/mcp/connections/${encodeURIComponent(connection.id)}`,
        { method: "DELETE" },
      )
      const payload = (await res.json().catch(() => null)) as {
        verificationRequired?: VerificationChallenge
        error?: { message?: string }
      } | null

      if (res.status === 428 && payload?.verificationRequired) {
        setRevoking(false)
        openVerification({
          ...payload.verificationRequired,
          resourceKey: `mcp:revoke:${connection.id}`,
          reauthNextPath: `/settings/mcp/connections/${encodeURIComponent(connection.id)}`,
          onVerified: () => submitRevocation(),
        })
        return
      }

      if (!res.ok) {
        setErrorMsg(
          payload?.error?.message ?? "Unable to revoke client access.",
        )
        return
      }

      toast.success(`Access revoked for ${connection.clientName}.`)
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: mcpKeys.connections(userId),
        }),
        queryClient.invalidateQueries({
          queryKey: identityKeys.securityEvents(),
        }),
      ])
      router.refresh()
    } catch {
      setErrorMsg("Unable to contact authorization server.")
    } finally {
      setRevoking(false)
    }
  }

  async function handleRevoke() {
    const ok = await confirm({
      title: `Revoke ${connection.clientName}?`,
      description: revocationSemantics,
      confirmLabel: "Revoke grant",
      destructive: true,
    })
    if (!ok) return
    await submitRevocation()
  }

  return (
    <McpConsoleLayout
      section="connections"
      title={connection.clientName}
      description="Application grant details, granted permissions, and audited activity."
      actions={
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          <Button asChild size="sm" variant="outline">
            <Link href="/settings/mcp/connections">All connections</Link>
          </Button>
          {connection.status === "active" && (
            <Button
              size="sm"
              variant="destructive"
              loading={revoking}
              loadingText="Revoking…"
              onClick={() => void handleRevoke()}
            >
              Revoke access
            </Button>
          )}
        </div>
      }
    >
      {errorMsg && <InlineMessage variant="danger">{errorMsg}</InlineMessage>}

      <section className="mcp-section">
        <div className="mcp-section-header">
          <div className="mcp-client-identity">
            <McpClientBadge client={connection.iconKey} />
            <div>
              <h2>{connection.clientName}</h2>
              <p style={{ fontFamily: "var(--font-mono)" }}>
                Client ID: {connection.clientId}
              </p>
            </div>
          </div>
          <Badge tone={connection.status === "active" ? "success" : "note"}>
            {connection.status === "active" ? "Authorized" : "Revoked"}
          </Badge>
        </div>

        <div className="mcp-meta-grid">
          <div className="mcp-meta-cell">
            <span className="mcp-meta-label">Authorized at</span>
            <span className="mcp-meta-value">
              {formatMcpTimestamp(connection.authorizedAt)}
            </span>
          </div>
          <div className="mcp-meta-cell">
            <span className="mcp-meta-label">Last recorded activity</span>
            <span className="mcp-meta-value">
              {connection.lastActivityAt
                ? formatMcpTimestamp(connection.lastActivityAt)
                : "None"}
            </span>
          </div>
          <div className="mcp-meta-cell">
            <span className="mcp-meta-label">Requests / failures</span>
            <span className="mcp-meta-value">
              {connection.requestCount} / {connection.errorCount}
            </span>
          </div>
          <div className="mcp-meta-cell">
            <span className="mcp-meta-label">Revoked at</span>
            <span className="mcp-meta-value">
              {connection.revokedAt
                ? formatMcpTimestamp(connection.revokedAt)
                : "Active"}
            </span>
          </div>
        </div>

        <InlineMessage variant="note">{revocationSemantics}</InlineMessage>
      </section>

      <section className="mcp-section">
        <div className="mcp-section-header">
          <div>
            <h2>Granted permissions</h2>
            <p>
              To expand or shrink scopes, revoke this grant and re-authorize the
              client via OAuth consent with your updated selection.
            </p>
          </div>
          <Button asChild size="sm" variant="outline">
            <Link href="/settings/mcp/permissions">Permission catalog</Link>
          </Button>
        </div>

        <div style={{ display: "grid", gap: "0.5rem" }}>
          {connection.grantedScopes.map((scopeId) => {
            const def = getScopeDefinition(scopeId)
            return (
              <div
                key={scopeId}
                style={{
                  padding: "0.75rem 0.875rem",
                  borderRadius: "10px",
                  border: "1px solid var(--border)",
                  background: "var(--background)",
                  display: "flex",
                  justifyContent: "space-between",
                  gap: "0.75rem",
                  alignItems: "flex-start",
                  flexWrap: "wrap",
                }}
              >
                <div>
                  <div style={{ fontWeight: 600, fontSize: "0.875rem" }}>
                    {def?.name ?? scopeId}
                  </div>
                  <div
                    style={{
                      fontSize: "0.8125rem",
                      color: "var(--text-secondary)",
                    }}
                  >
                    {def?.description ?? "Authorized OAuth scope."}
                  </div>
                </div>
                <Badge tone="note">{scopeId}</Badge>
              </div>
            )
          })}
        </div>
      </section>

      <section className="mcp-section">
        <div className="mcp-section-header">
          <div>
            <h2>Recent client requests</h2>
            <p>Operational metadata recorded for this application.</p>
          </div>
        </div>
        {recentActivity.length === 0 ? (
          <InlineMessage variant="note">
            No MCP requests recorded from this client yet.
          </InlineMessage>
        ) : (
          <div style={{ display: "grid", gap: "0.4rem" }}>
            {recentActivity.map((evt) => (
              <div
                key={evt.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "0.75rem",
                  padding: "0.5rem 0.75rem",
                  borderRadius: "8px",
                  border: "1px solid var(--border)",
                  background: "var(--background)",
                  fontSize: "0.8125rem",
                }}
              >
                <div>
                  <code style={{ fontFamily: "var(--font-mono)" }}>
                    {evt.capabilityName}
                  </code>{" "}
                  <span style={{ color: "var(--text-secondary)" }}>
                    · {evt.durationMs}ms · {formatMcpTimestamp(evt.occurredAt)}
                  </span>
                </div>
                <Badge tone={evt.outcome === "success" ? "success" : "danger"}>
                  {evt.outcome}
                </Badge>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="mcp-section">
        <div className="mcp-section-header">
          <div>
            <h2>Related security events</h2>
            <p>Authorizations and revocations recorded in your audit log.</p>
          </div>
        </div>
        {relatedSecurityEvents.length === 0 ? (
          <InlineMessage variant="note">
            No related security audit events recorded.
          </InlineMessage>
        ) : (
          <div style={{ display: "grid", gap: "0.4rem" }}>
            {relatedSecurityEvents.map((evt) => (
              <div
                key={evt.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  padding: "0.5rem 0.75rem",
                  borderRadius: "8px",
                  border: "1px solid var(--border)",
                  background: "var(--background)",
                  fontSize: "0.8125rem",
                }}
              >
                <span>
                  {securityEventLabels[
                    evt.eventType as keyof typeof securityEventLabels
                  ] ?? evt.eventType}
                </span>
                <time style={{ color: "var(--text-secondary)" }}>
                  {formatMcpTimestamp(evt.occurredAt)}
                </time>
              </div>
            ))}
          </div>
        )}
      </section>

      {confirmDialog}
      {verificationDialog}
    </McpConsoleLayout>
  )
}
