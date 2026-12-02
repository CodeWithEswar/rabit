import type { HeatmapRange } from "@rabit/workspace"
import {
  getWorkspaceSummaryServer,
  noStoreJson,
  requireWorkspaceApiAuth,
} from "@/features/workspace/services/workspace.server"

const allowedRanges: readonly HeatmapRange[] = ["12w", "6m", "12m"]

export async function GET(request: Request) {
  const auth = await requireWorkspaceApiAuth("ws:summary", 120)
  if (!auth.ok) return auth.response

  const rawRange = new URL(request.url).searchParams.get("range")
  const range: HeatmapRange = allowedRanges.includes(rawRange as HeatmapRange)
    ? (rawRange as HeatmapRange)
    : "12w"

  const summary = await getWorkspaceSummaryServer(auth.userId, range)
  return noStoreJson({ summary })
}
