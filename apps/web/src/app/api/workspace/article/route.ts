import { isMfaGateState } from "@rabit/auth"
import { getServerIdentityContext } from "@/features/identity/identity.server"
import {
  mapBookmarkRow,
  mapHighlightRow,
  mapHistoryRow,
  mapProgressRow,
  noStoreJson,
} from "@/features/workspace/services/workspace.server"
import { createSupabaseServerClient } from "@/lib/supabase/server"

/** Non-401 session-aware article overlay for static documentation pages. */
export async function GET(request: Request) {
  const articleKey = new URL(request.url).searchParams.get("articleKey")?.trim()
  if (!articleKey) {
    return noStoreJson({ authenticated: false, mfaVerified: false })
  }

  const identity = await getServerIdentityContext()
  if (!identity.user) {
    return noStoreJson({ authenticated: false, mfaVerified: false })
  }

  if (isMfaGateState(identity.state) || identity.currentAssurance !== "aal2") {
    return noStoreJson({ authenticated: true, mfaVerified: false })
  }

  const supabase = await createSupabaseServerClient()
  const [bmRes, hlRes, progRes, histRes, prefsRes] = await Promise.all([
    supabase
      .from("bookmarks")
      .select("*")
      .eq("user_id", identity.user.id)
      .eq("target_type", "article")
      .eq("target_key", articleKey)
      .maybeSingle(),
    supabase
      .from("article_highlights")
      .select("*")
      .eq("user_id", identity.user.id)
      .eq("article_key", articleKey)
      .order("created_at", { ascending: true }),
    supabase
      .from("learning_progress")
      .select("*")
      .eq("user_id", identity.user.id)
      .eq("article_key", articleKey)
      .maybeSingle(),
    supabase
      .from("reading_history")
      .select("*")
      .eq("user_id", identity.user.id)
      .eq("article_key", articleKey)
      .maybeSingle(),
    supabase
      .from("workspace_preferences")
      .select("pause_reading_history")
      .eq("user_id", identity.user.id)
      .maybeSingle(),
  ])

  return noStoreJson({
    authenticated: true,
    mfaVerified: true,
    bookmark: bmRes.data ? mapBookmarkRow(bmRes.data) : null,
    highlights: (hlRes.data ?? []).map(mapHighlightRow),
    progress: progRes.data ? mapProgressRow(progRes.data) : null,
    history: histRes.data ? mapHistoryRow(histRes.data) : null,
    pauseReadingHistory: prefsRes.data?.pause_reading_history ?? false,
  })
}
