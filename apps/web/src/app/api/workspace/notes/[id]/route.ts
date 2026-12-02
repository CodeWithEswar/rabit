import type { Database } from "@rabit/database"
import { appError } from "@rabit/foundation/contracts"
import {
  noteMetaUpdateSchema,
  noteSaveSchema,
  sanitizeNoteMarkdownInput,
} from "@rabit/workspace"
import { z } from "zod"
import {
  parseJsonBody,
  parseUuidParam,
  postgresErrorResponse,
  workspaceApiError,
} from "@/features/workspace/services/api-helpers"
import {
  emitWorkspaceDomainEvent,
  getNoteDetailServer,
  mapNoteRow,
  noStoreJson,
  requireWorkspaceApiAuth,
  resolveNoteLinksPayload,
} from "@/features/workspace/services/workspace.server"
import { createSupabaseServerClient } from "@/lib/supabase/server"

const notePatchSchema = noteMetaUpdateSchema.and(
  z.object({ restore: z.boolean().optional() }),
)

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireWorkspaceApiAuth("ws:notes:read", 120)
  if (!auth.ok) return auth.response

  const id = parseUuidParam((await context.params).id)
  if (!id) return noStoreJson({ error: appError("VALIDATION_ERROR") }, 400)

  const detail = await getNoteDetailServer(auth.userId, id)
  if (!detail) return noStoreJson({ error: appError("NOT_FOUND") }, 404)
  return noStoreJson(detail)
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireWorkspaceApiAuth("ws:notes:save", 120)
  if (!auth.ok) return auth.response

  const id = parseUuidParam((await context.params).id)
  if (!id) return noStoreJson({ error: appError("VALIDATION_ERROR") }, 400)

  const parsed = await parseJsonBody(request, noteSaveSchema)
  if (!parsed.ok) return parsed.response

  const cleanBody = sanitizeNoteMarkdownInput(parsed.data.bodyMarkdown)
  const links = await resolveNoteLinksPayload(auth.userId, cleanBody)

  const supabase = await createSupabaseServerClient()
  const { data: savedRows, error } = await supabase.rpc(
    "workspace_save_note",
    {
      p_note_id: id,
      p_expected_revision: parsed.data.expectedRevision,
      p_title: parsed.data.title,
      p_body_markdown: cleanBody,
      p_tags: parsed.data.tags ?? undefined,
      p_source: parsed.data.source,
      p_change_summary: parsed.data.changeSummary,
      p_links: links,
    },
  )

  if (error) {
    if (error.message?.includes("CONFLICT:")) {
      const latest = await getNoteDetailServer(auth.userId, id)
      return noStoreJson(
        {
          error: workspaceApiError(
            "CONFLICT",
            "A newer version of this note was saved elsewhere. Review changes to resolve the conflict.",
          ),
          latestNote: latest?.note ?? null,
        },
        409,
      )
    }
    if (error.message?.includes("NOT_FOUND:")) {
      return noStoreJson({ error: appError("NOT_FOUND") }, 404)
    }
    return postgresErrorResponse(error)
  }

  const saved = Array.isArray(savedRows) ? savedRows[0] : savedRows
  if (!saved) return noStoreJson({ error: appError("UNKNOWN_ERROR") }, 500)

  await emitWorkspaceDomainEvent(auth.userId, "note.updated", {
    noteId: id,
    revision: saved.revision,
    source: parsed.data.source,
  })

  const detail = await getNoteDetailServer(auth.userId, id)
  return noStoreJson({
    saved: {
      id: saved.id,
      revision: saved.revision,
      updatedAt: saved.updated_at,
    },
    detail,
  })
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireWorkspaceApiAuth("ws:notes:meta", 80)
  if (!auth.ok) return auth.response

  const id = parseUuidParam((await context.params).id)
  if (!id) return noStoreJson({ error: appError("VALIDATION_ERROR") }, 400)

  const parsed = await parseJsonBody(request, notePatchSchema)
  if (!parsed.ok) return parsed.response

  const patch: Database["public"]["Tables"]["notes"]["Update"] = {}
  if (parsed.data.notebookId !== undefined)
    patch.notebook_id = parsed.data.notebookId
  if (parsed.data.folderId !== undefined) patch.folder_id = parsed.data.folderId
  if (parsed.data.isFavorite !== undefined)
    patch.is_favorite = parsed.data.isFavorite
  if (parsed.data.archived !== undefined) {
    patch.archived_at = parsed.data.archived ? new Date().toISOString() : null
  }
  if (parsed.data.restore) patch.deleted_at = null

  const supabase = await createSupabaseServerClient()
  const { data, error } = await supabase
    .from("notes")
    .update(patch)
    .eq("id", id)
    .eq("user_id", auth.userId)
    .select("*")
    .maybeSingle()

  if (error) return postgresErrorResponse(error)
  if (!data) return noStoreJson({ error: appError("NOT_FOUND") }, 404)
  return noStoreJson({ note: mapNoteRow(data) })
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireWorkspaceApiAuth("ws:notes:delete", 40)
  if (!auth.ok) return auth.response

  const id = parseUuidParam((await context.params).id)
  if (!id) return noStoreJson({ error: appError("VALIDATION_ERROR") }, 400)

  const permanent = new URL(request.url).searchParams.get("permanent") === "true"
  const supabase = await createSupabaseServerClient()

  if (permanent) {
    const { data, error } = await supabase
      .from("notes")
      .delete()
      .eq("id", id)
      .eq("user_id", auth.userId)
      .select("id")
      .maybeSingle()
    if (error) return postgresErrorResponse(error)
    if (!data) return noStoreJson({ error: appError("NOT_FOUND") }, 404)

    await emitWorkspaceDomainEvent(auth.userId, "note.deleted", {
      noteId: id,
      permanent: true,
    })
    return noStoreJson({ deletedId: id, permanent: true })
  }

  const { data, error } = await supabase
    .from("notes")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", auth.userId)
    .is("deleted_at", null)
    .select("*")
    .maybeSingle()

  if (error) return postgresErrorResponse(error)
  if (!data) return noStoreJson({ error: appError("NOT_FOUND") }, 404)

  await emitWorkspaceDomainEvent(auth.userId, "note.deleted", {
    noteId: id,
    permanent: false,
  })
  return noStoreJson({ note: mapNoteRow(data), permanent: false })
}
