import type { Metadata } from "next"
import { StudyTimerView } from "@/features/workspace/components/study-timer-view"
import { requireWorkspacePageAccess } from "@/features/workspace/services/workspace-page-guard"
import {
  mapNotebookRow,
  mapStudySessionRow,
  resolveArticleMetaMap,
} from "@/features/workspace/services/workspace.server"
import { createSupabaseServerClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Study sessions",
}

export default async function WorkspaceStudyPage({
  searchParams,
}: {
  searchParams: Promise<{ articleKey?: string; subjectKey?: string }>
}) {
  const { userId } = await requireWorkspacePageAccess("/workspace/study")
  const sp = await searchParams
  const supabase = await createSupabaseServerClient()

  const [sessRes, nbRes] = await Promise.all([
    supabase
      .from("study_sessions")
      .select("*")
      .eq("user_id", userId)
      .order("started_at", { ascending: false })
      .limit(100),
    supabase
      .from("notebooks")
      .select("*")
      .eq("user_id", userId)
      .is("deleted_at", null)
      .order("sort_order", { ascending: true }),
  ])

  const sessions = (sessRes.data ?? []).map(mapStudySessionRow)
  const activeSession =
    sessions.find((s) => s.status === "active" || s.status === "paused") ?? null

  return (
    <StudyTimerView
      initialActiveSession={activeSession}
      initialSessions={sessions}
      notebooks={(nbRes.data ?? []).map(mapNotebookRow)}
      articleTitles={resolveArticleMetaMap()}
      defaultArticleKey={sp.articleKey ?? null}
      defaultSubjectKey={sp.subjectKey ?? null}
    />
  )
}
