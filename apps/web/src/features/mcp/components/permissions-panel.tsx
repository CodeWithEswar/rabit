"use client"

import {
  listSupportedScopes,
  type ScopeDefinition,
} from "@rabit/mcp-core/contracts"
import { Badge, Button, Callout, InlineMessage } from "@rabit/ui"
import Link from "next/link"
import { groupScopesByDomain, type McpConnectionSummary } from "../contracts"
import { McpConsoleLayout } from "./mcp-console-layout"

export function PermissionsPanel({
  connections,
}: {
  connections: McpConnectionSummary[]
}) {
  const activeConnections = connections.filter((c) => c.status === "active")
  const groups = groupScopesByDomain(listSupportedScopes())

  function appsHoldingScope(scopeId: string) {
    return activeConnections.filter((conn) =>
      conn.grantedScopes.includes(scopeId),
    )
  }

  return (
    <McpConsoleLayout
      section="permissions"
      title="Permissions & scopes"
      description="Authoritative OAuth 2.1 permission registry from @rabit/mcp-core. Only enabled non-administrative scopes can be authorized by external applications."
      actions={
        <Button asChild size="sm" variant="outline">
          <Link href="/settings/mcp/connections">Manage active grants</Link>
        </Button>
      }
    >
      <Callout variant="note" title="How scope changes work">
        Supabase OAuth 2.1 binds approved grants per application session. To
        reduce or expand scopes for an existing client, revoke its active grant
        on the Connections page and re-authorize the client cleanly via MFA
        consent.
      </Callout>

      {groups.map((group) => (
        <section key={group.domain} className="mcp-section">
          <div className="mcp-section-header">
            <div>
              <h2>{group.label}</h2>
              <p>
                {group.scopes.some((s) => s.enabled)
                  ? "Contains active scopes enforced by Rabit MCP Core."
                  : "Scheduled for a later Rabit phase — currently disabled in MCP policy."}
              </p>
            </div>
          </div>

          <div style={{ display: "grid", gap: "0.625rem" }}>
            {group.scopes.map((scope: ScopeDefinition) => {
              const holders = appsHoldingScope(scope.id)
              return (
                <div
                  key={scope.id}
                  style={{
                    padding: "0.875rem",
                    borderRadius: "10px",
                    border: "1px solid var(--border)",
                    background: "var(--background)",
                    display: "grid",
                    gap: "0.5rem",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      gap: "0.75rem",
                      flexWrap: "wrap",
                    }}
                  >
                    <div>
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
                        gap: "0.5rem",
                        flexWrap: "wrap",
                        fontSize: "0.75rem",
                        color: "var(--text-secondary)",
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
                  )}
                </div>
              )
            })}
          </div>
        </section>
      ))}

      {activeConnections.length === 0 && (
        <InlineMessage variant="note">
          No external applications currently hold permissions on your account.
        </InlineMessage>
      )}
    </McpConsoleLayout>
  )
}
