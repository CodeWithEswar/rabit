import { highlightCreateSchema } from "@rabit/workspace"
import {
  parseJsonBody,
  postgresErrorResponse,
} from "@/features/workspace/services/api-helpers"
import {
  emitWorkspaceDomainEvent,
  mapHighlightRow,
  noStoreJson,
  requireWorkspaceApiAuth,
  resolveArticleMetaMap,
} from "@/features/workspace/services/workspace.server"
import { createSupabaseServerClient } from "@/lib/supabase/server"

export async function GET(request: Request) {
  const auth = await requireWorkspaceApiAuth("ws:highlights:list", 120)
  if (!auth.ok) return auth.response

  const { searchParams } = new URL(request.url)
  const articleKey = searchParams.get("articleKey")?.trim() || null
  const categoryKey = searchParams.get("categoryKey")?.trim() || null

  const supabase = await createSupabaseServerClient()
  let query = supabase
    .from("article_highlights")
    .select("*")
    .eq("user_id", auth.userId)
    .order("created_at", { ascending: false })
    .limit(250)

  if (articleKey) query = query.eq("article_key", articleKey)
  if (categoryKey) query = query.eq("category_key", categoryKey)

  const { data, error } = await query
  if (error) return postgresErrorResponse(error)

  return noStoreJson({
    highlights: (data ?? []).map(mapHighlightRow),
    articleTitles: resolveArticleMetaMap(),
  })
}

export async function POST(request: Request) {
  const auth = await requireWorkspaceApiAuth("ws:highlights:create", 80)
  if (!auth.ok) return auth.response

  const parsed = await parseJsonBody(request, highlightCreateSchema)
  if (!parsed.ok) return parsed.response

  const supabase = await createSupabaseServerClient()
  const { data, error } = await supabase
    .from("article_highlights")
    .insert({
      user_id: auth.userId,
      article_key: parsed.data.articleKey,
      heading_key: parsed.data.headingKey,
      selected_text: parsed.data.selectedText,
      anchor: parsed.data.anchor,
      anchor_version: parsed.data.anchor.version,
      article_revision: parsed.data.articleRevision,
      category_key: parsed.data.categoryKey,
      annotation: parsed.data.annotation,
      linked_note_id: parsed.data.linkedNoteId,
    })
    .select("*")
    .single()

  if (error || !data) return postgresErrorResponse(error)

  await emitWorkspaceDomainEvent(auth.userId, "highlight.created", {
    highlightId: data.id,
    articleKey: data.article_key,
    categoryKey: data.category_key,
  })

  return noStoreJson({ highlight: mapHighlightRow(data) }, 201)
}
