import { createHash } from "node:crypto"
import {
  AVATAR_GENERATOR_VERSION,
  generateAvatar,
  renderAvatarSvg,
  selectAvatarPalette,
} from "@rabit/avatar"
import { findRankByKey } from "@rabit/progression"
import {
  BevelFrame,
  Button,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import Image from "next/image"
import Link from "next/link"
import {
  RabitIllustration,
  type IllustrationName,
} from "@/components/illustrations"
import { ApplicationShell } from "@/components/layout/application-shell"
import {
  LeaderboardControls,
  LeaderboardRetry,
  ParticipationControl,
} from "./leaderboard-controls"
import {
  periodLabels,
  type BoardEntry,
  type BoardFilters,
  type BoardSnapshot,
} from "./filters"
import type { LeaderboardViewer } from "./leaderboard.server"

const number = new Intl.NumberFormat("en")
const formatXp = (xp: string) => number.format(BigInt(xp))

function RankingFeedback({
  illustration,
  title,
  description,
  nested,
  children,
}: {
  illustration: IllustrationName
  title: string
  description: string
  nested?: boolean
  children?: React.ReactNode
}) {
  const Heading = nested ? "h3" : "h2"
  return (
    <BevelFrame
      depth="subtle"
      className="leaderboard-feedback"
      innerClassName="leaderboard-feedback-inner"
    >
      <div className="leaderboard-feedback-art">
        <RabitIllustration name={illustration} size="md" decorative />
      </div>
      <div className="leaderboard-feedback-copy">
        <div role="status">
          <Heading>{title}</Heading>
          <p>{description}</p>
        </div>
        {children}
      </div>
    </BevelFrame>
  )
}

function RankMovement({ change }: { change: number | null }) {
  if (change === null) return <span aria-label="No prior ranking">—</span>
  if (change === 0) return <span aria-label="Rank unchanged">—</span>
  const places = number.format(Math.abs(change))
  return (
    <span
      className="leaderboard-movement"
      data-direction={change > 0 ? "up" : "down"}
      aria-label={`${change > 0 ? "Up" : "Down"} ${places} places`}
    >
      {change > 0 ? "↑" : "↓"} {places}
    </span>
  )
}

export function RankingShell({
  title,
  actions,
  children,
}: {
  title: string
  actions?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <ApplicationShell
      workspaceId="leaderboard"
      workspaceTitle={title}
      workspaceBreadcrumb={
        title === "Leaderboard"
          ? [{ label: "Community" }, { label: "Leaderboard" }]
          : [{ label: "Leaderboard", href: "/leaderboard" }, { label: title }]
      }
      workspaceActions={actions}
    >
      <div className="leaderboard-shell">{children}</div>
    </ApplicationShell>
  )
}

function PodiumFireworks() {
  const directions = Array.from({ length: 12 }, (_, index) => index * 30)

  return (
    <div className="leaderboard-fireworks" aria-hidden="true">
      {["left", "center", "right"].map((position) => (
        <span
          className="leaderboard-firework"
          data-position={position}
          key={position}
        >
          {directions.map((direction) => (
            <span
              className="leaderboard-spark"
              key={direction}
              style={{ rotate: `${direction}deg` }}
            />
          ))}
        </span>
      ))}
    </div>
  )
}

export function rankingDate(value: string, timezone: string) {
  const options = { dateStyle: "medium", timeZone: timezone } as const
  try {
    return new Intl.DateTimeFormat("en", options).format(new Date(value))
  } catch {
    return new Intl.DateTimeFormat("en", {
      ...options,
      timeZone: "UTC",
    }).format(new Date(value))
  }
}

function LearnerAvatar({ id, size }: { id: string; size: number }) {
  const seed = createHash("sha256").update(id).digest("hex")
  const svg = renderAvatarSvg(
    generateAvatar({
      seed,
      version: AVATAR_GENERATOR_VERSION,
      palette: selectAvatarPalette(seed, "dark"),
    }),
  )
  return (
    <Image
      alt=""
      width={size}
      height={size}
      unoptimized
      src={`data:image/svg+xml,${encodeURIComponent(svg)}`}
    />
  )
}

function LearnerName({ entry }: { entry: BoardEntry }) {
  return (
    <>
      {entry.username ? (
        <Link href={`/u/${encodeURIComponent(entry.username)}`}>
          {entry.name}
        </Link>
      ) : (
        <strong>{entry.name}</strong>
      )}
      {entry.isViewer && <small>You</small>}
    </>
  )
}

function Learner({ entry }: { entry: BoardEntry }) {
  return (
    <div className="leaderboard-learner">
      <LearnerAvatar id={entry.id} size={36} />
      <div>
        <LearnerName entry={entry} />
        {entry.rankKey && <span>{findRankByKey(entry.rankKey).name}</span>}
      </div>
    </div>
  )
}

function RankingRows({
  entries,
  nearby = false,
}: {
  entries: BoardEntry[]
  nearby?: boolean
}) {
  return (
    <Table
      label={nearby ? "Nearby learners" : "Learner rankings"}
      className="leaderboard-table"
    >
      <TableHeader>
        <TableRow>
          <TableCell header>Rank</TableCell>
          <TableCell header>Learner</TableCell>
          <TableCell header className="leaderboard-level-column">
            Level
          </TableCell>
          <TableCell header numeric>
            XP
          </TableCell>
          <TableCell header numeric className="leaderboard-movement-column">
            Change
          </TableCell>
        </TableRow>
      </TableHeader>
      <TableBody>
        {entries.map((entry) => (
          <TableRow
            key={entry.id}
            id={!nearby && entry.isViewer ? "your-position" : undefined}
            data-viewer={entry.isViewer || undefined}
          >
            <TableCell>
              <span className="leaderboard-rank">
                #{number.format(entry.rank)}
              </span>
            </TableCell>
            <TableCell>
              <Learner entry={entry} />
            </TableCell>
            <TableCell className="leaderboard-level-column">
              {entry.level ?? "—"}
            </TableCell>
            <TableCell numeric>
              <strong>{formatXp(entry.xp)}</strong>
            </TableCell>
            <TableCell numeric className="leaderboard-movement-column">
              <RankMovement change={entry.change} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

export function LeaderboardView({
  board,
  filters,
  viewer,
  archivePath,
  failed,
  openParticipation,
}: {
  board: BoardSnapshot | null
  filters: BoardFilters
  viewer: LeaderboardViewer
  archivePath?: string
  failed?: boolean
  openParticipation?: boolean
}) {
  const myPosition = board?.me
  const movement =
    board && myPosition && board.previousRank !== null
      ? board.previousRank - myPosition.rank
      : null
  const href = archivePath ?? "/leaderboard"
  const page = board?.page ?? 1
  const pages = Math.max(1, Math.ceil((board?.matched ?? 0) / 20))
  const title = archivePath
    ? `${periodLabels[filters.period]} rankings`
    : "Leaderboard"
  const periodDetails =
    board?.start && board.end
      ? `${rankingDate(board.start, viewer.timezone)} – ${rankingDate(board.end, viewer.timezone)} · ${viewer.timezone}`
      : undefined
  const filterParams = new URLSearchParams({ category: filters.category })
  if (!archivePath) filterParams.set("period", filters.period)
  const resultCount = (filters.q ? board?.matched : board?.total) ?? 0
  const resultLabel = filters.q ? "match" : "learner"

  function pageLink(target: number, own = false) {
    const params = new URLSearchParams({
      category: filters.category,
      page: String(target),
    })
    if (!archivePath) params.set("period", filters.period)
    if (board) params.set("version", board.version)
    if (!own && filters.q) params.set("q", filters.q)
    return `${href}?${params}${own ? "#your-position" : "#rankings"}`
  }

  return (
    <RankingShell
      title={title}
      actions={
        <div className="leaderboard-shell-actions">
          <Button asChild size="sm" variant="ghost">
            <Link href="/leaderboard/history" aria-label="History & archives">
              <Icon name="calendar" size={16} />
              <span className="leaderboard-shell-action-label">
                History &amp; archives
              </span>
            </Link>
          </Button>
          {board && (
            <ParticipationControl
              key={openParticipation ? "open" : "closed"}
              joined={board.joined}
              verified={Boolean(viewer.id)}
              gate={viewer.gate}
              name={viewer.name}
              defaultOpen={openParticipation}
            />
          )}
        </div>
      }
    >
      <h1 className="ui-sr-only">{title}</h1>
      <LeaderboardControls
        filters={filters}
        archived={Boolean(archivePath)}
        periodDetails={periodDetails}
      />

      {!board ? (
        <RankingFeedback
          illustration={failed ? "500" : "maintenance"}
          title={
            failed ? "Rankings could not load" : "Rankings are unavailable"
          }
          description={
            failed
              ? "Refresh the leaderboard to try again."
              : "The ranking service is currently unavailable."
          }
        >
          <LeaderboardRetry />
        </RankingFeedback>
      ) : (
        <>
          {filters.version && filters.version !== board.version && (
            <p className="leaderboard-history-note" role="status">
              Rankings changed. Showing the first page of the latest results.
            </p>
          )}
          {(board.podium.length > 0 || myPosition) && (
            <div className="leaderboard-overview">
              {board.podium.length > 0 && (
                <section aria-labelledby="leaderboard-leaders">
                  <BevelFrame depth="subtle" innerClassName="leaderboard-stage">
                    <PodiumFireworks />
                    <h2 id="leaderboard-leaders">Top learners</h2>
                    <ol className="leaderboard-podium">
                      {board.podium.map((entry) => (
                        <li key={entry.id} data-rank={entry.rank}>
                          <div className="leaderboard-podium-avatar">
                            <LearnerAvatar id={entry.id} size={72} />
                          </div>
                          <div className="leaderboard-pedestal">
                            <span className="leaderboard-emblem">
                              {entry.rank === 1 && (
                                <Icon name="award" size={16} />
                              )}
                              <span>
                                <span className="sr-only">Rank </span>#
                                {entry.rank}
                              </span>
                            </span>
                            <div className="leaderboard-podium-name">
                              <LearnerName entry={entry} />
                            </div>
                            <strong className="leaderboard-podium-xp">
                              {formatXp(entry.xp)} <small>XP</small>
                            </strong>
                          </div>
                        </li>
                      ))}
                    </ol>
                  </BevelFrame>
                </section>
              )}
              {myPosition && (
                <section
                  id="my-ranking"
                  className="leaderboard-personal"
                  aria-labelledby="leaderboard-my-position"
                >
                  <h2 id="leaderboard-my-position">Your position</h2>
                  <div className="leaderboard-personal-score">
                    <strong>#{number.format(myPosition.rank)}</strong>
                    <span>{formatXp(myPosition.xp)} XP</span>
                  </div>
                  {movement !== null && (
                    <p>
                      {movement > 0
                        ? `Up ${movement}`
                        : movement < 0
                          ? `Down ${-movement}`
                          : "Unchanged"}{" "}
                      from last period
                    </p>
                  )}
                  <p>
                    {board.nextXp === null
                      ? "Leading the leaderboard"
                      : `${formatXp(board.nextXp)} XP to overtake the next higher score`}
                  </p>
                  {board.myPage !== null && board.myPage <= 5000 && (
                    <Button asChild size="sm" variant="secondary">
                      <Link href={pageLink(board.myPage, true)}>
                        Jump to my position
                      </Link>
                    </Button>
                  )}
                </section>
              )}
            </div>
          )}
          {!myPosition && !archivePath && (
            <section
              id="my-ranking"
              className="leaderboard-personal leaderboard-unranked"
              aria-labelledby="leaderboard-my-position"
            >
              <h2 id="leaderboard-my-position">Your position</h2>
              <p>
                {board.joined
                  ? "Earn eligible XP in this category and period to enter the rankings."
                  : viewer.id
                    ? "Join the leaderboard to see your position."
                    : "Sign in and verify your session to see your position."}
              </p>
            </section>
          )}

          <section className="leaderboard-rankings" id="rankings">
            <div className="leaderboard-section-heading">
              <h2>Rankings</h2>
              <span>
                {number.format(resultCount)} {resultLabel}
                {resultCount === 1 ? "" : filters.q ? "es" : "s"}
              </span>
            </div>
            {board.rows.length > 0 ? (
              <>
                <RankingRows entries={board.rows} />
                <nav className="leaderboard-pages" aria-label="Ranking pages">
                  <span>
                    Page {page} of {pages}
                  </span>
                  <div className="leaderboard-actions">
                    {page > 1 && (
                      <Button asChild size="sm" variant="secondary">
                        <Link href={pageLink(page - 1)}>Previous</Link>
                      </Button>
                    )}
                    {page < Math.min(pages, 5000) && (
                      <Button asChild size="sm" variant="secondary">
                        <Link href={pageLink(page + 1)}>Next</Link>
                      </Button>
                    )}
                  </div>
                </nav>
              </>
            ) : (
              <RankingFeedback
                nested
                illustration={
                  filters.q ? "no-search-results" : "no-achievements"
                }
                title={
                  filters.q
                    ? "No learners match your search"
                    : "No ranked learners yet"
                }
                description={
                  filters.q
                    ? "Try another display name or public username."
                    : "Learners appear after joining publicly and earning eligible XP for this ranking."
                }
              >
                {filters.q && (
                  <Button asChild size="sm" variant="secondary">
                    <Link href={`${href}?${filterParams}#rankings`}>
                      Clear search
                    </Link>
                  </Button>
                )}
              </RankingFeedback>
            )}
          </section>
          {board.nearby.length > 1 && (
            <section aria-labelledby="leaderboard-nearby">
              <h2 id="leaderboard-nearby">Around you</h2>
              <RankingRows entries={board.nearby} nearby />
            </section>
          )}
        </>
      )}
    </RankingShell>
  )
}
