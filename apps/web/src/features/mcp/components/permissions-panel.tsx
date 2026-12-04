"use client"

import {
  listSupportedScopes,
  type ScopeDefinition,
} from "@rabit/mcp-core/contracts"
import { Badge, Button, Callout, InlineMessage } from "@rabit/ui"
import Link from "next/link"
import { groupScopesByDomain, type McpConnectionSummary } from "../contracts"
import {
  McpConsoleLayout,
  McpResponsiveAction,
  McpSection,
  McpSectionHeader,
} from "./mcp-console-layout"

export type ScopeUsageMap = Record<
  string,
  { tools: number; resources: number; prompts: number }
>

export function PermissionsPanel({
  connections,
  scopeUsage = {},
  totalTools = 0,
}: {
  connections: McpConnectionSummary[]
  scopeUsage?: ScopeUsageMap
  totalTools?: number
}) {
  const activeConnections = connections.filter((c) => c.status === "active")
  const allScopes = listSupportedScopes()
  const enabledCount = allScopes.filter((s) => s.enabled).length
  const upcomingCount = allScopes.length - enabledCount
  const groups = groupScopesByDomain(allScopes)

  function appsHoldingScope(scopeId: string) {
    return activeConnections.filter((conn) =>
      conn.grantedScopes.includes(scopeId),
    )
  }

  return (
    <McpConsoleLayout
      section="permissions"
      title="Permissions"
      description="Authoritative OAuth 2.1 permission registry from @rabit/mcp-core matched directly against live registered tools, resources, and prompts."
      actions={
        <McpResponsiveAction
          href="/settings/mcp/connections"
          icon="shield"
          label="Manage active grants"
          variant="outline"
        />
      }
    >
      <McpSection aria-labelledby="mcp-perm-summary-heading">
        <McpSectionHeader
          titleId="mcp-perm-summary-heading"
          title="Scope registry summary"
          description="Live policy counts computed from registered @rabit/mcp-core capabilities."
        />
        <div className="mcp-metric-strip">
          <div className="mcp-metric-pill">
            <strong>{enabledCount}</strong>
            <span>Enabled scopes</span>
          </div>
          <div className="mcp-metric-pill">
            <strong>{upcomingCount}</strong>
            <span>Upcoming scopes</span>
          </div>
          <div className="mcp-metric-pill">
            <strong>{totalTools}</strong>
            <span>Governed tools</span>
          </div>
          <div className="mcp-metric-pill">
            <strong>{activeConnections.length}</strong>
            <span>Active grants</span>
          </div>
        </div>
      </McpSection>

      <Callout variant="note" title="How scope changes work">
        Supabase OAuth 2.1 binds approved grants per application session. To
        reduce or expand scopes for an existing client, revoke its active grant
        on the Connections page and re-authorize cleanly via MFA consent.
      </Callout>

      {groups.map((group) => (
        <McpSection key={group.domain}>
          <McpSectionHeader
            title={group.label}
            description={
              group.scopes.some((s) => s.enabled)
                ? "Active scopes enforced live across @rabit/mcp-core tools and resources."
                : "Scheduled for a later Rabit phase — currently disabled in MCP policy."
            }
          />

          <div style={{ display: "grid", gap: "0.625rem" }}>
            {group.scopes.map((scope: ScopeDefinition) => {
              const holders = appsHoldingScope(scope.id)
              const usage = scopeUsage[scope.id]
              const capabilityTotal =
                (usage?.tools ?? 0) +
                (usage?.resources ?? 0) +
                (usage?.prompts ?? 0)

              return (
                <div key={scope.id} className="mcp-subcard">
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      gap: "0.75rem",
                      flexWrap: "wrap",
                    }}
                  >
                    <div style={{ minInlineSize: 0, flex: "1 1 16rem" }}>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "0.5rem",
                          flexWrap: "wrap",
                        }}
                      >
                        <strong style={{ fontSize: "0.9375rem" }}>
                          {scope.name}
                        </strong>
                        <code
                          style={{
                            fontFamily: "var(--font-mono)",
                            fontSize: "0.75rem",
                            color: "var(--text-secondary)",
                          }}
                        >
                          {scope.id}
                        </code>
                      </div>
                      <p
                        style={{
                          margin: "0.25rem 0 0",
                          fontSize: "0.8125rem",
                          color: "var(--text-secondary)",
                        }}
                      >
                        {scope.description}
                      </p>
                    </div>

                    <div
                      style={{
                        display: "flex",
                        gap: "0.35rem",
                        flexWrap: "wrap",
                      }}
                    >
                      <Badge tone={scope.enabled ? "success" : "note"}>
                        {scope.enabled ? "Available" : "Upcoming"}
                      </Badge>
                      <Badge tone="note">
                        {scope.operation === "write" ? "Write" : "Read-only"}
                      </Badge>
                      <Badge
                        tone={
                          scope.risk === "sensitive"
                            ? "warning"
                            : scope.risk === "moderate"
                              ? "information"
                              : "note"
                        }
                      >
                        {scope.risk} risk
                      </Badge>
                    </div>
                  </div>

                  {scope.enabled && (
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "0.5rem 0.75rem",
                        flexWrap: "wrap",
                        fontSize: "0.75rem",
                        color: "var(--text-secondary)",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "0.4rem",
                          flexWrap: "wrap",
                        }}
                      >
                        <span>
                          Capabilities covered:{" "}
                          <strong style={{ color: "var(--foreground)" }}>
                            {usage?.tools ?? 0} tools
                          </strong>
                          {(usage?.resources ?? 0) > 0 &&
                            ` · ${usage?.resources} resources`}
                          {(usage?.prompts ?? 0) > 0 &&
                            ` · ${usage?.prompts} prompts`}
                          {capabilityTotal === 0 && " (0 active)"}
                        </span>
                      </div>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "0.45rem",
                          flexWrap: "wrap",
                        }}
                      >
                        <span>Authorized clients:</span>
                        {holders.length === 0 ? (
                          <span>None</span>
                        ) : (
                          holders.map((client) => (
                            <Button
                              key={client.id}
                              asChild
                              size="sm"
                              variant="outline"
                            >
                              <Link
                                href={`/settings/mcp/connections/${encodeURIComponent(client.id)}`}
                              >
                                {client.clientName}
                              </Link>
                            </Button>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </McpSection>
      ))}

      {activeConnections.length === 0 && (
        <InlineMessage variant="note">
          No external applications currently hold permissions on your account.
        </InlineMessage>
      )}
    </McpConsoleLayout>
  )
}
