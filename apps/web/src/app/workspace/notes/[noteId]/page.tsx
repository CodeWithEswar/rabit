import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { NoteEditorView } from "@/features/workspace/components/note-editor-view"
import { parseUuidParam } from "@/features/workspace/services/api-helpers"
import { requireWorkspacePageAccess } from "@/features/workspace/services/workspace-page-guard"
import {
  getNoteDetailServer,
  mapNotebookRow,
  mapWorkspacePreferencesRow,
} from "@/features/workspace/services/workspace.server"
import { createSupabaseServerClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Note editor",
}

export default async function WorkspaceNotePage({
  params,
}: {
  params: Promise<{ noteId: string }>
}) {
  const noteId = parseUuidParam((await params).noteId)
  if (!noteId) notFound()

  const { userId } = await requireWorkspacePageAccess(`/workspace/notes/${noteId}`)
  const detail = await getNoteDetailServer(userId, noteId)
  if (!detail) notFound()

  const supabase = await createSupabaseServerClient()
  const [nbRes, prefRes] = await Promise.all([
    supabase
      .from("notebooks")
      .select("*")
      .eq("user_id", userId)
      .is("deleted_at", null)
      .order("sort_order", { ascending: true }),
    supabase
      .from("workspace_preferences")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle(),
  ])

  const prefs = mapWorkspacePreferencesRow(userId, prefRes.data ?? null)

  return (
    <NoteEditorView
      userId={userId}
      initialDetail={detail}
      notebooks={(nbRes.data ?? []).map(mapNotebookRow)}
      initialMode={prefs.editorMode}
    />
  )
}
