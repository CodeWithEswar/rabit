import { isMfaGateState } from "@rabit/auth"
import { mcpClientCatalog } from "@rabit/mcp-core/contracts"
import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { getServerIdentityContext } from "@/features/identity/identity.server"
import { ClientSetupDetailPanel } from "@/features/mcp/components/client-setup-panel"
import { resolveConfiguredMcpEndpoint } from "@/features/mcp/mcp.server"

export const dynamic = "force-dynamic"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ clientId: string }>
}): Promise<Metadata> {
  const { clientId } = await params
  const guide = mcpClientCatalog.find((entry) => entry.id === clientId)
  if (!guide) {
    return { title: "MCP Client Setup" }
  }
  return {
    title: `${guide.name} · MCP Setup`,
    description: guide.summary,
  }
}

export default async function McpClientSetupPage({
  params,
}: {
  params: Promise<{ clientId: string }>
}) {
  const { clientId } = await params
  const guide = mcpClientCatalog.find((entry) => entry.id === clientId)
  if (!guide) {
    notFound()
  }

  const identity = await getServerIdentityContext()
  const { endpoint, isLocalDevelopment } = resolveConfiguredMcpEndpoint()
  const authenticated = Boolean(
    identity.user &&
    identity.state !== "session_expired" &&
    !isMfaGateState(identity.state),
  )

  return (
    <ClientSetupDetailPanel
      client={guide}
      authenticated={authenticated}
      endpoint={endpoint}
      isLocalDevelopment={isLocalDevelopment}
    />
  )
}
