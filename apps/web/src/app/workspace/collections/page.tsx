import type { Metadata } from "next"
import { CollectionsListView } from "@/features/workspace/components/collections-view"
import { requireWorkspacePageAccess } from "@/features/workspace/services/workspace-page-guard"
import {
  mapCollectionRow,
  mapNotebookRow,
} from "@/features/workspace/services/workspace.server"
import { createSupabaseServerClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Collections",
}

export default async function WorkspaceCollectionsPage() {
  const { userId } = await requireWorkspacePageAccess("/workspace/collections")
  const supabase = await createSupabaseServerClient()

  const [colRes, nbRes] = await Promise.all([
    supabase
      .from("collections")
      .select("*, collection_items(count)")
      .eq("user_id", userId)
      .is("deleted_at", null)
      .order("is_pinned", { ascending: false })
      .order("updated_at", { ascending: false }),
    supabase
      .from("notebooks")
      .select("*")
      .eq("user_id", userId)
      .is("deleted_at", null)
      .order("sort_order", { ascending: true }),
  ])

  const collections = (colRes.data ?? []).map((c) =>
    mapCollectionRow(
      c,
      Array.isArray(c.collection_items)
        ? (c.collection_items[0]?.count ?? 0)
        : 0,
    ),
  )

  return (
    <CollectionsListView
      initialCollections={collections}
      notebooks={(nbRes.data ?? []).map(mapNotebookRow)}
    />
  )
}
