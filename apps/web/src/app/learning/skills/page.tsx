import type { Metadata } from "next"
import { SkillsTreeView } from "@/features/learning/components/skills-tree-view"
import { getLearningProgressionSummary } from "@/features/learning/services/progression.server"
import { requireWorkspacePageAccess } from "@/features/workspace/services/workspace-page-guard"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Skill tree & analysis",
}

export default async function LearningSkillsPage() {
  const { userId } = await requireWorkspacePageAccess("/learning/skills")
  const data = await getLearningProgressionSummary(userId)
  return <SkillsTreeView data={data} />
}
