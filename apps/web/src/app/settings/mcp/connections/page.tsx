import type { Metadata } from "next"
import { ConnectionsListPanel } from "@/features/mcp/components/connections-list-panel"
import {
  listAuthorizedConnections,
  requireMcpConsoleIdentity,
} from "@/features/mcp/mcp.server"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "MCP Connections",
  description:
    "Inspect authorized AI applications and revoke OAuth 2.1 grants.",
}

export default async function McpConnectionsPage() {
  const identity = await requireMcpConsoleIdentity("/settings/mcp/connections")
  const userId = identity.user!.id
  const connections = await listAuthorizedConnections(userId)

  return (
    <ConnectionsListPanel
      userId={userId}
      factors={identity.factors}
      initialConnections={connections}
    />
  )
}
