"use client"

import { computeLevelFromXp, findRankByKey } from "@rabit/progression"
import {
  Button,
  LevelEmblem,
  Popover,
  XpCounter,
  XpProgressBar,
} from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import { useRewards } from "./reward-provider"

export function HeaderXpIndicator() {
  const { snapshot, indicatorPulse, registerIndicatorTarget } = useRewards()
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    registerIndicatorTarget(triggerRef.current)
    return () => registerIndicatorTarget(null)
  }, [registerIndicatorTarget, snapshot.authenticated])

  if (!snapshot.authenticated || !snapshot.userId) {
    return null
  }

  const breakdown = computeLevelFromXp(snapshot.totalXp)
  const rank = findRankByKey(snapshot.currentRankKey)

  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
      align="end"
      className="rabit-xp-popover"
      trigger={
        <button
          ref={triggerRef}
          type="button"
          className="rabit-header-xp-pill"
          data-pulse={indicatorPulse ? "true" : undefined}
          aria-label={`Level ${breakdown.level} ${rank.name}, ${breakdown.totalXp} XP. Open progression summary.`}
        >
          <LevelEmblem
            level={breakdown.level}
            variant={rank.emblemVariant}
            size={24}
            showLevel={false}
          />
          <span className="rabit-header-xp-desktop">
            <XpCounter
              value={breakdown.totalXp}
              suffix=" XP"
              reducedMotion={snapshot.motionPreference !== "full"}
              className="rabit-header-xp-value"
            />
            <span className="rabit-header-xp-mini-bar">
              <XpProgressBar
                size="xs"
                currentXpIntoLevel={breakdown.xpIntoLevel}
                requiredXpForLevel={breakdown.xpRequiredForCurrentLevel}
                animated={false}
                label="Header XP level progress"
              />
            </span>
          </span>
          <span className="rabit-header-xp-mobile">L{breakdown.level}</span>
        </button>
      }
    >
      <div className="rabit-xp-popover-body">
        <div className="rabit-xp-popover-head">
          <LevelEmblem
            level={breakdown.level}
            rank={rank.name}
            variant={rank.emblemVariant}
            size={48}
          />
          <div style={{ minWidth: 0, flex: 1 }}>
            <div className="rabit-xp-popover-level">
              Level {breakdown.level} · {rank.name}
            </div>
            <div className="rabit-xp-popover-sub">
              {breakdown.totalXp.toLocaleString()} total XP ·{" "}
              {breakdown.xpToNextLevel} XP to Level {breakdown.level + 1}
            </div>
          </div>
        </div>

        <div className="rabit-xp-popover-meter">
          <div className="rabit-xp-popover-meter-labels">
            <span>Level progress</span>
            <span>
              {breakdown.xpIntoLevel} / {breakdown.xpRequiredForCurrentLevel} XP
            </span>
          </div>
          <XpProgressBar
            size="sm"
            currentXpIntoLevel={breakdown.xpIntoLevel}
            requiredXpForLevel={breakdown.xpRequiredForCurrentLevel}
            animated={snapshot.motionPreference === "full"}
          />
        </div>

        <div className="rabit-xp-popover-recent">
          <span className="rabit-xp-popover-section">Recent XP ledger</span>
          {snapshot.recentTransactions.length === 0 ? (
            <p className="rabit-xp-popover-empty">
              Complete a topic, due revision, or 15-minute focus session to earn
              your first XP.
            </p>
          ) : (
            <ul className="rabit-xp-popover-list">
              {snapshot.recentTransactions.slice(0, 4).map((tx) => (
                <li key={tx.id} className="rabit-xp-popover-row">
                  <span className="rabit-xp-popover-reason">{tx.reason}</span>
                  <span className="rabit-xp-popover-delta">
                    {tx.amount > 0 ? `+${tx.amount}` : tx.amount} XP
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rabit-xp-popover-footer">
          <Link href="/learning" onClick={() => setOpen(false)}>
            <Button size="sm" variant="outline">
              Learning Hub
            </Button>
          </Link>
          <Link href="/learning/progression" onClick={() => setOpen(false)}>
            <Button
              size="sm"
              variant="primary"
              trailing={<Icon name="arrow" size={16} />}
            >
              Open progression
            </Button>
          </Link>
        </div>
      </div>
    </Popover>
  )
}
