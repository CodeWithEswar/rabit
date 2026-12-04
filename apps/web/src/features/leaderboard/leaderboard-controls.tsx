"use client"

import {
  Button,
  Dialog,
  Popover,
  SearchInput,
  SelectField,
  toast,
} from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useEffect, useRef, useState, useTransition } from "react"
import { useRegisterContextualCommands } from "@/features/search/context"
import { categoryLabels, periodLabels, type BoardFilters } from "./filters"

export function LeaderboardRetry() {
  const router = useRouter()
  const [pending, startTransition] = useTransition()

  return (
    <Button
      size="sm"
      variant="secondary"
      loading={pending}
      onClick={() => startTransition(() => router.refresh())}
    >
      <Icon name="refresh" size={16} /> Retry
    </Button>
  )
}

export function LeaderboardControls({
  filters,
  archived,
  periodDetails,
}: {
  filters: BoardFilters
  archived: boolean
  periodDetails?: string
}) {
  const path = usePathname()
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [filterOpen, setFilterOpen] = useState(false)
  const search = useRef<HTMLInputElement>(null)
  const delay = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  function refresh() {
    startTransition(() => router.refresh())
  }

  useRegisterContextualCommands("leaderboard", [
    {
      id: "cmd:leaderboard:refresh",
      kind: "command",
      domain: "commands",
      title: "Refresh Leaderboard",
      breadcrumb: "Community / Leaderboard",
      category: "Community",
      icon: "refresh",
      score: 12,
      sourceWeight: 12,
      keywords: ["ranking", "refresh", "leaderboard"],
      run: refresh,
    },
  ])

  useEffect(() => () => clearTimeout(delay.current), [])
  useEffect(() => {
    if (search.current && document.activeElement !== search.current)
      search.current.value = filters.q
  }, [filters.q])

  function navigate(patch: Partial<BoardFilters>, replace = false) {
    clearTimeout(delay.current)
    const { period, category, q } = { ...filters, ...patch }
    const params = new URLSearchParams({ category })
    if (!archived) params.set("period", period)
    if (q) params.set("q", q.trim())
    startTransition(() => {
      if (replace) router.replace(`${path}?${params}`, { scroll: false })
      else router.push(`${path}?${params}`, { scroll: false })
    })
  }

  function selectCategory(value: string) {
    navigate({
      category: value as BoardFilters["category"],
      q: search.current?.value,
    })
    setFilterOpen(false)
  }
  function selectPeriod(value: string) {
    navigate({
      period: value as BoardFilters["period"],
      q: search.current?.value,
    })
    setFilterOpen(false)
  }

  const selects = (
    <>
      {!archived && (
        <SelectField
          size="sm"
          label="Ranking period"
          value={filters.period}
          valueLabel={periodLabels[filters.period]}
          onValueChange={selectPeriod}
          options={Object.entries(periodLabels).map(([value, label]) => ({
            value,
            label,
          }))}
        />
      )}
      <SelectField
        size="sm"
        label="Ranking category"
        value={filters.category}
        valueLabel={categoryLabels[filters.category]}
        onValueChange={selectCategory}
        options={Object.entries(categoryLabels).map(([value, label]) => ({
          value,
          label,
        }))}
      />
    </>
  )

  return (
    <div className="leaderboard-toolbar" aria-busy={pending}>
      <div className="leaderboard-desktop-filters">{selects}</div>
      <div className="leaderboard-mobile-filters">
        <Dialog
          responsiveSheet
          title="Ranking filters"
          open={filterOpen}
          onOpenChange={setFilterOpen}
          trigger={
            <Button size="sm" variant="secondary">
              <Icon name="filter" size={16} /> Filters
            </Button>
          }
        >
          <div className="leaderboard-drawer-filters">{selects}</div>
        </Dialog>
      </div>
      <div className="leaderboard-filter-summary">
        <span className="leaderboard-current-filters">
          {periodLabels[filters.period]} · {categoryLabels[filters.category]}
        </span>
        {periodDetails && (
          <span className="leaderboard-period-details">{periodDetails}</span>
        )}
      </div>
      <form
        className="leaderboard-search"
        onSubmit={(event) => {
          event.preventDefault()
          navigate({ q: search.current?.value ?? "" })
        }}
      >
        <SearchInput
          ref={search}
          aria-label="Find learner"
          placeholder="Find…"
          defaultValue={filters.q}
          maxLength={80}
          onChange={(event) => {
            clearTimeout(delay.current)
            const q = event.currentTarget.value.trim()
            delay.current = setTimeout(() => navigate({ q }, true), 350)
          }}
        />
      </form>
      <Popover
        align="end"
        trigger={
          <Button size="sm" variant="ghost" aria-label="How rankings work">
            <Icon name="info" size={16} />
          </Button>
        }
      >
        <div className="leaderboard-explainer">
          <strong>How rankings work</strong>
          <p>
            Scores come from eligible XP recorded within the selected period.
            Periods start and end at midnight UTC. Weeks start on Monday.
          </p>
          <p>
            Equal scores share a rank. The next rank skips the tied places.
            Archived ranks reflect the captured results, so hidden entries can
            leave gaps.
          </p>
        </div>
      </Popover>
      <Button
        size="sm"
        variant="ghost"
        aria-label="Refresh rankings"
        disabled={pending}
        onClick={refresh}
      >
        <Icon name="refresh" size={16} />
      </Button>
    </div>
  )
}

