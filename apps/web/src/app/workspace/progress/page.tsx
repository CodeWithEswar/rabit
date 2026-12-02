import { computeSubjectProgressSummaries } from "@rabit/workspace"
import type { Metadata } from "next"
import { LearningProgressView } from "@/features/workspace/components/history-progress-view"
import { requireWorkspacePageAccess } from "@/features/workspace/services/workspace-page-guard"
import {
  getEligibleArticlesCatalog,
  mapNotebookRow,
  mapProgressRow,
  resolveArticleMetaMap,
} from "@/features/workspace/services/workspace.server"
import { createSupabaseServerClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Learning progress",
}

export default async function WorkspaceProgressPage() {
  const { userId } = await requireWorkspacePageAccess("/workspace/progress")
  const supabase = await createSupabaseServerClient()

  const [progRes, nbRes] = await Promise.all([
    supabase
      .from("learning_progress")
      .select("*")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false }),
    supabase
      .from("notebooks")
      .select("*")
      .eq("user_id", userId)
      .is("deleted_at", null)
      .order("sort_order", { ascending: true }),
  ])

  const progressRecords = (progRes.data ?? []).map(mapProgressRow)
  const eligibleArticles = getEligibleArticlesCatalog()
  const subjectProgress = computeSubjectProgressSummaries(
    eligibleArticles,
    progressRecords,
  )

  return (
    <LearningProgressView
      subjectProgress={subjectProgress}
      progressRecords={progressRecords}
      articleTitles={resolveArticleMetaMap()}
      notebooks={(nbRes.data ?? []).map(mapNotebookRow)}
    />
  )
}
