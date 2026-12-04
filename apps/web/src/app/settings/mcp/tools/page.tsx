import type { Metadata } from "next"
import { ToolExplorerPanel } from "@/features/mcp/components/explorers"
import {
  getConsoleCapabilitiesSummary,
  getMcpPreferences,
  requireMcpConsoleIdentity,
} from "@/features/mcp/mcp.server"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "MCP Tool Explorer",
  description:
    "Explore registered MCP tools and execute live protocol requests.",
}

export default async function McpToolsPage() {
  const identity = await requireMcpConsoleIdentity("/settings/mcp/tools")
  const userId = identity.user!.id

  const [{ info, catalog }, preferences] = await Promise.all([
    getConsoleCapabilitiesSummary(userId),
    getMcpPreferences(userId),
  ])

  return (
    <ToolExplorerPanel
      tools={info.tools}
      preferences={preferences}
      catalog={catalog}
    />
  )
}
