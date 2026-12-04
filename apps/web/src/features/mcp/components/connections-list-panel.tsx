"use client"

import type { VerificationChallenge } from "@rabit/auth"
import { getScopeDefinition } from "@rabit/mcp-core/contracts"
import { useConfirmation } from "@rabit/foundation/interactions"
import { DataTable, type ColumnDef } from "@rabit/foundation/table"
import {
  Badge,
  Button,
  IconButton,
  InlineMessage,
  Tooltip,
  TruncatedTooltip,
  toast,
} from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useMemo, useState } from "react"
import { RabitIllustration } from "@/components/illustrations"
import { useIdentityVerificationDialog } from "@/features/identity/components/identity-verification"
import { identityKeys } from "@/features/identity/query-keys"
import type { MfaFactorSummary } from "@/features/identity/types"
import {
  formatMcpTimestamp,
  mcpKeys,
  type McpConnectionSummary,
} from "../contracts"
import { fetchMcpConnections } from "../mcp.client"
import {
  McpClientBadge,
  McpConsoleLayout,
  McpResponsiveAction,
  McpSection,
} from "./mcp-console-layout"

export function ConnectionsListPanel({
  userId,
  factors,
  initialConnections,
}: {
  userId: string
  factors: MfaFactorSummary[]
  initialConnections: McpConnectionSummary[]
}) {
  const router = useRouter()
  const queryClient = useQueryClient()
  const { confirm, dialog: confirmDialog } = useConfirmation()
  const { openVerification, dialog: verificationDialog } =
    useIdentityVerificationDialog(factors)

  const [revokingId, setRevokingId] = useState<string | null>(null)
  const [revokingAll, setRevokingAll] = useState(false)
  const [actionError, setActionError] = useState("")

  const connectionsQuery = useQuery({
    queryKey: mcpKeys.connections(userId),
    queryFn: async ({ signal }) => {
      const res = await fetchMcpConnections(signal)
      if (!res.ok) throw new Error(res.error.message)
      return res.data
    },
    initialData: {
      connections: initialConnections,
      activeCount: initialConnections.filter((c) => c.status === "active")
        .length,
    },
    staleTime: 15_000,
  })

  const connections = connectionsQuery.data.connections
  const activeCount = connectionsQuery.data.activeCount

  async function submitRevokeSingle(conn: McpConnectionSummary) {
    setRevokingId(conn.id)
    setActionError("")
    try {
      const res = await fetch(
        `/api/mcp/connections/${encodeURIComponent(conn.id)}`,
        { method: "DELETE" },
      )
      const payload = (await res.json().catch(() => null)) as {
        verificationRequired?: VerificationChallenge
        error?: { message?: string }
        revoked?: boolean
      } | null

      if (res.status === 428 && payload?.verificationRequired) {
        setRevokingId(null)
        openVerification({
          ...payload.verificationRequired,
          resourceKey: `mcp:revoke:${conn.id}`,
          reauthNextPath: "/settings/mcp/connections",
          onVerified: () => submitRevokeSingle(conn),
        })
        return
      }

      if (!res.ok) {
        setActionError(
          payload?.error?.message ?? "Unable to revoke client access.",
        )
        return
      }

      toast.success(`Revoked access for ${conn.clientName}.`)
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
      setActionError("Unable to reach authorization service.")
    } finally {
      setRevokingId(null)
    }
  }

  async function handleRevokeSingle(conn: McpConnectionSummary) {
    const ok = await confirm({
      title: `Revoke ${conn.clientName}?`,
      description:
        "This immediately invalidates its Rabit grant and OAuth refresh tokens. Protected requests checked against your grant registry are blocked right away; short-lived issued bearer tokens without grant re-check expire at their token TTL.",
      confirmLabel: "Revoke access",
      destructive: true,
    })
    if (!ok) return
    await submitRevokeSingle(conn)
  }

  async function submitRevokeAll() {
    setRevokingAll(true)
    setActionError("")
    try {
      const res = await fetch("/api/mcp/connections", { method: "DELETE" })
      const payload = (await res.json().catch(() => null)) as {
        verificationRequired?: VerificationChallenge
        revokedCount?: number
        providerFailures?: { clientId: string; clientName: string }[]
        error?: { message?: string }
      } | null

      if (res.status === 428 && payload?.verificationRequired) {
        setRevokingAll(false)
        openVerification({
          ...payload.verificationRequired,
          resourceKey: "mcp:revoke_all",
          reauthNextPath: "/settings/mcp/connections",
          onVerified: () => submitRevokeAll(),
        })
        return
      }

      if (!res.ok) {
        setActionError(
          payload?.error?.message ?? "Unable to revoke MCP connections.",
        )
        return
      }

      const failures = payload?.providerFailures?.length ?? 0
      if (failures > 0) {
        toast.warning(
          `Revoked ${payload?.revokedCount ?? 0} grants in Rabit; ${failures} OAuth provider revocation(s) failed cleanly and need retry.`,
        )
      } else {
        toast.success(
          `Revoked ${payload?.revokedCount ?? 0} active MCP connection(s).`,
        )
      }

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
      setActionError("Unable to revoke connections.")
    } finally {
      setRevokingAll(false)
    }
  }

  async function handleRevokeAll() {
    const ok = await confirm({
      title: "Revoke all MCP connections?",
      description: `This revokes ${activeCount} active MCP application grant(s) without signing out your Rabit web session.`,
      confirmLabel: "Revoke all access",
      destructive: true,
    })
    if (!ok) return
    await submitRevokeAll()
  }

  const columns = useMemo<ColumnDef<McpConnectionSummary>[]>(
    () => [
      {
        id: "clientName",
        accessorKey: "clientName",
        header: "Application",
        cell: ({ row }) => {
          const item = row.original
          return (
            <div className="mcp-client-identity">
              <McpClientBadge client={item.iconKey} />
              <div>
                <Link
                  href={`/settings/mcp/connections/${encodeURIComponent(item.id)}`}
                  style={{
                    fontWeight: 600,
                    color: "var(--foreground)",
                    textDecoration: "none",
                    display: "block",
                    maxInlineSize: "14rem",
                  }}
                >
                  <TruncatedTooltip text={item.clientName} />
                </Link>
                <div
                  style={{
                    fontFamily: "var(--font-mono)",
                    fontSize: "0.75rem",
                    color: "var(--text-secondary)",
                  }}
                >
                  {item.clientId.slice(0, 18)}
                </div>
              </div>
            </div>
          )
        },
      },
      {
        id: "grantedScopes",
        accessorFn: (row) => row.grantedScopes.join(", "),
        header: "Permissions",
        cell: ({ row }) => (
          <div style={{ display: "flex", gap: "0.25rem", flexWrap: "wrap" }}>
            {row.original.grantedScopes.map((scope) => (
              <Badge
                key={scope}
                tone="note"
                title={getScopeDefinition(scope)?.description ?? scope}
              >
                {scope}
              </Badge>
            ))}
          </div>
        ),
      },
      {
        id: "authorizedAt",
        accessorKey: "authorizedAt",
        header: "Authorized",
        cell: ({ row }) => formatMcpTimestamp(row.original.authorizedAt),
      },
      {
        id: "lastActivityAt",
        accessorKey: "lastActivityAt",
        header: "Last activity",
        cell: ({ row }) =>
          row.original.lastActivityAt
            ? `${formatMcpTimestamp(row.original.lastActivityAt)} (${row.original.requestCount})`
            : "None recorded",
      },
      {
        id: "status",
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => (
          <Badge tone={row.original.status === "active" ? "success" : "note"}>
            {row.original.status === "active" ? "Authorized" : "Revoked"}
          </Badge>
        ),
      },
    ],
    [],
  )

  return (
    <McpConsoleLayout
      section="connections"
      title="Connections"
      description="Manage which MCP clients can access your Rabit account."
      actions={
        <>
          <IconButton
            label="Refresh connections"
            tooltip={{
              label: "Refresh connections",
              description: "Reload active OAuth 2.1 application grants",
              side: "bottom",
            }}
            variant="secondary"
            disabled={connectionsQuery.isFetching}
            aria-busy={connectionsQuery.isFetching}
            onClick={() => void connectionsQuery.refetch()}
          >
            <Icon
              name={connectionsQuery.isFetching ? "loading" : "refresh"}
              size={16}
            />
          </IconButton>
          <McpResponsiveAction
            href="/settings/mcp/setup"
            icon="plus"
            label="Connect client"
            variant="primary"
          />
          {activeCount > 0 && (
            <Tooltip
              label="Revoke all connections"
              description={`Revoke ${activeCount} active MCP authorization grant(s)`}
              side="bottom"
            >
              <McpResponsiveAction
                icon="close"
                label={`Revoke all (${activeCount})`}
                variant="destructive"
                disabled={revokingAll}
                loading={revokingAll}
                loadingLabel="Revoking…"
                onClick={() => void handleRevokeAll()}
              />
            </Tooltip>
          )}
        </>
      }
    >
      {actionError && (
        <InlineMessage variant="danger">{actionError}</InlineMessage>
      )}

      <McpSection innerClassName="mcp-connections" aria-label="Connections">
        {connections.length === 0 ? (
          <div className="mcp-empty-card">
            <RabitIllustration name="offline" size="sm" decorative />
            <h2>No connected applications</h2>
            <p>Open the setup guide to connect your first MCP client.</p>
            <Button asChild size="sm" variant="secondary">
              <Link href="/settings/mcp/setup">View setup guide</Link>
            </Button>
          </div>
        ) : (
          <DataTable
            title="Authorized MCP applications"
            data={connections}
            columns={columns}
            rowId={(row) => row.id}
            filter={{ column: "status", label: "Status" }}
            filterOptions={[
              { value: "active", label: "Authorized" },
              { value: "revoked", label: "Revoked" },
            ]}
            readState={connectionsQuery.isFetching ? "refreshing" : "ready"}
            onRetry={() => void connectionsQuery.refetch()}
            actions={(row) => (
              <div style={{ display: "flex", gap: "0.4rem" }}>
                <Button asChild size="sm" variant="outline">
                  <Link
                    href={`/settings/mcp/connections/${encodeURIComponent(row.id)}`}
                  >
                    Details
                  </Link>
                </Button>
                {row.status === "active" && (
                  <Tooltip
                    label="Revoke access"
                    description="Revoke this client's MCP authorization grant"
                    side="top"
                  >
                    <Button
                      size="sm"
                      variant="destructive"
                      disabled={revokingId === row.id}
                      loading={revokingId === row.id}
                      loadingText="Revoking…"
                      onClick={() => void handleRevokeSingle(row)}
                    >
                      Revoke
                    </Button>
                  </Tooltip>
                )}
              </div>
            )}
          />
        )}
      </McpSection>
      {confirmDialog}
      {verificationDialog}
    </McpConsoleLayout>
  )
}
