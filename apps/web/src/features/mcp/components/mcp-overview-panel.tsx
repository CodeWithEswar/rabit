"use client"

import { mcpClientCatalog } from "@rabit/mcp-core/contracts"
import { useQuery } from "@tanstack/react-query"
import { Badge, Button, InlineMessage } from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import Link from "next/link"
import { RabitIllustration } from "@/components/illustrations"
import {
  formatMcpTimestamp,
  mcpKeys,
  type McpActivityEvent,
  type McpConnectionSummary,
  type McpHealthStatus,
} from "../contracts"
import { fetchMcpHealth } from "../mcp.client"
import {
  EndpointDisplay,
  McpClientBadge,
  McpConsoleLayout,
  McpResponsiveAction,
  McpSection,
  McpSectionHeader,
} from "./mcp-console-layout"

const MAX_OVERVIEW_SCOPES = 2

function summarizeConnectionScopes(scopes: readonly string[]): {
  visible: readonly string[]
  overflowCount: number
  title: string
} {
  return {
    visible: scopes.slice(0, MAX_OVERVIEW_SCOPES),
    overflowCount: Math.max(0, scopes.length - MAX_OVERVIEW_SCOPES),
    title: scopes.join(", "),
  }
}

export function McpOverviewPanel({
  userId,
  initialHealth,
  serverMeta,
  connections,
  recentActivity,
}: {
  userId: string
  initialHealth: McpHealthStatus
  serverMeta: {
    name: string
    version: string
    protocolVersion: string
    authorizationMethod: string
    transport: readonly string[]
    counts: {
      tools: number
      resources: number
      resourceTemplates: number
      prompts: number
      enabledScopes: number
    }
  }
  connections: McpConnectionSummary[]
  recentActivity: McpActivityEvent[]
}) {
  const healthQuery = useQuery({
    queryKey: mcpKeys.health(userId),
    queryFn: async ({ signal }) => {
      const res = await fetchMcpHealth(signal)
      if (!res.ok) throw new Error(res.error.message)
      return res.data
    },
    initialData: initialHealth,
    staleTime: 10_000,
  })

  const health = healthQuery.data
  const activeConnections = connections.filter((c) => c.status === "active")

  const statusTone =
    health.status === "operational"
      ? "success"
      : health.status === "degraded"
        ? "warning"
        : health.status === "unavailable"
          ? "danger"
          : "note"

  return (
    <McpConsoleLayout
      section="overview"
      title="Rabit MCP Console"
      description="Connect your tools. Control your context."
      actions={
        <McpResponsiveAction
          href="/settings/mcp/setup"
          icon="book"
          label="Setup guide"
          variant="primary"
        />
      }
    >
      <McpSection aria-labelledby="mcp-server-heading">
        <McpSectionHeader
          titleId="mcp-server-heading"
          title="Server status"
          description="Real-time readiness probe against the configured Rabit MCP service."
          actions={
            <div className="mcp-overview-status-actions">
              <Badge tone={statusTone}>
                {health.status === "operational"
                  ? "Operational"
                  : health.status === "degraded"
                    ? "Degraded"
                    : health.status === "unavailable"
                      ? "Unavailable"
                      : "Unconfigured"}
              </Badge>
              <McpResponsiveAction
                icon="refresh"
                label="Check health"
                variant="outline"
                loading={healthQuery.isFetching}
                loadingLabel="Checking health"
                onClick={() => void healthQuery.refetch()}
              />
            </div>
          }
        />

        <EndpointDisplay
          endpoint={health.endpoint}
          isLocalDevelopment={health.isLocalDevelopment}
        />

        <div className="mcp-meta-grid">
          <div className="mcp-meta-cell">
            <span className="mcp-meta-label">Server</span>
            <span className="mcp-meta-value">
              {serverMeta.name} v{serverMeta.version}
            </span>
          </div>
          <div className="mcp-meta-cell">
            <span className="mcp-meta-label">Protocol revision</span>
            <span className="mcp-meta-value">{serverMeta.protocolVersion}</span>
          </div>
          <div className="mcp-meta-cell">
            <span className="mcp-meta-label">Transport</span>
            <span className="mcp-meta-value">
              {serverMeta.transport.join(" · ")}
            </span>
          </div>
          <div className="mcp-meta-cell">
            <span className="mcp-meta-label">Authorization</span>
            <span className="mcp-meta-value">
              {serverMeta.authorizationMethod}
            </span>
          </div>
        </div>

        {health.status !== "operational" && (
          <InlineMessage
            variant={health.status === "unavailable" ? "warning" : "note"}
          >
            {health.message} Last checked:{" "}
            {formatMcpTimestamp(health.checkedAt)}.
          </InlineMessage>
        )}
        {health.status === "operational" && (
          <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>
            Health verified at {formatMcpTimestamp(health.checkedAt)}.
          </span>
        )}
      </McpSection>

      <McpSection aria-labelledby="mcp-caps-heading">
        <McpSectionHeader
          titleId="mcp-caps-heading"
          title="Capabilities"
          description="Counts come directly from `@rabit/mcp-core` active capability registration. Planned capabilities are excluded."
          actions={
            <McpResponsiveAction
              href="/settings/mcp/tools"
              icon="code"
              label="Explore tools"
              variant="outline"
            />
          }
        />

        <div className="mcp-metric-strip">
          <Link
            href="/settings/mcp/tools"
            className="mcp-metric-pill"
            style={{ textDecoration: "none", color: "inherit" }}
          >
            <strong>{serverMeta.counts.tools}</strong>
            <span>Tools</span>
          </Link>
          <Link
            href="/settings/mcp/resources"
            className="mcp-metric-pill"
            style={{ textDecoration: "none", color: "inherit" }}
          >
            <strong>
              {serverMeta.counts.resources} /{" "}
              {serverMeta.counts.resourceTemplates}
            </strong>
            <span>Resources / Templates</span>
          </Link>
          <Link
            href="/settings/mcp/prompts"
            className="mcp-metric-pill"
            style={{ textDecoration: "none", color: "inherit" }}
          >
            <strong>{serverMeta.counts.prompts}</strong>
            <span>Prompts</span>
          </Link>
          <Link
            href="/settings/mcp/permissions"
            className="mcp-metric-pill"
            style={{ textDecoration: "none", color: "inherit" }}
          >
            <strong>{serverMeta.counts.enabledScopes}</strong>
            <span>Enabled scopes</span>
          </Link>
        </div>
      </McpSection>

      <McpSection aria-labelledby="mcp-clients-heading">
        <McpSectionHeader
          titleId="mcp-clients-heading"
          title="Connect client"
          description="Open guided integration snippets tailored to your active endpoint."
          actions={
            <McpResponsiveAction
              href="/settings/mcp/setup"
              icon="arrow"
              label="All guides"
              variant="ghost"
            />
          }
        />

        <div className="mcp-client-grid">
          {mcpClientCatalog.slice(0, 4).map((client) => (
            <Link
              key={client.id}
              href={`/settings/mcp/setup/${client.id}`}
              className="mcp-client-card"
            >
              <div className="mcp-client-identity">
                <McpClientBadge client={client.id} />
                <div style={{ minInlineSize: 0 }}>
                  <div style={{ fontSize: "0.875rem", fontWeight: 500 }}>
                    {client.name}
                  </div>
                  <div
                    style={{
                      fontSize: "0.75rem",
                      color: "var(--text-secondary)",
                    }}
                  >
                    {client.recommendedTransport}
                  </div>
                </div>
              </div>
              <Icon name="arrow" size={16} />
            </Link>
          ))}
        </div>
      </McpSection>

      <McpSection aria-labelledby="mcp-active-conn-heading">
        <McpSectionHeader
          titleId="mcp-active-conn-heading"
          title="Connected apps"
          description={`Applications holding an active Rabit OAuth 2.1 grant (${activeConnections.length} active).`}
          actions={
            <McpResponsiveAction
              href="/settings/mcp/connections"
              icon="share"
              label="Manage connections"
              variant="outline"
            />
          }
        />

        {activeConnections.length === 0 ? (
          <div className="mcp-empty-card">
            <RabitIllustration name="offline" size="sm" decorative />
            <h3>No connected applications</h3>
            <p>
              Authorize an MCP client via OAuth 2.1 or follow a setup guide to
              grant scoped access to your Rabit context.
            </p>
            <Button asChild size="sm" variant="outline">
              <Link href="/settings/mcp/setup">View setup guides</Link>
            </Button>
          </div>
        ) : (
          <div style={{ display: "grid", gap: "0.5rem" }}>
            {activeConnections.slice(0, 4).map((conn) => {
              const scopeSummary = summarizeConnectionScopes(conn.grantedScopes)
              return (
                <Link
                  key={conn.id}
                  href={`/settings/mcp/connections/${encodeURIComponent(conn.id)}`}
                  className="mcp-client-card mcp-connected-app-card"
                >
                  <div className="mcp-client-card-head">
                    <div className="mcp-client-identity">
                      <McpClientBadge client={conn.iconKey} />
                      <div className="mcp-client-identity-copy">
                        <div className="mcp-client-name">{conn.clientName}</div>
                      </div>
                    </div>
                    <Badge tone="success" className="mcp-client-status-badge">
                      Authorized
                    </Badge>
                  </div>
                  <div className="mcp-client-card-meta">
                    <div
                      className="mcp-client-scope-summary"
                      title={scopeSummary.title || undefined}
                    >
                      {scopeSummary.visible.length > 0 ? (
                        <>
                          {scopeSummary.visible.map((scope) => (
                            <span key={scope} className="mcp-client-scope-chip">
                              {scope}
                            </span>
                          ))}
                          {scopeSummary.overflowCount > 0 && (
                            <span className="mcp-client-scope-more">
                              +{scopeSummary.overflowCount} more
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="mcp-client-scope-more">
                          No scopes
                        </span>
                      )}
                    </div>
                    <div className="mcp-client-last-activity">
                      Last activity: {formatMcpTimestamp(conn.lastActivityAt)}
                    </div>
                  </div>
                </Link>
              )
            })}
          </div>
        )}
      </McpSection>

      <McpSection aria-labelledby="mcp-recent-activity-heading">
        <McpSectionHeader
          titleId="mcp-recent-activity-heading"
          title="Recent activity"
          description="Latest metadata-only MCP capability invocations."
          actions={
            <McpResponsiveAction
              href="/settings/mcp/activity"
              icon="arrow"
              label="View all"
              variant="ghost"
            />
          }
        />

        {recentActivity.length === 0 ? (
          <InlineMessage variant="note">
            No request activity yet. Requests appear after an authorized client
            or the Tool Explorer invokes a capability.
          </InlineMessage>
        ) : (
          <div style={{ display: "grid", gap: "0.4rem" }}>
            {recentActivity.slice(0, 5).map((evt) => (
              <div key={evt.id} className="mcp-activity-preview-row">
                <div className="mcp-activity-preview-copy">
                  <code style={{ fontFamily: "var(--font-mono)" }}>
                    {evt.capabilityName}
                  </code>{" "}
                  <span style={{ color: "var(--text-secondary)" }}>
                    by {evt.clientName || evt.clientId} · {evt.durationMs}ms
                  </span>
                </div>
                <Badge
                  tone={
                    evt.outcome === "success"
                      ? "success"
                      : evt.outcome === "denied"
                        ? "warning"
                        : "danger"
                  }
                >
                  {evt.outcome}
                </Badge>
              </div>
            ))}
          </div>
        )}
      </McpSection>
    </McpConsoleLayout>
  )
}
