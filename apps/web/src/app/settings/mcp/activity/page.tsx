import type { Metadata } from "next"
import { ActivityPanel } from "@/features/mcp/components/activity-panel"
import {
  getMcpPreferences,
  getMcpUsageSummary,
  queryMcpActivity,
  requireMcpConsoleIdentity,
} from "@/features/mcp/mcp.server"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "MCP Activity",
  description: "Inspect recorded MCP requests, latency, and usage analytics.",
}

export default async function McpActivityPage() {
  const identity = await requireMcpConsoleIdentity("/settings/mcp/activity")
  const userId = identity.user!.id

  const preferences = await getMcpPreferences(userId)
  const [{ events, totalCount }, usage] = await Promise.all([
    queryMcpActivity(userId, {
      days: preferences.defaultActivityDays,
      limit: 25,
      offset: 0,
    }),
    getMcpUsageSummary(userId, preferences.defaultActivityDays),
  ])

  return (
    <ActivityPanel
      userId={userId}
      defaultDays={preferences.defaultActivityDays}
      initialData={{ events, totalCount, usage }}
    />
  )
}
