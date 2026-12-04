import { BevelFrame, Button } from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import Link from "next/link"
import { RabitIllustration } from "@/components/illustrations"
import {
  boardFilters,
  completedPeriods,
  periodLabels,
  type BoardHistoryEntry,
  type RecurringPeriod,
} from "@/features/leaderboard/filters"
import { RankingShell } from "@/features/leaderboard/leaderboard-view"
import {
  getLeaderboardViewer,
  readLeaderboard,
  readLeaderboardHistory,
} from "@/features/leaderboard/leaderboard.server"

export const dynamic = "force-dynamic"
export const metadata = { title: "Ranking history" }
const periods = ["weekly", "monthly"] as const
const number = new Intl.NumberFormat("en")
const month = new Intl.DateTimeFormat("en", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
})
const dateRange = new Intl.DateTimeFormat("en", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
})

function weekLabel(start: string, end: string) {
  return dateRange.formatRange(new Date(start), new Date(Date.parse(end) - 1))
}

function HistoryTrend({ ranks }: { ranks: (number | undefined)[] }) {
  const maximum = Math.max(2, ...ranks.map((rank) => rank ?? 1))
  const columns = ranks.map((rank, index) => ({
    x: 20 + index * 52,
    y: rank ? 12 + ((rank - 1) / (maximum - 1)) * 56 : undefined,
  }))
  const trajectory = columns
    .map(({ x, y }, index) =>
      y === undefined
        ? ""
        : `${columns[index - 1]?.y === undefined ? "M" : "L"}${x},${y}`,
    )
    .join(" ")

  return (
    <svg
      className="leaderboard-history-trend"
      viewBox="0 0 300 80"
      aria-hidden="true"
    >
      <path
        className="leaderboard-history-gridlines"
        d="M20 12H280M20 40H280M20 68H280"
      />
      <path d={trajectory} fill="none" stroke="currentColor" strokeWidth={2} />
      {columns.map(
        ({ x, y }) =>
          y !== undefined && (
            <circle key={x} cx={x} cy={y} r={4} fill="currentColor" />
          ),
      )}
    </svg>
  )
}

function HistoryPeriods({
  period,
  entries,
}: {
  period: RecurringPeriod
  entries: BoardHistoryEntry[] | null
}) {
  const seasons = completedPeriods(period).map((season) => ({
    ...season,
    entry: entries?.find(
      (item) => Date.parse(item.start) === Date.parse(season.start),
    ),
  }))
  const ranks = seasons.map((season) => season.entry?.rank)
  const recordedRanks = ranks.filter((rank) => rank !== undefined)

  return (
    <BevelFrame
      as="section"
      depth="subtle"
      className="leaderboard-history"
      innerClassName="leaderboard-history-inner"
      aria-labelledby={`leaderboard-history-${period}`}
    >
      <header className="leaderboard-history-panel-heading">
        <span className="leaderboard-history-icon">
          <Icon name={period === "weekly" ? "calendar" : "clock"} size={18} />
        </span>
        <h2 id={`leaderboard-history-${period}`}>
          {periodLabels[period]} archives
        </h2>
        <span className="leaderboard-history-zone">UTC</span>
      </header>
      {recordedRanks.length > 0 && (
        <div className="leaderboard-history-summary">
          <p>
            Best recent rank{" "}
            <strong>#{number.format(Math.min(...recordedRanks))}</strong>
          </p>
          {recordedRanks.length > 1 && (
            <HistoryTrend ranks={[...ranks].reverse()} />
          )}
        </div>
      )}
      <ol className="leaderboard-history-periods">
        {seasons.map((season) => {
          const entry = season.entry
          return (
            <li key={season.id}>
              <Link
                href={`/leaderboard/seasons/${season.id}`}
                className="leaderboard-history-link"
              >
                <span className="leaderboard-history-date">
                  {period === "weekly"
                    ? weekLabel(season.start, season.end)
                    : month.format(new Date(season.start))}
                </span>
                {entry && (
                  <span className="leaderboard-history-score">
                    <strong>#{number.format(entry.rank)}</strong>
                    <span>{number.format(BigInt(entry.xp))} XP</span>
                  </span>
                )}
                <Icon name="arrow" size={16} />
              </Link>
            </li>
          )
        })}
      </ol>
    </BevelFrame>
  )
}

export default async function LeaderboardHistoryPage() {
  const viewer = await getLeaderboardViewer()
  const viewerId = viewer.id
  const [history, current] = viewerId
    ? await Promise.all([
        Promise.allSettled(
          periods.map((period) => readLeaderboardHistory(period, viewerId)),
        ),
        readLeaderboard(boardFilters.parse({}), viewerId).catch(() => null),
      ])
    : [null, null]
  const readable = history?.some(
    (result) => result.status === "fulfilled" && result.value !== null,
  )
  const hasResults = history?.some(
    (result) => result.status === "fulfilled" && result.value?.length,
  )
  const position = current?.me
  const note = hasResults
    ? null
    : viewerId
      ? readable
        ? "Your results will appear after your first ranked period ends."
        : "Personal ranking history is temporarily unavailable."
      : "Sign in and verify your session to see your personal results."

  return (
    <RankingShell
      title="Ranking history"
      actions={
        <div className="leaderboard-shell-actions">
          <Button asChild size="sm" variant="secondary">
            <Link href="/leaderboard" aria-label="Current rankings">
              <Icon name="award" size={16} />
              <span className="leaderboard-shell-action-label">
                Current rankings
              </span>
            </Link>
          </Button>
        </div>
      }
    >
      <h1 className="ui-sr-only">Ranking history</h1>
      {(position || note) && (
        <BevelFrame
          as="section"
          depth="subtle"
          innerClassName="leaderboard-history-overview"
          aria-label="Personal ranking summary"
        >
          {position && (
            <div className="leaderboard-history-week">
              <div className="leaderboard-history-panel-heading">
                <span className="leaderboard-history-icon">
                  <Icon name="award" size={18} />
                </span>
                <div>
                  <h2>This week</h2>
                  {current?.start && current.end && (
                    <p>{weekLabel(current.start, current.end)} · UTC</p>
                  )}
                </div>
              </div>
              <dl className="leaderboard-history-metrics">
                <div>
                  <dt>Rank</dt>
                  <dd>#{number.format(position.rank)}</dd>
                </div>
                <div>
                  <dt>Period XP</dt>
                  <dd>{number.format(BigInt(position.xp))}</dd>
                </div>
              </dl>
            </div>
          )}
          {note && (
            <div className="leaderboard-history-status">
              <RabitIllustration name="no-progress" size="sm" decorative />
              <p>{note}</p>
            </div>
          )}
        </BevelFrame>
      )}
      <div className="leaderboard-history-grid">
        {periods.map((period, index) => {
          const result = history?.[index]
          return (
            <HistoryPeriods
              key={period}
              period={period}
              entries={result?.status === "fulfilled" ? result.value : null}
            />
          )
        })}
      </div>
    </RankingShell>
  )
}
