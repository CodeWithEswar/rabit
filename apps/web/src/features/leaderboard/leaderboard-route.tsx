import { notFound, redirect } from "next/navigation"
import { boardFilters, type RecurringPeriod } from "./filters"
import { LeaderboardView } from "./leaderboard-view"
import { getLeaderboardViewer, readLeaderboard } from "./leaderboard.server"

export async function LeaderboardRoute({
  searchParams,
  archive,
}: {
  searchParams: Record<string, string | string[] | undefined>
  archive?: { id: string; start: string; period: RecurringPeriod }
}) {
  const archivePath = archive ? `/leaderboard/seasons/${archive.id}` : undefined
  const parsed = boardFilters.safeParse(
    archive ? { ...searchParams, period: archive.period } : searchParams,
  )
  if (!parsed.success) redirect(archivePath ?? "/leaderboard")

  const viewer = await getLeaderboardViewer()
  const result = await readLeaderboard(
    parsed.data,
    viewer.id,
    archive?.start,
  )
    .then((board) => ({ board, failed: false }))
    .catch((error: unknown) => {
      if (
        archive &&
        error &&
        typeof error === "object" &&
        "code" in error &&
        error.code === "22023"
      )
        notFound()
      return { board: null, failed: true }
    })
  return (
    <LeaderboardView
      board={result.board}
      failed={result.failed}
      filters={parsed.data}
      viewer={viewer}
      archivePath={archivePath}
      openParticipation={searchParams.participation === "1"}
    />
  )
}
