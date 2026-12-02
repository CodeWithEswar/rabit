import type { Metadata } from "next"
import { BookmarksView } from "@/features/workspace/components/bookmarks-view"
import { requireWorkspacePageAccess } from "@/features/workspace/services/workspace-page-guard"
import {
  mapBookmarkRow,
  mapCollectionRow,
  mapNotebookRow,
} from "@/features/workspace/services/workspace.server"
import { createSupabaseServerClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Bookmarks",
}

export default async function WorkspaceBookmarksPage() {
  const { userId } = await requireWorkspacePageAccess("/workspace/bookmarks")
  const supabase = await createSupabaseServerClient()

  const [bmRes, colRes, nbRes] = await Promise.all([
    supabase
      .from("bookmarks")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(250),
    supabase
      .from("collections")
      .select("*")
      .eq("user_id", userId)
      .is("deleted_at", null)
      .is("archived_at", null)
      .order("is_pinned", { ascending: false }),
    supabase
      .from("notebooks")
      .select("*")
      .eq("user_id", userId)
      .is("deleted_at", null)
      .order("sort_order", { ascending: true }),
  ])

  return (
    <BookmarksView
      initialBookmarks={(bmRes.data ?? []).map(mapBookmarkRow)}
      collections={(colRes.data ?? []).map((c) => mapCollectionRow(c))}
      notebooks={(nbRes.data ?? []).map(mapNotebookRow)}
    />
  )
}
