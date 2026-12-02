import type { Metadata } from "next"
import { notFound } from "next/navigation"
import {
  CollectionDetailView,
  type CollectionCandidateItem,
} from "@/features/workspace/components/collections-view"
import { parseUuidParam } from "@/features/workspace/services/api-helpers"
import { requireWorkspacePageAccess } from "@/features/workspace/services/workspace-page-guard"
import {
  getEligibleArticlesCatalog,
  mapCollectionItemRow,
  mapCollectionRow,
  mapNotebookRow,
} from "@/features/workspace/services/workspace.server"
import { createSupabaseServerClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Collection",
}

export default async function WorkspaceCollectionDetailPage({
  params,
}: {
  params: Promise<{ collectionId: string }>
}) {
  const collectionId = parseUuidParam((await params).collectionId)
  if (!collectionId) notFound()

  const { userId } = await requireWorkspacePageAccess(
    `/workspace/collections/${collectionId}`,
  )
  const supabase = await createSupabaseServerClient()

  const [colRes, itemsRes, nbRes, notesRes, bookmarksRes] = await Promise.all([
    supabase
      .from("collections")
      .select("*")
      .eq("id", collectionId)
      .eq("user_id", userId)
      .is("deleted_at", null)
      .maybeSingle(),
    supabase
      .from("collection_items")
      .select("*")
      .eq("collection_id", collectionId)
      .eq("user_id", userId)
      .order("sort_order", { ascending: true }),
    supabase
      .from("notebooks")
      .select("*")
      .eq("user_id", userId)
      .is("deleted_at", null)
      .order("sort_order", { ascending: true }),
    supabase
      .from("notes")
      .select("id, title, tags")
      .eq("user_id", userId)
      .is("deleted_at", null)
      .order("updated_at", { ascending: false })
      .limit(60),
    supabase
      .from("bookmarks")
      .select("id, target_key, title, subtitle, href")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(60),
  ])

  if (!colRes.data) notFound()

  const items = (itemsRes.data ?? []).map(mapCollectionItemRow)

  const candidateItems: CollectionCandidateItem[] = [
    ...getEligibleArticlesCatalog().map((a) => ({
      itemType: "article" as const,
      itemKey: a.articleKey,
      title: a.title,
      subtitle: a.subjectTitle,
      href: a.href,
    })),
    ...(notesRes.data ?? []).map((n) => ({
      itemType: "note" as const,
      itemKey: n.id,
      title: n.title,
      subtitle:
        n.tags && n.tags.length > 0
          ? `Note · ${n.tags.slice(0, 2).join(", ")}`
          : "Markdown note",
      href: `/workspace/notes/${n.id}`,
    })),
    ...(bookmarksRes.data ?? []).map((b) => ({
      itemType: "bookmark" as const,
      itemKey: b.target_key,
      title: b.title,
      subtitle: b.subtitle || "Saved bookmark",
      href: b.href,
    })),
  ]

  return (
    <CollectionDetailView
      initialCollection={mapCollectionRow(colRes.data, items.length)}
      initialItems={items}
      notebooks={(nbRes.data ?? []).map(mapNotebookRow)}
      candidateItems={candidateItems}
    />
  )
}
