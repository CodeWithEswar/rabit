import { appError } from "@rabit/foundation/contracts"
import { z } from "zod"
import {
  parseJsonBody,
  parseUuidParam,
  postgresErrorResponse,
} from "@/features/workspace/services/api-helpers"
import {
  emitWorkspaceDomainEvent,
  getNoteDetailServer,
  noStoreJson,
  requireWorkspaceApiAuth,
} from "@/features/workspace/services/workspace.server"
import { createSupabaseServerClient } from "@/lib/supabase/server"

const restoreSchema = z.object({
  revisionId: z.string().uuid(),
})

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireWorkspaceApiAuth("ws:notes:restore", 40)
  if (!auth.ok) return auth.response

  const id = parseUuidParam((await context.params).id)
  if (!id) return noStoreJson({ error: appError("VALIDATION_ERROR") }, 400)

  const parsed = await parseJsonBody(request, restoreSchema)
  if (!parsed.ok) return parsed.response

  const supabase = await createSupabaseServerClient()
  const { error } = await supabase.rpc("workspace_restore_note_revision", {
    p_note_id: id,
    p_revision_id: parsed.data.revisionId,
  })

  if (error) {
    if (error.message?.includes("NOT_FOUND:")) {
      return noStoreJson({ error: appError("NOT_FOUND") }, 404)
    }
    return postgresErrorResponse(error)
  }

  await emitWorkspaceDomainEvent(auth.userId, "note.updated", {
    noteId: id,
    restoredRevisionId: parsed.data.revisionId,
  })

  const detail = await getNoteDetailServer(auth.userId, id)
  return noStoreJson({ detail })
}
