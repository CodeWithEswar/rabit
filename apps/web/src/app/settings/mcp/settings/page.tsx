import type { Metadata } from "next"
import { McpSettingsPanel } from "@/features/mcp/components/mcp-settings-panel"
import {
  getMcpPreferences,
  requireMcpConsoleIdentity,
} from "@/features/mcp/mcp.server"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "MCP Settings",
  description:
    "Configure Rabit MCP Console presentation and telemetry defaults.",
}

export default async function McpPreferencesPage() {
  const identity = await requireMcpConsoleIdentity("/settings/mcp/settings")
  const userId = identity.user!.id
  const preferences = await getMcpPreferences(userId)

  return <McpSettingsPanel initialPreferences={preferences} />
}
