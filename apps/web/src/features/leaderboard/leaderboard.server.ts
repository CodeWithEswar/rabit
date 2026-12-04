import "server-only"

import { getServerIdentityContext } from "@/features/identity/identity.server"
import {
  createSupabaseAdminClient,
  hasSupabaseAdminConfig,
} from "@/lib/supabase/admin"
import {
  historySchema,
  snapshotSchema,
  type BoardFilters,
  type RecurringPeriod,
} from "./filters"

export async function getLeaderboardViewer() {
  const identity = await getServerIdentityContext()
  const next = encodeURIComponent("/leaderboard?participation=1")
  const gate =
    identity.state === "onboarding_required"
      ? { href: `/onboarding?next=${next}`, label: "Finish onboarding" }
      : !identity.user || identity.state === "session_expired"
        ? { href: `/auth?next=${next}`, label: "Sign in to participate" }
        : { href: `/auth/verify?next=${next}`, label: "Verify to participate" }
  return {
    id: identity.state === "authenticated" ? identity.user?.id : undefined,
    gate,
    name: identity.profile?.display_name ?? null,
    timezone: identity.preferences?.timezone ?? "UTC",
  }
}

export type LeaderboardViewer = Awaited<ReturnType<typeof getLeaderboardViewer>>

export async function readLeaderboard(
  filters: BoardFilters,
  viewerId?: string,
  archive?: string,
) {
  if (!hasSupabaseAdminConfig()) return null
  const { data, error } = await createSupabaseAdminClient().rpc(
    "service_leaderboard_read",
    {
      p_period: filters.period,
      p_category: filters.category,
      p_query: filters.q,
      p_page: filters.page,
      p_viewer: viewerId,
      p_archive: archive,
      p_version: filters.version,
    },
  )
  if (error) throw error
  return snapshotSchema.parse(data)
}

export async function readLeaderboardHistory(
  period: RecurringPeriod,
  viewerId: string,
) {
  if (!hasSupabaseAdminConfig()) return null
  const { data, error } = await createSupabaseAdminClient().rpc(
    "service_leaderboard_history",
    {
      p_period: period,
      p_viewer: viewerId,
    },
  )
  if (error) throw error
  return historySchema.parse(data)
}
