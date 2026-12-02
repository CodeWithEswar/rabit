import type { Metadata } from "next"
import { TrashView } from "@/features/workspace/components/trash-view"
import { requireWorkspacePageAccess } from "@/features/workspace/services/workspace-page-guard"
import {
  mapFolderRow,
  mapNotebookRow,
  mapNoteSummaryRow,
} from "@/features/workspace/services/workspace.server"
import { createSupabaseServerClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Trash",
}

export default async function WorkspaceTrashPage() {
  const { userId } = await requireWorkspacePageAccess("/workspace/trash")
  const supabase = await createSupabaseServerClient()

  const [delNbRes, delFolderRes, delNoteRes, activeNbRes] = await Promise.all([
    supabase
      .from("notebooks")
      .select("*")
      .eq("user_id", userId)
      .not("deleted_at", "is", null)
      .order("deleted_at", { ascending: false }),
    supabase
      .from("notebook_folders")
      .select("*")
      .eq("user_id", userId)
      .not("deleted_at", "is", null)
      .order("deleted_at", { ascending: false }),
    supabase
      .from("notes")
      .select(
        "id, user_id, notebook_id, folder_id, title, body_markdown, tags, revision, is_favorite, archived_at, deleted_at, created_at, updated_at",
      )
      .eq("user_id", userId)
      .not("deleted_at", "is", null)
      .order("deleted_at", { ascending: false })
      .limit(100),
    supabase
      .from("notebooks")
      .select("*")
      .eq("user_id", userId)
      .is("deleted_at", null)
      .order("sort_order", { ascending: true }),
  ])

  return (
    <TrashView
      initialNotebooks={(delNbRes.data ?? []).map(mapNotebookRow)}
      initialFolders={(delFolderRes.data ?? []).map(mapFolderRow)}
      initialNotes={(delNoteRes.data ?? []).map(mapNoteSummaryRow)}
      activeNotebooks={(activeNbRes.data ?? []).map(mapNotebookRow)}
    />
  )
}
