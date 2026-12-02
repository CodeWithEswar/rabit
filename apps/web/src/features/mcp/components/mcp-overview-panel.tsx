"use client"

import { mcpClientCatalog } from "@rabit/mcp-core/contracts"
import { useQuery } from "@tanstack/react-query"
import { Badge, Button, InlineMessage, Loader } from "@rabit/ui"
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
} from "./mcp-console-layout"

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
        <Button asChild size="sm" variant="primary">
          <Link href="/settings/mcp/setup">Setup guide</Link>
        </Button>
      }
    >
      <section className="mcp-section" aria-labelledby="mcp-server-heading">
        <div className="mcp-section-header">
          <div>
            <h2 id="mcp-server-heading">Server endpoint & status</h2>
            <p>
              Real-time readiness probe against the configured Rabit MCP
              service.
            </p>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <Badge tone={statusTone}>
              {health.status === "operational"
                ? "Operational"
                : health.status === "degraded"
                  ? "Degraded"
                  : health.status === "unavailable"
                    ? "Unavailable"
                    : "Unconfigured"}
            </Badge>
            <Button
              size="sm"
              variant="outline"
              disabled={healthQuery.isFetching}
              leading={
                healthQuery.isFetching ? (
                  <Loader size="xs" label="Checking health" />
                ) : (
                  <Icon name="refresh" size={16} />
                )
              }
              onClick={() => void healthQuery.refetch()}
            >
              Check health
            </Button>
          </div>
        </div>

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
      </section>

      <section className="mcp-section" aria-labelledby="mcp-caps-heading">
        <div className="mcp-section-header">
          <div>
            <h2 id="mcp-caps-heading">Registered capabilities</h2>
            <p>
              Counts come directly from `@rabit/mcp-core` active capability
              registration. Planned capabilities are excluded.
            </p>
          </div>
          <Button asChild size="sm" variant="outline">
            <Link href="/settings/mcp/tools">Explore tools</Link>
          </Button>
        </div>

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
      </section>

      <section className="mcp-section" aria-labelledby="mcp-clients-heading">
        <div className="mcp-section-header">
          <div>
            <h2 id="mcp-clients-heading">Connect a client</h2>
            <p>
              Open guided integration snippets tailored to your active endpoint.
            </p>
          </div>
          <Button asChild size="sm" variant="ghost">
            <Link href="/settings/mcp/setup">All guides</Link>
          </Button>
        </div>

        <div className="mcp-client-grid">
          {mcpClientCatalog.slice(0, 4).map((client) => (
            <Link
              key={client.id}
              href={`/settings/mcp/setup?client=${client.id}`}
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
      </section>

      <section
        className="mcp-section"
        aria-labelledby="mcp-active-conn-heading"
      >
        <div className="mcp-section-header">
          <div>
            <h2 id="mcp-active-conn-heading">Connected applications</h2>
            <p>
              Applications holding an active Rabit OAuth 2.1 grant (
              {activeConnections.length} active).
            </p>
          </div>
          <Button asChild size="sm" variant="outline">
            <Link href="/settings/mcp/connections">Manage connections</Link>
          </Button>
        </div>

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
            {activeConnections.slice(0, 4).map((conn) => (
              <Link
                key={conn.id}
                href={`/settings/mcp/connections/${encodeURIComponent(conn.id)}`}
                className="mcp-client-card"
              >
                <div className="mcp-client-identity">
                  <McpClientBadge client={conn.iconKey} />
                  <div>
                    <div style={{ fontSize: "0.875rem", fontWeight: 600 }}>
                      {conn.clientName}
                    </div>
                    <div
                      style={{
                        fontSize: "0.75rem",
                        color: "var(--text-secondary)",
                        fontFamily: "var(--font-mono)",
                      }}
                    >
                      {conn.grantedScopes.join(", ")} · Last activity:{" "}
                      {formatMcpTimestamp(conn.lastActivityAt)}
                    </div>
                  </div>
                </div>
                <Badge tone="success">Authorized</Badge>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section
        className="mcp-section"
        aria-labelledby="mcp-recent-activity-heading"
      >
        <div className="mcp-section-header">
          <div>
            <h2 id="mcp-recent-activity-heading">Recent request activity</h2>
            <p>Latest metadata-only MCP capability invocations.</p>
          </div>
          <Button asChild size="sm" variant="ghost">
            <Link href="/settings/mcp/activity">View all</Link>
          </Button>
        </div>

        {recentActivity.length === 0 ? (
          <InlineMessage variant="note">
            No request activity yet. Requests appear after an authorized client
            or the Tool Explorer invokes a capability.
          </InlineMessage>
        ) : (
          <div style={{ display: "grid", gap: "0.4rem" }}>
            {recentActivity.slice(0, 5).map((evt) => (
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
      </section>
    </McpConsoleLayout>
  )
}
