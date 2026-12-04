import type { Metadata } from "next"
import { ResourceExplorerPanel } from "@/features/mcp/components/explorers"
import {
  getConsoleCapabilitiesSummary,
  getMcpPreferences,
  requireMcpConsoleIdentity,
} from "@/features/mcp/mcp.server"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "MCP Resources",
  description: "Browse MCP resources and inspect URI templates.",
}

export default async function McpResourcesPage() {
  const identity = await requireMcpConsoleIdentity("/settings/mcp/resources")
  const userId = identity.user!.id

  const [{ info, catalog }, preferences] = await Promise.all([
    getConsoleCapabilitiesSummary(userId),
    getMcpPreferences(userId),
  ])

  return (
    <ResourceExplorerPanel
      resources={info.resources}
      preferences={preferences}
      catalog={catalog}
    />
  )
}
