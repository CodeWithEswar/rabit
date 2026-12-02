import type { Metadata } from "next"
import { ReadingHistoryView } from "@/features/workspace/components/history-progress-view"
import { requireWorkspacePageAccess } from "@/features/workspace/services/workspace-page-guard"
import {
  mapHistoryRow,
  mapNotebookRow,
  mapWorkspacePreferencesRow,
  resolveArticleMetaMap,
} from "@/features/workspace/services/workspace.server"
import { createSupabaseServerClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Reading history",
}

export default async function WorkspaceHistoryPage() {
  const { userId } = await requireWorkspacePageAccess("/workspace/history")
  const supabase = await createSupabaseServerClient()

  const [histRes, prefRes, nbRes] = await Promise.all([
    supabase
      .from("reading_history")
      .select("*")
      .eq("user_id", userId)
      .order("last_visited_at", { ascending: false })
      .limit(200),
    supabase
      .from("workspace_preferences")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle(),
    supabase
      .from("notebooks")
      .select("*")
      .eq("user_id", userId)
      .is("deleted_at", null)
      .order("sort_order", { ascending: true }),
  ])

  return (
    <ReadingHistoryView
      initialHistory={(histRes.data ?? []).map(mapHistoryRow)}
      initialPreferences={mapWorkspacePreferencesRow(userId, prefRes.data ?? null)}
      articleTitles={resolveArticleMetaMap()}
      notebooks={(nbRes.data ?? []).map(mapNotebookRow)}
    />
  )
}
