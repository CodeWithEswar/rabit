import {
  computeSubjectProgressSummaries,
  learningProgressUpdateSchema,
} from "@rabit/workspace"
import { after } from "next/server"
import { processLearningActivityEvent } from "@/features/learning/services/progression.server"
import {
  parseJsonBody,
  postgresErrorResponse,
} from "@/features/workspace/services/api-helpers"
import {
  emitWorkspaceDomainEvent,
  getEligibleArticlesCatalog,
  mapProgressRow,
  noStoreJson,
  requireWorkspaceApiAuth,
  resolveArticleMetaMap,
} from "@/features/workspace/services/workspace.server"
import { createSupabaseServerClient } from "@/lib/supabase/server"

export async function GET() {
  const auth = await requireWorkspaceApiAuth("ws:progress:list", 120)
  if (!auth.ok) return auth.response

  const supabase = await createSupabaseServerClient()
  const { data, error } = await supabase
    .from("learning_progress")
    .select("*")
    .eq("user_id", auth.userId)
    .order("updated_at", { ascending: false })

  if (error) return postgresErrorResponse(error)

  const eligibleArticles = getEligibleArticlesCatalog()
  const progress = (data ?? []).map(mapProgressRow)
  const subjectProgress = computeSubjectProgressSummaries(
    eligibleArticles,
    progress,
  )

  return noStoreJson({
    progress,
    subjectProgress,
    eligibleArticles,
    articleTitles: resolveArticleMetaMap(),
  })
}

export async function PUT(request: Request) {
  const auth = await requireWorkspaceApiAuth("ws:progress:update", 80)
  if (!auth.ok) return auth.response

  const parsed = await parseJsonBody(request, learningProgressUpdateSchema)
  if (!parsed.ok) return parsed.response

  const { articleKey, status } = parsed.data
  const subjectKey =
    parsed.data.subjectKey ?? resolveArticleMetaMap()[articleKey]?.subjectKey ?? null
  const now = new Date().toISOString()

  const supabase = await createSupabaseServerClient()
  const { data: existing, error: readError } = await supabase
    .from("learning_progress")
    .select("status, started_at, completed_at")
    .eq("user_id", auth.userId)
    .eq("article_key", articleKey)
    .maybeSingle()

  if (readError) return postgresErrorResponse(readError)

  const nextStartedAt =
    status === "not_started"
      ? null
      : (existing?.started_at ?? now)
  const nextCompletedAt =
    status === "completed"
      ? (existing?.completed_at ?? now)
      : null

  const { data, error } = await supabase
    .from("learning_progress")
    .upsert(
      {
        user_id: auth.userId,
        article_key: articleKey,
        subject_key: subjectKey,
        status,
        started_at: nextStartedAt,
        completed_at: nextCompletedAt,
        last_reviewed_at: now,
      },
      { onConflict: "user_id,article_key" },
    )
    .select("*")
    .single()

  if (error || !data) return postgresErrorResponse(error)

  if (status === "in_progress" && existing?.status !== status) {
    after(() =>
      emitWorkspaceDomainEvent(auth.userId, "article.started", {
        articleKey,
        subjectKey,
      }),
    )
  } else if (status === "completed" && existing?.status !== status) {
    after(async () => {
      await Promise.all([
        emitWorkspaceDomainEvent(auth.userId, "article.completed", {
          articleKey,
          subjectKey,
        }),
        processLearningActivityEvent(auth.userId, {
          type: "article.completed",
          articleKey,
        }),
      ])
    })
  }

  return noStoreJson({ progress: mapProgressRow(data) })
}
