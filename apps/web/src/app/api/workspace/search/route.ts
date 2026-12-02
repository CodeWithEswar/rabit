import { workspaceApiError } from "@/features/workspace/services/api-helpers"
import {
  noStoreJson,
  requireWorkspaceApiAuth,
} from "@/features/workspace/services/workspace.server"
import { createSupabaseServerClient } from "@/lib/supabase/server"

export async function GET(request: Request) {
  const auth = await requireWorkspaceApiAuth("ws:search", 120)
  if (!auth.ok) return auth.response

  const { searchParams } = new URL(request.url)
  const q = searchParams.get("q")?.trim() ?? ""
  const limitRaw = Number(searchParams.get("limit") ?? 24)
  const limit = Number.isFinite(limitRaw)
    ? Math.max(1, Math.min(limitRaw, 60))
    : 24

  if (q.length === 0) {
    return noStoreJson({ query: "", hits: [] })
  }

  const supabase = await createSupabaseServerClient()
  const { data, error } = await supabase.rpc("workspace_search_private", {
    p_query: q,
    p_limit: limit,
  })

  if (error) {
    return noStoreJson(
      { error: workspaceApiError("UNKNOWN_ERROR", error.message) },
      500,
    )
  }

  return noStoreJson({
    query: q,
    hits: (data ?? []).map((row) => ({
      resourceType: row.resource_type,
      resourceId: row.resource_id,
      title: row.title,
      subtitle: row.subtitle,
      excerpt: row.excerpt,
      href: row.href,
      rank: row.rank,
    })),
  })
}
