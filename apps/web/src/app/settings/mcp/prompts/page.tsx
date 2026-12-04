import type { Metadata } from "next"
import { PromptExplorerPanel } from "@/features/mcp/components/explorers"
import {
  getConsoleCapabilitiesSummary,
  requireMcpConsoleIdentity,
} from "@/features/mcp/mcp.server"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "MCP Prompts",
  description: "Inspect and render grounded MCP prompt templates.",
}

export default async function McpPromptsPage() {
  const identity = await requireMcpConsoleIdentity("/settings/mcp/prompts")
  const userId = identity.user!.id
  const { info, catalog } = await getConsoleCapabilitiesSummary(userId)

  return <PromptExplorerPanel prompts={info.prompts} catalog={catalog} />
}
