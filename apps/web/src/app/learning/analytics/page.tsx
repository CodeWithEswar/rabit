import type { Metadata } from "next"
import { ProgressionAnalyticsView } from "@/features/learning/components/analytics-view"
import { getLearningProgressionSummary } from "@/features/learning/services/progression.server"
import { requireWorkspacePageAccess } from "@/features/workspace/services/workspace-page-guard"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Progression analytics",
}

export default async function LearningAnalyticsPage() {
  const { userId } = await requireWorkspacePageAccess("/learning/analytics")
  const data = await getLearningProgressionSummary(userId, { analyticsRange: "30d" })
  return <ProgressionAnalyticsView initialData={data} />
}
