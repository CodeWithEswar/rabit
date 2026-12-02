import type { Metadata } from "next"
import { StreaksView } from "@/features/learning/components/streaks-view"
import { getLearningProgressionSummary } from "@/features/learning/services/progression.server"
import { requireWorkspacePageAccess } from "@/features/workspace/services/workspace-page-guard"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Study streaks & consistency",
}

export default async function LearningStreaksPage() {
  const { userId } = await requireWorkspacePageAccess("/learning/streaks")
  const data = await getLearningProgressionSummary(userId)
  return <StreaksView data={data} />
}
