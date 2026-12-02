import { z } from "zod"
import { parseJsonBody, postgresErrorResponse } from "@/features/workspace/services/api-helpers"
import {
  noStoreJson,
  requireWorkspaceApiAuth,
} from "@/features/workspace/services/workspace.server"
import {
  createSupabaseAdminClient,
  hasSupabaseAdminConfig,
} from "@/lib/supabase/admin"
import { createSupabaseServerClient } from "@/lib/supabase/server"

const reconcileSchema = z.object({
  action: z.literal("reconcile"),
})

export async function GET(request: Request) {
  const auth = await requireWorkspaceApiAuth("learning:xp:list", 120)
  if (!auth.ok) return auth.response

  const { searchParams } = new URL(request.url)
  const ruleKey = searchParams.get("ruleKey")?.trim() || null
  const limitParam = Number(searchParams.get("limit") ?? 40)
  const offsetParam = Number(searchParams.get("offset") ?? 0)
  const limit = Number.isFinite(limitParam)
    ? Math.max(1, Math.min(limitParam, 100))
    : 40
  const offset = Number.isFinite(offsetParam) ? Math.max(0, offsetParam) : 0

  const supabase = await createSupabaseServerClient()
  let query = supabase
    .from("xp_transactions")
    .select("*", { count: "exact" })
    .eq("user_id", auth.userId)
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1)

  if (ruleKey && ruleKey !== "all") {
    query =
      ruleKey === "achievement"
        ? query.like("reward_rule_key", "achievement.%")
        : query.eq("reward_rule_key", ruleKey)
  }

  const { data, count, error } = await query
  if (error) return postgresErrorResponse(error)

  return noStoreJson({
    transactions: (data ?? []).map((row) => ({
      id: row.id,
      userId: row.user_id,
      sourceEventId: row.source_event_id,
      rewardRuleKey: row.reward_rule_key,
      rewardRuleVersion: row.reward_rule_version,
      sourceType: row.source_type,
      sourceResourceId: row.source_resource_id,
      amount: row.amount,
      idempotencyKey: row.idempotency_key,
      reason: row.reason,
      metadata: row.metadata ?? {},
      createdAt: row.created_at,
    })),
    total: count ?? 0,
    limit,
    offset,
  })
}

export async function POST(request: Request) {
  const auth = await requireWorkspaceApiAuth("learning:xp:reconcile", 20)
  if (!auth.ok) return auth.response

  const parsed = await parseJsonBody(request, reconcileSchema)
  if (!parsed.ok) return parsed.response

  if (!hasSupabaseAdminConfig()) {
    return noStoreJson({ error: { message: "Server admin unavailable" } }, 503)
  }

  const admin = createSupabaseAdminClient()
  const { data, error } = await admin.rpc("service_reconcile_user_progression", {
    p_user_id: auth.userId,
  })
  if (error) return postgresErrorResponse(error)
  const row = data?.[0]
  return noStoreJson({
    reconciled: Boolean(row),
    repaired: Boolean(row?.repaired),
    ledgerTotalXp: row?.ledger_total_xp ?? 0,
    projectedLevel: row?.projected_level ?? 1,
    projectedRankKey: row?.projected_rank_key ?? "curious_learner",
  })
}
