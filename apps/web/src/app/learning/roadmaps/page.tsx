import type { Metadata } from "next"
import { RoadmapsCatalogView } from "@/features/learning/components/roadmaps-catalog-view"
import { getLearningProgressionSummary } from "@/features/learning/services/progression.server"
import { requireWorkspacePageAccess } from "@/features/workspace/services/workspace-page-guard"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Learning roadmaps",
}

export default async function LearningRoadmapsPage() {
  const { userId } = await requireWorkspacePageAccess("/learning/roadmaps")
  const data = await getLearningProgressionSummary(userId)
  return (
    <RoadmapsCatalogView
      roadmaps={data.roadmaps}
      dueRevisionsCount={data.revisions.dueCount + data.revisions.overdueCount}
    />
  )
}
