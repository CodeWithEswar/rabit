import type { Metadata } from "next"
import { LearningOverviewView } from "@/features/learning/components/learning-overview-view"
import { getLearningProgressionSummary } from "@/features/learning/services/progression.server"
import { requireWorkspacePageAccess } from "@/features/workspace/services/workspace-page-guard"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Learning & Roadmaps",
}

export default async function LearningOverviewPage() {
  const { userId, displayName } = await requireWorkspacePageAccess("/learning")
  const data = await getLearningProgressionSummary(userId)
  return <LearningOverviewView data={data} displayName={displayName} />
}
