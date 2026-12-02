import type { Metadata } from "next"
import { McpOverviewPanel } from "@/features/mcp/components/mcp-overview-panel"
import {
  getConsoleCapabilitiesSummary,
  listAuthorizedConnections,
  probeMcpServerHealth,
  queryMcpActivity,
  requireMcpConsoleIdentity,
} from "@/features/mcp/mcp.server"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Rabit MCP Console",
  description: "Connect your tools. Control your context.",
}

export default async function McpOverviewPage() {
  const identity = await requireMcpConsoleIdentity("/settings/mcp")
  const userId = identity.user!.id

  const [health, { info }, connections, activity] = await Promise.all([
    probeMcpServerHealth(),
    getConsoleCapabilitiesSummary(userId),
    listAuthorizedConnections(userId),
    queryMcpActivity(userId, { days: 7, limit: 5, offset: 0 }),
  ])

  return (
    <McpOverviewPanel
      userId={userId}
      initialHealth={health}
      serverMeta={{
        name: info.name,
        version: info.version,
        protocolVersion: info.protocolVersion,
        authorizationMethod: info.authorizationMethod,
        transport: info.transport,
        counts: info.counts,
      }}
      connections={connections}
      recentActivity={activity.events}
    />
  )
}
