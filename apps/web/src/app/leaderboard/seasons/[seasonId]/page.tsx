import { notFound } from "next/navigation"
import { parseArchiveId } from "@/features/leaderboard/filters"
import { LeaderboardRoute } from "@/features/leaderboard/leaderboard-route"

export const dynamic = "force-dynamic"
export const metadata = { title: "Archived rankings" }

export default async function ArchivedLeaderboard({
  params,
  searchParams,
}: {
  params: Promise<{ seasonId: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const { seasonId } = await params
  const archive = parseArchiveId(seasonId)
  if (!archive) notFound()

  return (
    <LeaderboardRoute archive={archive} searchParams={await searchParams} />
  )
}
