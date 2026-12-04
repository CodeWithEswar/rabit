"use client"

import type { VerificationChallenge } from "@rabit/auth"
import { securityEventLabels } from "@rabit/auth"
import { getScopeDefinition } from "@rabit/mcp-core/contracts"
import { useConfirmation } from "@rabit/foundation/interactions"
import { Badge, InlineMessage, toast } from "@rabit/ui"
import { useQueryClient } from "@tanstack/react-query"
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
import {
  McpClientBadge,
  McpConsoleLayout,
  McpResponsiveAction,
  McpSection,
  McpSectionHeader,
} from "./mcp-console-layout"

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
        <div style={{ display: "flex", gap: "0.45rem" }}>
          <McpResponsiveAction
            href="/settings/mcp/connections"
            icon="arrow-left"
            label="All connections"
            variant="outline"
          />
          {connection.status === "active" && (
            <McpResponsiveAction
              icon="close"
              label="Revoke access"
              variant="destructive"
              loading={revoking}
              loadingLabel="Revoking…"
              onClick={() => void handleRevoke()}
            />
          )}
        </div>
      }
    >
      {errorMsg && <InlineMessage variant="danger">{errorMsg}</InlineMessage>}

      <McpSection>
        <McpSectionHeader
          leading={<McpClientBadge client={connection.iconKey} />}
          title={connection.clientName}
          description={`Client ID: ${connection.clientId}`}
          actions={
            <Badge tone={connection.status === "active" ? "success" : "note"}>
              {connection.status === "active" ? "Authorized" : "Revoked"}
            </Badge>
          }
        />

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
      </McpSection>

      <McpSection>
        <McpSectionHeader
          title="Granted permissions"
          description="To expand or shrink scopes, revoke this grant and re-authorize the client via OAuth consent with your updated selection."
          actions={
            <McpResponsiveAction
              href="/settings/mcp/permissions"
              icon="shield"
              label="Permission catalog"
              variant="outline"
            />
          }
        />

        <div style={{ display: "grid", gap: "0.5rem" }}>
          {connection.grantedScopes.map((scopeId) => {
            const def = getScopeDefinition(scopeId)
            return (
              <div key={scopeId} className="mcp-subcard-row">
                <div style={{ minInlineSize: 0 }}>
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
      </McpSection>

      <McpSection>
        <McpSectionHeader
          title="Recent client requests"
          description="Operational metadata recorded for this application."
        />
        {recentActivity.length === 0 ? (
          <InlineMessage variant="note">
            No MCP requests recorded from this client yet.
          </InlineMessage>
        ) : (
          <div style={{ display: "grid", gap: "0.4rem" }}>
            {recentActivity.map((evt) => (
              <div key={evt.id} className="mcp-activity-preview-row">
                <div className="mcp-activity-preview-copy">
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
      </McpSection>

      <McpSection>
        <McpSectionHeader
          title="Related security events"
          description="Authorizations and revocations recorded in your audit log."
        />
        {relatedSecurityEvents.length === 0 ? (
          <InlineMessage variant="note">
            No related security audit events recorded.
          </InlineMessage>
        ) : (
          <div style={{ display: "grid", gap: "0.4rem" }}>
            {relatedSecurityEvents.map((evt) => (
              <div key={evt.id} className="mcp-activity-preview-row">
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
      </McpSection>

      {confirmDialog}
      {verificationDialog}
    </McpConsoleLayout>
  )
}
