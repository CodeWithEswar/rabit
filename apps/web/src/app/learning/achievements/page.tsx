import type { Metadata } from "next"
import { AchievementsGalleryView } from "@/features/learning/components/achievements-gallery-view"
import { getLearningProgressionSummary } from "@/features/learning/services/progression.server"
import { requireWorkspacePageAccess } from "@/features/workspace/services/workspace-page-guard"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Achievement badges",
}

export default async function LearningAchievementsPage() {
  const { userId } = await requireWorkspacePageAccess("/learning/achievements")
  const data = await getLearningProgressionSummary(userId)
  return <AchievementsGalleryView data={data} />
}
