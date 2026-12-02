import type { AnalyticsRange } from "@rabit/progression"
import { getLearningProgressionSummary } from "@/features/learning/services/progression.server"
import {
  noStoreJson,
  requireWorkspaceApiAuth,
} from "@/features/workspace/services/workspace.server"

export async function GET(request: Request) {
  const auth = await requireWorkspaceApiAuth("learning:summary", 120)
  if (!auth.ok) return auth.response

  const { searchParams } = new URL(request.url)
  const rawRange = searchParams.get("range")
  const analyticsRange: AnalyticsRange =
    rawRange === "7d" || rawRange === "90d" || rawRange === "all"
      ? rawRange
      : "30d"

  const summary = await getLearningProgressionSummary(auth.userId, {
    analyticsRange,
  })
  return noStoreJson(summary)
}
