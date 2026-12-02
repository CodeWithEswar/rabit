import type { Database } from "@rabit/database"
import { appError } from "@rabit/foundation/contracts"
import { highlightUpdateSchema } from "@rabit/workspace"
import {
  parseJsonBody,
  parseUuidParam,
  postgresErrorResponse,
} from "@/features/workspace/services/api-helpers"
import {
  mapHighlightRow,
  noStoreJson,
  requireWorkspaceApiAuth,
} from "@/features/workspace/services/workspace.server"
import { createSupabaseServerClient } from "@/lib/supabase/server"

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireWorkspaceApiAuth("ws:highlights:update", 80)
  if (!auth.ok) return auth.response

  const id = parseUuidParam((await context.params).id)
  if (!id) return noStoreJson({ error: appError("VALIDATION_ERROR") }, 400)

  const parsed = await parseJsonBody(request, highlightUpdateSchema)
  if (!parsed.ok) return parsed.response

  const patch: Database["public"]["Tables"]["article_highlights"]["Update"] = {}
  if (parsed.data.categoryKey !== undefined)
    patch.category_key = parsed.data.categoryKey
  if (parsed.data.annotation !== undefined)
    patch.annotation = parsed.data.annotation
  if (parsed.data.linkedNoteId !== undefined)
    patch.linked_note_id = parsed.data.linkedNoteId
  if (parsed.data.anchor !== undefined) {
    patch.anchor = parsed.data.anchor
    patch.anchor_version = parsed.data.anchor.version
    patch.heading_key = parsed.data.anchor.headingKey
  }

  const supabase = await createSupabaseServerClient()
  const { data, error } = await supabase
    .from("article_highlights")
    .update(patch)
    .eq("id", id)
    .eq("user_id", auth.userId)
    .select("*")
    .maybeSingle()

  if (error) return postgresErrorResponse(error)
  if (!data) return noStoreJson({ error: appError("NOT_FOUND") }, 404)
  return noStoreJson({ highlight: mapHighlightRow(data) })
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireWorkspaceApiAuth("ws:highlights:delete", 60)
  if (!auth.ok) return auth.response

  const id = parseUuidParam((await context.params).id)
  if (!id) return noStoreJson({ error: appError("VALIDATION_ERROR") }, 400)

  const supabase = await createSupabaseServerClient()
  const { data, error } = await supabase
    .from("article_highlights")
    .delete()
    .eq("id", id)
    .eq("user_id", auth.userId)
    .select("id")
    .maybeSingle()

  if (error) return postgresErrorResponse(error)
  if (!data) return noStoreJson({ error: appError("NOT_FOUND") }, 404)
  return noStoreJson({ deletedId: id })
}
