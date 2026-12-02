import type { Metadata } from "next"
import { HighlightsView } from "@/features/workspace/components/highlights-view"
import { requireWorkspacePageAccess } from "@/features/workspace/services/workspace-page-guard"
import {
  mapHighlightRow,
  mapNotebookRow,
  resolveArticleMetaMap,
} from "@/features/workspace/services/workspace.server"
import { createSupabaseServerClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Highlights",
}

export default async function WorkspaceHighlightsPage() {
  const { userId } = await requireWorkspacePageAccess("/workspace/highlights")
  const supabase = await createSupabaseServerClient()

  const [hlRes, nbRes] = await Promise.all([
    supabase
      .from("article_highlights")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(250),
    supabase
      .from("notebooks")
      .select("*")
      .eq("user_id", userId)
      .is("deleted_at", null)
      .order("sort_order", { ascending: true }),
  ])

  return (
    <HighlightsView
      initialHighlights={(hlRes.data ?? []).map(mapHighlightRow)}
      articleTitles={resolveArticleMetaMap()}
      notebooks={(nbRes.data ?? []).map(mapNotebookRow)}
    />
  )
}
