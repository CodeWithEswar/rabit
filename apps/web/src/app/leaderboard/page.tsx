import type { Metadata } from "next"
import { LeaderboardRoute } from "@/features/leaderboard/leaderboard-route"

export const dynamic = "force-dynamic"
export const metadata: Metadata = {
  title: "Leaderboard",
  description:
    "Explore Rabit’s weekly, monthly, and all-time learning rankings.",
}

export default async function LeaderboardPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  return <LeaderboardRoute searchParams={await searchParams} />
}
