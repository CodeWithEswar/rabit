"use client"

import {
  AchievementBadge,
  Button,
  Dialog,
  Input,
  SelectField,
  toast,
} from "@rabit/ui"
import type { IconName } from "@rabit/ui/icons"
import { useMemo, useState } from "react"
import type { EnrichedAchievementItem, LearningDashboardPayload } from "../types"
import { LearningShell } from "./learning-shell"

export function AchievementsGalleryView({
  data,
}: {
  data: LearningDashboardPayload
}) {
  const [achievements, setAchievements] = useState(data.achievements)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [rarityFilter, setRarityFilter] = useState<string>("all")
  const [sortBy, setSortBy] = useState<string>("default")
  const [selected, setSelected] = useState<EnrichedAchievementItem | null>(null)
  const [savingShowcase, setSavingShowcase] = useState(false)

  const showcasedKeys = useMemo(
    () =>
      achievements
        .filter((a) => a.status === "unlocked" && a.isShowcased)
        .sort((a, b) => (a.showcaseOrder ?? 99) - (b.showcaseOrder ?? 99))
        .map((a) => a.key),
    [achievements],
  )

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    const list = achievements.filter((item) => {
      if (statusFilter !== "all" && item.status !== statusFilter) return false
      if (rarityFilter !== "all" && item.rarity !== rarityFilter) return false
      if (q && !item.name.toLowerCase().includes(q) && !item.description.toLowerCase().includes(q)) {
        return false
      }
      return true
    })
    if (sortBy === "recent") {
      return [...list].sort((a, b) => {
        if (a.unlockedAt && b.unlockedAt) {
          return b.unlockedAt.localeCompare(a.unlockedAt)
        }
        return a.unlockedAt ? -1 : b.unlockedAt ? 1 : 0
      })
    }
    return list
  }, [achievements, rarityFilter, search, sortBy, statusFilter])

  const toggleShowcase = async (key: string) => {
    const next = showcasedKeys.includes(key)
      ? showcasedKeys.filter((k) => k !== key)
      : showcasedKeys.length < 6
        ? [...showcasedKeys, key]
        : null

    if (!next) {
      toast.error("Maximum 6 achievements can be showcased on your profile")
      return
    }

    setSavingShowcase(true)
    try {
      const res = await fetch("/api/learning/preferences", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ showcasedKeys: next }),
      })
      if (res.ok) {
        setAchievements((prev) =>
          prev.map((a) => ({
            ...a,
            isShowcased: next.includes(a.key),
            showcaseOrder: next.includes(a.key) ? next.indexOf(a.key) : null,
          })),
        )
        setSelected((prev) =>
          prev && prev.key === key
            ? { ...prev, isShowcased: next.includes(key) }
            : prev,
        )
        toast.success("Achievement showcase updated")
      }
    } finally {
      setSavingShowcase(false)
    }
  }

  return (
    <LearningShell
      title="Achievements"
      breadcrumb={[
        { label: "Learning", href: "/learning" },
        { label: "Achievements" },
      ]}
      roadmaps={data.roadmaps}
      dueRevisionsCount={data.revisions.dueCount + data.revisions.overdueCount}
    >
      <div className="rabit-ws-stack">
        <div className="rabit-ws-bevel">
          <div className="rabit-ws-bevel-inner rabit-ws-stack">
            <div className="rabit-ws-hero">
              <div>
                <span className="rabit-ws-kicker">
                  Original engraved geometric badges
                </span>
                <h1 className="rabit-ws-title">
                  {data.unlockedAchievementsCount} of {achievements.length} unlocked
                </h1>
                <p className="rabit-ws-subtitle">
                  Showcase up to 6 unlocked badges on your optional public developer profile ({showcasedKeys.length}/6 selected).
                </p>
              </div>
            </div>

            <div className="rabit-ws-pill-row" style={{ flexWrap: "wrap", gap: "0.6rem" }}>
              <div style={{ minWidth: "min(200px, 100%)", flex: "1 1 200px" }}>
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search achievements…"
                  aria-label="Search achievements"
                />
              </div>
              <SelectField
                label="Filter status"
                value={statusFilter}
                onValueChange={setStatusFilter}
                options={[
                  { value: "all", label: "All states" },
                  { value: "unlocked", label: "Unlocked" },
                  { value: "in_progress", label: "In progress" },
                  { value: "locked", label: "Locked" },
                ]}
              />
              <SelectField
                label="Filter rarity"
                value={rarityFilter}
                onValueChange={setRarityFilter}
                options={[
                  { value: "all", label: "All rarities" },
                  { value: "common", label: "Common" },
                  { value: "uncommon", label: "Uncommon" },
                  { value: "rare", label: "Rare" },
                  { value: "epic", label: "Epic" },
                  { value: "legendary", label: "Legendary" },
                ]}
              />
              <SelectField
                label="Sort achievements"
                value={sortBy}
                onValueChange={setSortBy}
                options={[
                  { value: "default", label: "Catalog order" },
                  { value: "recent", label: "Recent unlock" },
                ]}
              />
            </div>
          </div>
        </div>

        <div className="rabit-ach-grid">
          {filtered.map((item) => {
            const visualState =
              item.status === "unlocked"
                ? "unlocked"
                : item.isSecret
                  ? "secret"
                  : item.status
            return (
              <button
                key={item.key}
                type="button"
                className="rabit-ach-card"
                data-unlocked={item.status === "unlocked" ? "true" : undefined}
                onClick={() => setSelected(item)}
              >
                <AchievementBadge
                  emblemKey={item.emblemKey}
                  iconName={(item.iconKey as IconName) || "award"}
                  rarity={item.rarity}
                  state={visualState}
                  progressRatio={
                    item.targetValue > 0 ? item.currentValue / item.targetValue : 0
                  }
                  size={64}
                  label={item.name}
                />
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div className="rabit-ws-pill-row" style={{ marginBottom: "0.25rem" }}>
                    <span className="rabit-ws-pill">{item.rarity}</span>
                    {item.isShowcased && (
                      <span className="rabit-ws-pill">Showcased</span>
                    )}
                  </div>
                  <strong style={{ display: "block", fontSize: "0.92rem" }}>
                    {item.name}
                  </strong>
                  <p className="rabit-ws-subtitle" style={{ marginTop: "0.2rem" }}>
                    {item.description}
                  </p>
                  <small style={{ color: "var(--text-muted)", fontVariantNumeric: "tabular-nums" }}>
                    {item.status === "unlocked"
                      ? `Unlocked ${item.unlockedAt ? new Date(item.unlockedAt).toLocaleDateString() : ""} · +${item.xpBonus} XP`
                      : `${item.currentValue} / ${item.targetValue}`}
                  </small>
                </div>
              </button>
            )
          })}
        </div>

        <Dialog
          open={Boolean(selected)}
          onOpenChange={(open) => {
            if (!open) setSelected(null)
          }}
          title={selected?.name ?? "Achievement"}
          description={selected?.description}
          responsiveSheet
        >
          {selected && (
            <div className="rabit-ws-stack" style={{ alignItems: "center", textAlign: "center" }}>
              <AchievementBadge
                emblemKey={selected.emblemKey}
                iconName={(selected.iconKey as IconName) || "award"}
                rarity={selected.rarity}
                state={
                  selected.status === "unlocked"
                    ? "unlocked"
                    : selected.isSecret
                      ? "secret"
                      : selected.status
                }
                progressRatio={selected.currentValue / Math.max(1, selected.targetValue)}
                size={128}
                animated={selected.status === "unlocked"}
              />
              <div className="rabit-ws-pill-row">
                <span className="rabit-ws-pill">{selected.category}</span>
                <span className="rabit-ws-pill">{selected.rarity}</span>
                <span className="rabit-ws-pill">+{selected.xpBonus} XP</span>
              </div>
              <p className="rabit-ws-subtitle">
                {selected.status === "unlocked"
                  ? `Unlocked on ${selected.unlockedAt ? new Date(selected.unlockedAt).toLocaleString() : "record"}.`
                  : `Progress: ${selected.currentValue} / ${selected.targetValue}`}
              </p>
              {selected.status === "unlocked" && (
                <Button
                  variant={selected.isShowcased ? "outline" : "primary"}
                  loading={savingShowcase}
                  loadingText="Updating showcase…"
                  onClick={() => void toggleShowcase(selected.key)}
                >
                  {selected.isShowcased ? "Remove from showcase" : "Add to profile showcase"}
                </Button>
              )}
            </div>
          )}
        </Dialog>
      </div>
    </LearningShell>
  )
}
