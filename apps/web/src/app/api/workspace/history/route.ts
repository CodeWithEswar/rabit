import { readingHistoryRecordSchema } from "@rabit/workspace"
import {
  parseJsonBody,
  postgresErrorResponse,
} from "@/features/workspace/services/api-helpers"
import {
  mapHistoryRow,
  mapWorkspacePreferencesRow,
  noStoreJson,
  requireWorkspaceApiAuth,
  resolveArticleMetaMap,
} from "@/features/workspace/services/workspace.server"
import { createSupabaseServerClient } from "@/lib/supabase/server"

export async function GET() {
  const auth = await requireWorkspaceApiAuth("ws:history:list", 120)
  if (!auth.ok) return auth.response

  const supabase = await createSupabaseServerClient()
  const [histRes, prefRes] = await Promise.all([
    supabase
      .from("reading_history")
      .select("*")
      .eq("user_id", auth.userId)
      .order("last_visited_at", { ascending: false })
      .limit(200),
    supabase
      .from("workspace_preferences")
      .select("*")
      .eq("user_id", auth.userId)
      .maybeSingle(),
  ])

  if (histRes.error) return postgresErrorResponse(histRes.error)
  return noStoreJson({
    history: (histRes.data ?? []).map(mapHistoryRow),
    preferences: mapWorkspacePreferencesRow(auth.userId, prefRes.data ?? null),
    articleTitles: resolveArticleMetaMap(),
  })
}

export async function POST(request: Request) {
  const auth = await requireWorkspaceApiAuth("ws:history:record", 120)
  if (!auth.ok) return auth.response

  const parsed = await parseJsonBody(request, readingHistoryRecordSchema)
  if (!parsed.ok) return parsed.response

  const supabase = await createSupabaseServerClient()
  const { data: prefs } = await supabase
    .from("workspace_preferences")
    .select("pause_reading_history")
    .eq("user_id", auth.userId)
    .maybeSingle()

  if (prefs?.pause_reading_history) {
    return noStoreJson({ recorded: false, paused: true })
  }

  const { data: existing } = await supabase
    .from("reading_history")
    .select("*")
    .eq("user_id", auth.userId)
    .eq("article_key", parsed.data.articleKey)
    .maybeSingle()

  const now = new Date().toISOString()
  if (existing) {
    const { data, error } = await supabase
      .from("reading_history")
      .update({
        heading_key: parsed.data.headingKey ?? existing.heading_key,
        scroll_ratio: Math.max(
          parsed.data.scrollRatio,
          Number(existing.scroll_ratio ?? 0),
        ),
        visit_count: existing.visit_count + 1,
        last_visited_at: now,
      })
      .eq("id", existing.id)
      .eq("user_id", auth.userId)
      .select("*")
      .single()

    if (error || !data) return postgresErrorResponse(error)
    return noStoreJson({ recorded: true, entry: mapHistoryRow(data) })
  }

  const { data, error } = await supabase
    .from("reading_history")
    .insert({
      user_id: auth.userId,
      article_key: parsed.data.articleKey,
      heading_key: parsed.data.headingKey,
      scroll_ratio: parsed.data.scrollRatio,
      visit_count: 1,
      first_visited_at: now,
      last_visited_at: now,
    })
    .select("*")
    .single()

  if (error || !data) return postgresErrorResponse(error)
  return noStoreJson({ recorded: true, entry: mapHistoryRow(data) }, 201)
}

export async function DELETE(request: Request) {
  const auth = await requireWorkspaceApiAuth("ws:history:clear", 40)
  if (!auth.ok) return auth.response

  const articleKey = new URL(request.url).searchParams.get("articleKey")?.trim()
  const supabase = await createSupabaseServerClient()
  let query = supabase.from("reading_history").delete().eq("user_id", auth.userId)
  if (articleKey) query = query.eq("article_key", articleKey)

  const { error } = await query
  if (error) return postgresErrorResponse(error)
  return noStoreJson({ cleared: true, articleKey: articleKey ?? null })
}
