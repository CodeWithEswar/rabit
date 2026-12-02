import { isMfaGateState } from "@rabit/auth"
import type { McpClientId } from "@rabit/mcp-core/contracts"
import type { Metadata } from "next"
import { getServerIdentityContext } from "@/features/identity/identity.server"
import { ClientSetupPanel } from "@/features/mcp/components/client-setup-panel"
import { resolveConfiguredMcpEndpoint } from "@/features/mcp/mcp.server"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "MCP Setup Guides",
  description:
    "Connect Claude, Cursor, VS Code, ChatGPT, Antigravity, or custom MCP clients to Rabit.",
}

const allowedClients = new Set<McpClientId>([
  "claude",
  "cursor",
  "vscode",
  "chatgpt",
  "antigravity",
  "custom",
])

export default async function McpSetupPage({
  searchParams,
}: {
  searchParams: Promise<{ client?: string }>
}) {
  const [{ client }, identity] = await Promise.all([
    searchParams,
    getServerIdentityContext(),
  ])
  const { endpoint, isLocalDevelopment } = resolveConfiguredMcpEndpoint()
  const authenticated = Boolean(
    identity.user &&
    identity.state !== "session_expired" &&
    !isMfaGateState(identity.state),
  )

  const initialClientId =
    client && allowedClients.has(client as McpClientId)
      ? (client as McpClientId)
      : undefined

  return (
    <ClientSetupPanel
      authenticated={authenticated}
      endpoint={endpoint}
      isLocalDevelopment={isLocalDevelopment}
      initialClientId={initialClientId}
    />
  )
}
