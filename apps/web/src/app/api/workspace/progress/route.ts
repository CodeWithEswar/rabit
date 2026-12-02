import {
  computeSubjectProgressSummaries,
  learningProgressUpdateSchema,
} from "@rabit/workspace"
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

  const articles = resolveArticleMetaMap()
  const meta = articles[parsed.data.articleKey]
  const subjectKey = parsed.data.subjectKey ?? meta?.subjectKey ?? null
  const now = new Date().toISOString()

  const supabase = await createSupabaseServerClient()
  const { data: existing } = await supabase
    .from("learning_progress")
    .select("*")
    .eq("user_id", auth.userId)
    .eq("article_key", parsed.data.articleKey)
    .maybeSingle()

  const nextStartedAt =
    parsed.data.status === "not_started"
      ? null
      : (existing?.started_at ?? now)
  const nextCompletedAt =
    parsed.data.status === "completed"
      ? (existing?.completed_at ?? now)
      : null

  const { data, error } = await supabase
    .from("learning_progress")
    .upsert(
      {
        user_id: auth.userId,
        article_key: parsed.data.articleKey,
        subject_key: subjectKey,
        status: parsed.data.status,
        started_at: nextStartedAt,
        completed_at: nextCompletedAt,
        last_reviewed_at: now,
      },
      { onConflict: "user_id,article_key" },
    )
    .select("*")
    .single()

  if (error || !data) return postgresErrorResponse(error)

  let rewards: Awaited<ReturnType<typeof processLearningActivityEvent>> = []

  if (
    parsed.data.status === "in_progress" &&
    existing?.status !== "in_progress"
  ) {
    await emitWorkspaceDomainEvent(auth.userId, "article.started", {
      articleKey: parsed.data.articleKey,
      subjectKey,
    })
  } else if (
    parsed.data.status === "completed" &&
    existing?.status !== "completed"
  ) {
    await emitWorkspaceDomainEvent(auth.userId, "article.completed", {
      articleKey: parsed.data.articleKey,
      subjectKey,
    })
    rewards = await processLearningActivityEvent(auth.userId, {
      type: "article.completed",
      articleKey: parsed.data.articleKey,
      title: meta?.title,
    })
  }

  return noStoreJson({ progress: mapProgressRow(data), rewards })
}
