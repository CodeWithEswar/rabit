import type { Metadata } from "next"
import { PermissionsPanel } from "@/features/mcp/components/permissions-panel"
import {
  getConsoleCapabilitiesSummary,
  listAuthorizedConnections,
  requireMcpConsoleIdentity,
} from "@/features/mcp/mcp.server"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "MCP Permissions",
  description:
    "Inspect OAuth 2.1 permission scopes, live capability counts, and connected applications.",
}

export default async function McpPermissionsPage() {
  const identity = await requireMcpConsoleIdentity("/settings/mcp/permissions")
  const userId = identity.user!.id
  const [connections, { info }] = await Promise.all([
    listAuthorizedConnections(userId),
    getConsoleCapabilitiesSummary(userId),
  ])

  const scopeUsage: Record<
    string,
    { tools: number; resources: number; prompts: number }
  > = {}
  const ensureEntry = (scopeId: string) =>
    (scopeUsage[scopeId] ??= { tools: 0, resources: 0, prompts: 0 })

  for (const tool of info.tools) {
    for (const s of tool.scopes) ensureEntry(s).tools += 1
  }
  for (const res of info.resources) {
    for (const s of res.scopes) ensureEntry(s).resources += 1
  }
  for (const prompt of info.prompts) {
    for (const s of prompt.scopes) ensureEntry(s).prompts += 1
  }

  return (
    <PermissionsPanel
      connections={connections}
      scopeUsage={scopeUsage}
      totalTools={info.counts.tools}
    />
  )
}
