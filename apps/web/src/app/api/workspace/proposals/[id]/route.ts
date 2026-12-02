import { appError } from "@rabit/foundation/contracts"
import { z } from "zod"
import {
  parseJsonBody,
  parseUuidParam,
  postgresErrorResponse,
  workspaceApiError,
} from "@/features/workspace/services/api-helpers"
import {
  emitWorkspaceDomainEvent,
  mapProposalRow,
  noStoreJson,
  requireWorkspaceApiAuth,
  resolveNoteLinksPayload,
} from "@/features/workspace/services/workspace.server"
import { createSupabaseServerClient } from "@/lib/supabase/server"

const decisionSchema = z.object({
  decision: z.enum(["approve", "reject"]),
})

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireWorkspaceApiAuth("ws:proposals:resolve", 40)
  if (!auth.ok) return auth.response

  const id = parseUuidParam((await context.params).id)
  if (!id) return noStoreJson({ error: appError("VALIDATION_ERROR") }, 400)

  const parsed = await parseJsonBody(request, decisionSchema)
  if (!parsed.ok) return parsed.response

  const supabase = await createSupabaseServerClient()
  const { data: proposal, error: loadError } = await supabase
    .from("workspace_mutation_proposals")
    .select("*")
    .eq("id", id)
    .eq("user_id", auth.userId)
    .maybeSingle()

  if (loadError) return postgresErrorResponse(loadError)
  if (!proposal) return noStoreJson({ error: appError("NOT_FOUND") }, 404)
  if (proposal.status !== "pending") {
    return noStoreJson(
      { error: workspaceApiError("CONFLICT", "Proposal already resolved.") },
      409,
    )
  }

  if (new Date(proposal.expires_at).getTime() < Date.now()) {
    await supabase
      .from("workspace_mutation_proposals")
      .update({ status: "expired", resolved_at: new Date().toISOString() })
      .eq("id", id)
      .eq("user_id", auth.userId)
    return noStoreJson(
      { error: workspaceApiError("CONFLICT", "Proposal expired.") },
      409,
    )
  }

  const now = new Date().toISOString()
  if (parsed.data.decision === "reject") {
    const { data, error } = await supabase
      .from("workspace_mutation_proposals")
      .update({ status: "rejected", resolved_at: now })
      .eq("id", id)
      .eq("user_id", auth.userId)
      .select("*")
      .single()
    if (error || !data) return postgresErrorResponse(error)
    return noStoreJson({ proposal: mapProposalRow(data) })
  }

  const payload = (proposal.payload ?? {}) as Record<string, unknown>

  if (
    proposal.operation === "note.restore_revision" &&
    proposal.resource_id &&
    typeof payload.revisionId === "string"
  ) {
    const { error: rpcError } = await supabase.rpc(
      "workspace_restore_note_revision",
      {
        p_note_id: proposal.resource_id,
        p_revision_id: payload.revisionId,
      },
    )
    if (rpcError) return postgresErrorResponse(rpcError)
    await emitWorkspaceDomainEvent(auth.userId, "note.updated", {
      noteId: proposal.resource_id,
      viaProposal: id,
    })
  } else if (
    proposal.operation === "note.apply_overwrite" &&
    proposal.resource_id &&
    typeof payload.title === "string" &&
    typeof payload.bodyMarkdown === "string"
  ) {
    const expectedRev =
      proposal.expected_revision ??
      (typeof payload.expectedRevision === "number"
        ? payload.expectedRevision
        : 1)
    const links = await resolveNoteLinksPayload(
      auth.userId,
      payload.bodyMarkdown,
    )
    const { error: rpcError } = await supabase.rpc("workspace_save_note", {
      p_note_id: proposal.resource_id,
      p_expected_revision: expectedRev,
      p_title: payload.title,
      p_body_markdown: payload.bodyMarkdown,
      p_tags: Array.isArray(payload.tags)
        ? (payload.tags as string[])
        : undefined,
      p_source: "mcp_approved",
      p_change_summary: proposal.summary,
      p_links: links,
    })
    if (rpcError) return postgresErrorResponse(rpcError)
    await emitWorkspaceDomainEvent(auth.userId, "note.updated", {
      noteId: proposal.resource_id,
      viaProposal: id,
    })
  } else if (
    proposal.operation === "note.delete" &&
    proposal.resource_id
  ) {
    const { error: delError } = await supabase
      .from("notes")
      .update({ deleted_at: now })
      .eq("id", proposal.resource_id)
      .eq("user_id", auth.userId)
    if (delError) return postgresErrorResponse(delError)
    await emitWorkspaceDomainEvent(auth.userId, "note.deleted", {
      noteId: proposal.resource_id,
      viaProposal: id,
    })
  }

  const { data: resolvedRow, error: resError } = await supabase
    .from("workspace_mutation_proposals")
    .update({ status: "approved", resolved_at: now })
    .eq("id", id)
    .eq("user_id", auth.userId)
    .select("*")
    .single()

  if (resError || !resolvedRow) return postgresErrorResponse(resError)
  return noStoreJson({ proposal: mapProposalRow(resolvedRow) })
}
