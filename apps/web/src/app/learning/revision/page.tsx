import type { Metadata } from "next"
import { RevisionWorkspaceView } from "@/features/learning/components/revision-workspace-view"
import { getLearningProgressionSummary } from "@/features/learning/services/progression.server"
import { requireWorkspacePageAccess } from "@/features/workspace/services/workspace-page-guard"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Spaced revision",
}

export default async function LearningRevisionPage() {
  const { userId } = await requireWorkspacePageAccess("/learning/revision")
  const data = await getLearningProgressionSummary(userId)
  return <RevisionWorkspaceView data={data} />
}
