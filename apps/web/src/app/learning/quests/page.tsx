import type { Metadata } from "next"
import { ObjectivesView } from "@/features/learning/components/objectives-view"
import { getLearningProgressionSummary } from "@/features/learning/services/progression.server"
import { requireWorkspacePageAccess } from "@/features/workspace/services/workspace-page-guard"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Learning objectives",
}

export default async function LearningObjectivesPage() {
  const { userId } = await requireWorkspacePageAccess("/learning/quests")
  const data = await getLearningProgressionSummary(userId)
  return <ObjectivesView data={data} />
}
