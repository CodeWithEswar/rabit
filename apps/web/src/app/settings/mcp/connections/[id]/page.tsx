import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { ConnectionDetailPanel } from "@/features/mcp/components/connection-detail-panel"
import {
  getAuthorizedConnectionDetail,
  requireMcpConsoleIdentity,
} from "@/features/mcp/mcp.server"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "MCP Connection Details",
  description:
    "Inspect OAuth client metadata, granted scopes, and revoke access.",
}

export default async function McpConnectionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const identity = await requireMcpConsoleIdentity(
    `/settings/mcp/connections/${encodeURIComponent(id)}`,
  )
  const userId = identity.user!.id
  const detail = await getAuthorizedConnectionDetail(
    userId,
    decodeURIComponent(id),
  )

  if (!detail) {
    notFound()
  }

  return (
    <ConnectionDetailPanel
      userId={userId}
      factors={identity.factors}
      detail={detail}
    />
  )
}
