import type { Metadata } from "next"
import { PermissionsPanel } from "@/features/mcp/components/permissions-panel"
import {
  listAuthorizedConnections,
  requireMcpConsoleIdentity,
} from "@/features/mcp/mcp.server"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "MCP Permissions",
  description:
    "Inspect OAuth 2.1 permission scopes and connected applications.",
}

export default async function McpPermissionsPage() {
  const identity = await requireMcpConsoleIdentity("/settings/mcp/permissions")
  const userId = identity.user!.id
  const connections = await listAuthorizedConnections(userId)

  return <PermissionsPanel connections={connections} />
}
