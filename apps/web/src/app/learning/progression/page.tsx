import type { Metadata } from "next"
import { ProgressionDetailView } from "@/features/learning/components/progression-detail-view"
import { getLearningProgressionSummary } from "@/features/learning/services/progression.server"
import { requireWorkspacePageAccess } from "@/features/workspace/services/workspace-page-guard"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Developer progression & XP ledger",
}

export default async function LearningProgressionPage() {
  const { userId, identity } = await requireWorkspacePageAccess(
    "/learning/progression",
  )
  const data = await getLearningProgressionSummary(userId)
  return (
    <ProgressionDetailView
      data={data}
      username={identity.profile?.username ?? null}
    />
  )
}