export function ParticipationControl({
  joined,
  verified,
  gate,
  name,
  defaultOpen,
}: {
  joined: boolean
  verified: boolean
  gate: { href: string; label: string }
  name: string | null
  defaultOpen?: boolean
}) {
  const router = useRouter()
  const [open, setOpen] = useState(defaultOpen ?? false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState("")

  async function update(join: boolean) {
    setPending(true)
    setError("")
    try {
      const response = await fetch("/api/leaderboard/preferences", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ joined: join }),
      })
      if (!response.ok)
        throw new Error("Could not update participation. Please try again.")
      setOpen(false)
      router.refresh()
      toast.success(join ? "Joined the leaderboard" : "Left the leaderboard")
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Could not update participation.",
      )
    } finally {
      setPending(false)
    }
  }

  if (!verified)
    return (
      <Button size="sm" variant="secondary" asChild>
        <Link href={gate.href} aria-label={gate.label}>
          <Icon name="user" size={16} />
          <span className="leaderboard-shell-action-label">{gate.label}</span>
        </Link>
      </Button>
    )

  return (
    <Dialog
      responsiveSheet
      title="Leaderboard participation"
      open={open}
      onOpenChange={setOpen}
      trigger={
        <Button
          size="sm"
          variant={joined ? "secondary" : "primary"}
          aria-label={joined ? "Manage participation" : "Join leaderboard"}
        >
          <Icon name={joined ? "settings" : "user"} size={16} />
          <span className="leaderboard-shell-action-label">
            {joined ? "Manage participation" : "Join leaderboard"}
          </span>
        </Button>
      }
    >
      <div className="leaderboard-participation">
        <p>
          Joining makes your display name, avatar, ranking, and eligible XP
          public. Level, title, and profile links follow your progression
          privacy preferences.
        </p>
        {name && (
          <p>
            Display name <strong>{name}</strong>
          </p>
        )}
        <p>
          You can leave any time. Your ranking and archived entries will be
          hidden publicly and your private XP stays in your account.
        </p>
        <Link href="/learning/progression">Progression privacy settings</Link>
        {error && <p role="alert">{error}</p>}
        <Button
          size="sm"
          variant={joined ? "secondary" : "primary"}
          disabled={pending}
          onClick={() => void update(!joined)}
        >
          {pending ? "Saving…" : joined ? "Leave leaderboard" : "Join publicly"}
        </Button>
      </div>
    </Dialog>
  )
}
