import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { RoadmapDetailView } from "@/features/learning/components/roadmap-detail-view"
import { getLearningProgressionSummary } from "@/features/learning/services/progression.server"
import { requireWorkspacePageAccess } from "@/features/workspace/services/workspace-page-guard"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Roadmap workspace",
}

export default async function LearningRoadmapDetailPage({
  params,
}: {
  params: Promise<{ roadmapId: string }>
}) {
  const { roadmapId } = await params
  const { userId } = await requireWorkspacePageAccess(
    `/learning/roadmaps/${roadmapId}`,
  )
  const data = await getLearningProgressionSummary(userId)
  const card = data.roadmaps.find((r) => r.roadmap.id === roadmapId)
  if (!card) notFound()

  return (
    <RoadmapDetailView
      card={card}
      allRoadmaps={data.roadmaps}
      dueRevisionsCount={data.revisions.dueCount + data.revisions.overdueCount}
    />
  )
}
