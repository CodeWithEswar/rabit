import { RankingShell } from "@/features/leaderboard/leaderboard-view"

export default function LoadingLeaderboard() {
  return (
    <RankingShell title="Leaderboard">
      <h1 className="ui-sr-only">Leaderboard</h1>
      <div className="leaderboard-loading" role="status" aria-busy="true">
        <span>Loading rankings…</span>
        <div aria-hidden="true" />
        <div aria-hidden="true" />
        <div aria-hidden="true" />
      </div>
    </RankingShell>
  )
}
