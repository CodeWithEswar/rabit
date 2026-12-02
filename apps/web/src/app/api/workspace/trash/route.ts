import {
  mapFolderRow,
  mapNotebookRow,
  mapNoteSummaryRow,
  noStoreJson,
  requireWorkspaceApiAuth,
} from "@/features/workspace/services/workspace.server"
import { postgresErrorResponse } from "@/features/workspace/services/api-helpers"
import { createSupabaseServerClient } from "@/lib/supabase/server"

export async function GET() {
  const auth = await requireWorkspaceApiAuth("ws:trash:list", 60)
  if (!auth.ok) return auth.response

  const supabase = await createSupabaseServerClient()
  const [nbRes, folderRes, noteRes] = await Promise.all([
    supabase
      .from("notebooks")
      .select("*")
      .eq("user_id", auth.userId)
      .not("deleted_at", "is", null)
      .order("deleted_at", { ascending: false }),
    supabase
      .from("notebook_folders")
      .select("*")
      .eq("user_id", auth.userId)
      .not("deleted_at", "is", null)
      .order("deleted_at", { ascending: false }),
    supabase
      .from("notes")
      .select(
        "id, user_id, notebook_id, folder_id, title, body_markdown, tags, revision, is_favorite, archived_at, deleted_at, created_at, updated_at",
      )
      .eq("user_id", auth.userId)
      .not("deleted_at", "is", null)
      .order("deleted_at", { ascending: false })
      .limit(100),
  ])

  const firstErr = nbRes.error ?? folderRes.error ?? noteRes.error
  if (firstErr) return postgresErrorResponse(firstErr)

  return noStoreJson({
    notebooks: (nbRes.data ?? []).map(mapNotebookRow),
    folders: (folderRes.data ?? []).map(mapFolderRow),
    notes: (noteRes.data ?? []).map(mapNoteSummaryRow),
  })
}
