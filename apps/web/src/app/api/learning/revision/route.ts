import { appError } from "@rabit/foundation/contracts"
import {
  computeNextRevisionSchedule,
  revisionCreateSchema,
  revisionSubmitSchema,
} from "@rabit/progression"
import { z } from "zod"
import { recordSecurityEvent } from "@/features/identity/identity.server"
import { processLearningActivityEvent } from "@/features/learning/services/progression.server"
import {
  parseJsonBody,
  postgresErrorResponse,
  workspaceApiError,
} from "@/features/workspace/services/api-helpers"
import {
  noStoreJson,
  requireWorkspaceApiAuth,
  resolveArticleMetaMap,
} from "@/features/workspace/services/workspace.server"
import {
  createSupabaseAdminClient,
  hasSupabaseAdminConfig,
} from "@/lib/supabase/admin"
import { createSupabaseServerClient } from "@/lib/supabase/server"

const revisionPostSchema = z.union([
  z.object({
    mode: z.literal("create"),
    ...revisionCreateSchema.shape,
  }),
  z.object({
    mode: z.literal("submit"),
    ...revisionSubmitSchema.shape,
  }),
])

export async function POST(request: Request) {
  const auth = await requireWorkspaceApiAuth("learning:revision:mutate", 80)
  if (!auth.ok) return auth.response

  const parsed = await parseJsonBody(request, revisionPostSchema)
  if (!parsed.ok) return parsed.response

  const articleMeta = resolveArticleMetaMap()

  if (parsed.data.mode === "create") {
    const meta = articleMeta[parsed.data.articleKey]
    if (!meta) {
      return noStoreJson(
        { error: workspaceApiError("VALIDATION_ERROR", "Unknown eligible topic key.") },
        400,
      )
    }

    const supabase = await createSupabaseServerClient()
    const { data, error } = await supabase
      .from("revision_items")
      .upsert(
        {
          user_id: auth.userId,
          article_key: parsed.data.articleKey,
          subject_key: parsed.data.subjectKey ?? meta.subjectKey,
          due_at: new Date().toISOString(),
        },
        { onConflict: "user_id,article_key" },
      )
      .select("*")
      .single()

    if (error || !data) return postgresErrorResponse(error)
    return noStoreJson({ item: data }, 201)
  }

  // Submit review rating using server clock & occurrence-key idempotency
  if (!hasSupabaseAdminConfig()) {
    return noStoreJson({ error: { message: "Server admin unavailable" } }, 503)
  }

  const admin = createSupabaseAdminClient()
  const { data: item, error: itemError } = await admin
    .from("revision_items")
    .select("*")
    .eq("id", parsed.data.revisionItemId)
    .eq("user_id", auth.userId)
    .maybeSingle()

  if (itemError) return postgresErrorResponse(itemError)
  if (!item) return noStoreJson({ error: appError("NOT_FOUND") }, 404)

  const now = new Date()
  if (Date.parse(item.due_at) > now.getTime()) {
    return noStoreJson(
      {
        error: workspaceApiError(
          "CONFLICT",
          "This topic is not yet due for scheduled revision.",
        ),
      },
      409,
    )
  }

  const schedule = computeNextRevisionSchedule({
    currentStep: item.ease_step,
    currentRepetitions: item.repetitions,
    rating: parsed.data.rating,
    reviewedAt: now,
    previousDueAtIso: item.due_at,
  })

  // Occurrence-key uniqueness rejects duplicate review farming for the same due window
  const { data: reviewInserted, error: reviewError } = await admin
    .from("revision_reviews")
    .insert({
      user_id: auth.userId,
      revision_item_id: item.id,
      occurrence_key: schedule.occurrenceKey,
      rating: parsed.data.rating,
      notes: parsed.data.notes,
      previous_interval_days: item.interval_days,
      next_interval_days: schedule.nextIntervalDays,
      reviewed_at: now.toISOString(),
    })
    .select("*")
    .single()

  if (reviewError || !reviewInserted) {
    if (reviewError?.code === "23505") {
      return noStoreJson(
        {
          error: workspaceApiError(
            "CONFLICT",
            "This scheduled revision occurrence was already recorded.",
          ),
        },
        409,
      )
    }
    return postgresErrorResponse(reviewError)
  }

  const { data: updatedItem, error: updateError } = await admin
    .from("revision_items")
    .update({
      ease_step: schedule.nextEaseStep,
      interval_days: schedule.nextIntervalDays,
      repetitions: schedule.nextRepetitions,
      last_rating: parsed.data.rating,
      due_at: schedule.nextDueAt,
      last_reviewed_at: now.toISOString(),
    })
    .eq("id", item.id)
    .eq("user_id", auth.userId)
    .select("*")
    .single()

  if (updateError || !updatedItem) return postgresErrorResponse(updateError)

  await recordSecurityEvent({
    userId: auth.userId,
    eventType: "revision.reviewed",
    outcome: "success",
    metadata: {
      articleKey: item.article_key,
      rating: parsed.data.rating,
      nextIntervalDays: schedule.nextIntervalDays,
    },
  })

  const rewards = await processLearningActivityEvent(auth.userId, {
    type: "revision.reviewed",
    revisionItemId: item.id,
    articleKey: item.article_key,
    occurrenceKey: schedule.occurrenceKey,
    title: articleMeta[item.article_key]?.title,
  })

  return noStoreJson({
    review: reviewInserted,
    item: updatedItem,
    schedule,
    rewards,
  })
}
