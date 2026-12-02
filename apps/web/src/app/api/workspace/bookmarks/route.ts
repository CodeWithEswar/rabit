import { appError } from "@rabit/foundation/contracts"
import { bookmarkCreateSchema } from "@rabit/workspace"
import { z } from "zod"
import {
  parseJsonBody,
  postgresErrorResponse,
} from "@/features/workspace/services/api-helpers"
import {
  emitWorkspaceDomainEvent,
  mapBookmarkRow,
  noStoreJson,
  requireWorkspaceApiAuth,
} from "@/features/workspace/services/workspace.server"
import { createSupabaseServerClient } from "@/lib/supabase/server"

const bulkDeleteSchema = z.object({
  ids: z.array(z.string().uuid()).min(1).max(100),
})

export async function GET(request: Request) {
  const auth = await requireWorkspaceApiAuth("ws:bookmarks:list", 120)
  if (!auth.ok) return auth.response

  const { searchParams } = new URL(request.url)
  const targetType = searchParams.get("targetType")
  const subjectKey = searchParams.get("subjectKey")
  const tag = searchParams.get("tag")

  const supabase = await createSupabaseServerClient()
  let query = supabase
    .from("bookmarks")
    .select("*")
    .eq("user_id", auth.userId)
    .order("created_at", { ascending: false })
    .limit(250)

  if (targetType) query = query.eq("target_type", targetType)
  if (subjectKey) query = query.eq("subject_key", subjectKey)
  if (tag) query = query.contains("tags", [tag])

  const { data, error } = await query
  if (error) return postgresErrorResponse(error)
  return noStoreJson({ bookmarks: (data ?? []).map(mapBookmarkRow) })
}

export async function POST(request: Request) {
  const auth = await requireWorkspaceApiAuth("ws:bookmarks:create", 60)
  if (!auth.ok) return auth.response

  const parsed = await parseJsonBody(request, bookmarkCreateSchema)
  if (!parsed.ok) return parsed.response

  const supabase = await createSupabaseServerClient()
  const { data: existing } = await supabase
    .from("bookmarks")
    .select("*")
    .eq("user_id", auth.userId)
    .eq("target_type", parsed.data.targetType)
    .eq("target_key", parsed.data.targetKey)
    .maybeSingle()

  if (existing) {
    return noStoreJson({ bookmark: mapBookmarkRow(existing), existing: true })
  }

  const { data, error } = await supabase
    .from("bookmarks")
    .insert({
      user_id: auth.userId,
      target_type: parsed.data.targetType,
      target_key: parsed.data.targetKey,
      title: parsed.data.title,
      subtitle: parsed.data.subtitle,
      subject_key: parsed.data.subjectKey,
      href: parsed.data.href,
      tags: parsed.data.tags,
    })
    .select("*")
    .single()

  if (error || !data) return postgresErrorResponse(error)

  await emitWorkspaceDomainEvent(auth.userId, "bookmark.added", {
    bookmarkId: data.id,
    targetType: data.target_type,
    targetKey: data.target_key,
  })
  return noStoreJson({ bookmark: mapBookmarkRow(data), existing: false }, 201)
}

export async function DELETE(request: Request) {
  const auth = await requireWorkspaceApiAuth("ws:bookmarks:delete", 60)
  if (!auth.ok) return auth.response

  const { searchParams } = new URL(request.url)
  const singleId = searchParams.get("id")
  const targetType = searchParams.get("targetType")
  const targetKey = searchParams.get("targetKey")

  const supabase = await createSupabaseServerClient()

  if (singleId) {
    const valid = z.string().uuid().safeParse(singleId)
    if (!valid.success) {
      return noStoreJson({ error: appError("VALIDATION_ERROR") }, 400)
    }
    const { data, error } = await supabase
      .from("bookmarks")
      .delete()
      .eq("id", valid.data)
      .eq("user_id", auth.userId)
      .select("id")
      .maybeSingle()
    if (error) return postgresErrorResponse(error)
    if (!data) return noStoreJson({ error: appError("NOT_FOUND") }, 404)
    await emitWorkspaceDomainEvent(auth.userId, "bookmark.removed", {
      bookmarkId: valid.data,
    })
    return noStoreJson({ deletedIds: [valid.data] })
  }

  if (targetType && targetKey) {
    const { data, error } = await supabase
      .from("bookmarks")
      .delete()
      .eq("user_id", auth.userId)
      .eq("target_type", targetType)
      .eq("target_key", targetKey)
      .select("id")
    if (error) return postgresErrorResponse(error)
    const deletedIds = (data ?? []).map((r) => r.id)
    if (deletedIds.length > 0) {
      await emitWorkspaceDomainEvent(auth.userId, "bookmark.removed", {
        targetType,
        targetKey,
      })
    }
    return noStoreJson({ deletedIds })
  }

  const parsed = await parseJsonBody(request, bulkDeleteSchema)
  if (!parsed.ok) return parsed.response

  const { data, error } = await supabase
    .from("bookmarks")
    .delete()
    .eq("user_id", auth.userId)
    .in("id", parsed.data.ids)
    .select("id")

  if (error) return postgresErrorResponse(error)
  const deletedIds = (data ?? []).map((r) => r.id)
  if (deletedIds.length > 0) {
    await emitWorkspaceDomainEvent(auth.userId, "bookmark.removed", {
      count: deletedIds.length,
    })
  }
  return noStoreJson({ deletedIds })
}
