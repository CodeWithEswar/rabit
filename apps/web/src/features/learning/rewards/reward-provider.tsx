"use client"

import {
  computeLevelFromXp,
  findRankByKey,
  resolveRankForLevel,
  type ConfirmedRewardEvent,
  type RewardMotionPreference,
  type XpTransactionRecord,
} from "@rabit/progression"
import {
  AchievementBadge,
  Button,
  Dialog,
  LevelEmblem,
  XpProgressBar,
  toast,
} from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react"
import { publicEnv } from "@/config/env"
import { getSupabaseConfig } from "@/config/env-schema"
import { createSupabaseBrowserClient } from "@/lib/supabase/client"
import { aggregateRewardQueue } from "./reward-queue"

export interface XpHeaderSnapshot {
  authenticated: boolean
  userId: string | null
  totalXp: number
  currentLevel: number
  currentRankKey: string
  motionPreference: RewardMotionPreference
  recentTransactions: XpTransactionRecord[]
}

interface FloatingBurst {
  id: string
  xpAwarded: number
  startX: number
  startY: number
  targetX: number | null
  targetY: number | null
  reduced: boolean
}

interface RewardContextValue {
  snapshot: XpHeaderSnapshot
  indicatorPulse: boolean
  registerIndicatorTarget: (el: HTMLElement | null) => void
  refreshProgression: () => Promise<void>
  triggerConfirmedRewards: (
    rewards: readonly ConfirmedRewardEvent[],
    origin?: HTMLElement | DOMRect | null,
  ) => void
  triggerPlaygroundPreview: (
    rewards: readonly ConfirmedRewardEvent[],
    options?: {
      motionOverride?: RewardMotionPreference
      origin?: HTMLElement | DOMRect | null
    },
  ) => void
  setLocalMotionPreference: (pref: RewardMotionPreference) => void
}

const DEFAULT_SNAPSHOT: XpHeaderSnapshot = {
  authenticated: false,
  userId: null,
  totalXp: 0,
  currentLevel: 1,
  currentRankKey: "curious_learner",
  motionPreference: "full",
  recentTransactions: [],
}

const RewardContext = createContext<RewardContextValue | null>(null)

function isProtectedNonInterruptiveRoute(pathname: string): boolean {
  return (
    pathname.startsWith("/auth") ||
    pathname.startsWith("/onboarding") ||
    pathname.startsWith("/oauth")
  )
}

function resolveOriginCoords(
  origin?: HTMLElement | DOMRect | null,
): { x: number; y: number } {
  if (typeof window === "undefined") return { x: 240, y: 180 }
  if (origin && "getBoundingClientRect" in origin) {
    const rect = origin.getBoundingClientRect()
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
  }
  if (origin && "left" in origin) {
    return { x: origin.left + origin.width / 2, y: origin.top + origin.height / 2 }
  }
  return { x: window.innerWidth * 0.5, y: window.innerHeight * 0.42 }
}

export function RewardPresentationProvider({
  children,
}: {
  children: ReactNode
}) {
  const pathname = usePathname()
  const [snapshot, setSnapshot] = useState<XpHeaderSnapshot>(DEFAULT_SNAPSHOT)
  const [bursts, setBursts] = useState<FloatingBurst[]>([])
  const [indicatorPulse, setIndicatorPulse] = useState(false)
  const [activeCelebration, setActiveCelebration] =
    useState<ConfirmedRewardEvent | null>(null)
  const [liveAnnouncement, setLiveAnnouncement] = useState("")
  const [playgroundMotionOverride, setPlaygroundMotionOverride] =
    useState<RewardMotionPreference | null>(null)

  const indicatorElRef = useRef<HTMLElement | null>(null)
  const presentedIdsRef = useRef<Set<string>>(new Set())
  const refreshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const registerIndicatorTarget = useCallback((el: HTMLElement | null) => {
    indicatorElRef.current = el
  }, [])

  const effectiveMotion = useMemo<RewardMotionPreference>(() => {
    if (playgroundMotionOverride) return playgroundMotionOverride
    if (
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    ) {
      return snapshot.motionPreference === "minimal" ? "minimal" : "reduced"
    }
    return snapshot.motionPreference
  }, [playgroundMotionOverride, snapshot.motionPreference])

  const presentBatch = useCallback(
    (
      events: readonly ConfirmedRewardEvent[],
      options: {
        origin?: HTMLElement | DOMRect | null
        markPersistedSeen?: boolean
        updateBalanceOnlyIfGreater?: boolean
        motionOverride?: RewardMotionPreference
      } = {},
    ) => {
      if (events.length === 0) return
      const aggregated = aggregateRewardQueue(events, presentedIdsRef.current)
      if (!aggregated) return

      for (const id of aggregated.seenIds) {
        presentedIdsRef.current.add(id)
      }

      const motionMode = options.motionOverride ?? effectiveMotion

      setSnapshot((prev) => ({
        ...prev,
        totalXp:
          options.updateBalanceOnlyIfGreater &&
          aggregated.latestTotalXp < prev.totalXp
            ? prev.totalXp
            : aggregated.latestTotalXp,
        currentLevel: aggregated.latestLevel,
        currentRankKey: aggregated.latestRankKey,
      }))

      // Single accessible confirmation announcement (Section 114)
      if (aggregated.primaryCelebration) {
        const cel = aggregated.primaryCelebration
        const rankInfo = findRankByKey(cel.newRankKey)
        setLiveAnnouncement(
          `Level ${cel.newLevel} unlocked: ${rankInfo.name}. Total ${cel.newTotalXp} XP.`,
        )
      } else if (aggregated.totalXpAwarded > 0) {
        setLiveAnnouncement(
          `Earned +${aggregated.totalXpAwarded} XP. Total ${aggregated.latestTotalXp} XP.`,
        )
      }

      // Floating +XP & Particle / Energy Transfer burst (unless minimal mode)
      if (aggregated.totalXpAwarded > 0 && motionMode !== "minimal") {
        const start = resolveOriginCoords(options.origin)
        const targetRect = indicatorElRef.current?.getBoundingClientRect()
        const isVisibleTarget =
          Boolean(targetRect) &&
          targetRect!.width > 0 &&
          targetRect!.height > 0
        const burstId = `burst-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`

        setBursts((prev) => [
          ...prev.slice(-3),
          {
            id: burstId,
            xpAwarded: aggregated.totalXpAwarded,
            startX: start.x,
            startY: start.y,
            targetX: isVisibleTarget
              ? targetRect!.left + targetRect!.width / 2
              : null,
            targetY: isVisibleTarget
              ? targetRect!.top + targetRect!.height / 2
              : null,
            reduced: motionMode === "reduced",
          },
        ])

        const duration = motionMode === "reduced" ? 750 : 1480
        window.setTimeout(() => {
          setIndicatorPulse(true)
          window.setTimeout(() => setIndicatorPulse(false), 620)
        }, motionMode === "reduced" ? 80 : 760)

        window.setTimeout(() => {
          setBursts((prev) => prev.filter((b) => b.id !== burstId))
        }, duration)
      }

      // Toasts for achievements, milestones, objectives
      if (motionMode === "minimal" && aggregated.totalXpAwarded > 0) {
        toast.success(`+${aggregated.totalXpAwarded} XP confirmed`)
      } else {
        for (const t of aggregated.toastRewards) {
          toast.success(t.title, {
            description:
              t.xpAwarded > 0
                ? `${t.subtitle} (+${t.xpAwarded} XP)`
                : t.subtitle,
            icon:
              t.kind === "achievement_unlocked" ? (
                <AchievementBadge
                  emblemKey={t.badgeKey ?? "hex_foundation"}
                  rarity={t.rarity ?? "common"}
                  state="unlocked"
                  size={24}
                />
              ) : undefined,
          })
        }
      }

      // Level-up / Rank-up overlay (blocked on auth/onboarding/oauth routes & minimal mode)
      if (
        aggregated.primaryCelebration &&
        motionMode !== "minimal" &&
        !isProtectedNonInterruptiveRoute(pathname)
      ) {
        window.setTimeout(
          () => {
            setActiveCelebration(aggregated.primaryCelebration)
          },
          motionMode === "reduced" ? 60 : 640,
        )
      }

      if (options.markPersistedSeen) {
        const uuidIds = aggregated.seenIds.filter((id) =>
          /^[0-9a-f-]{36}$/i.test(id),
        )
        if (uuidIds.length > 0) {
          void fetch("/api/learning/rewards/seen", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ notificationIds: uuidIds }),
          }).catch(() => undefined)
        }
      }
    },
    [effectiveMotion, pathname],
  )

  const refreshProgression = useCallback(async () => {
    if (!getSupabaseConfig(publicEnv)) return
    try {
      const supabase = createSupabaseBrowserClient()
      const { data: sessionData } = await supabase.auth.getSession()
      if (!sessionData.session?.user) {
        setSnapshot(DEFAULT_SNAPSHOT)
        return
      }
      const { data: aalData } =
        await supabase.auth.mfa.getAuthenticatorAssuranceLevel()
      if (aalData?.currentLevel !== "aal2") {
        setSnapshot((prev) => ({
          ...prev,
          authenticated: true,
          userId: sessionData.session?.user?.id ?? null,
        }))
        return
      }

      const res = await fetch("/api/learning/summary?range=30d", {
        cache: "no-store",
      })
      if (!res.ok) return
      const payload = (await res.json()) as {
        progression: {
          userId: string
          totalXp: number
          currentLevel: number
          currentRankKey: string
          motionPreference: RewardMotionPreference
        }
        recentTransactions?: XpTransactionRecord[]
        unseenRewards?: ConfirmedRewardEvent[]
      }
      setSnapshot({
        authenticated: true,
        userId: payload.progression.userId,
        totalXp: payload.progression.totalXp,
        currentLevel: payload.progression.currentLevel,
        currentRankKey: payload.progression.currentRankKey,
        motionPreference: payload.progression.motionPreference,
        recentTransactions: (payload.recentTransactions ?? []).slice(0, 6),
      })

      if (payload.unseenRewards && payload.unseenRewards.length > 0) {
        // Cross-device/offline catchup: present compactly without stacking dialogs
        presentBatch(payload.unseenRewards, {
          markPersistedSeen: true,
          updateBalanceOnlyIfGreater: false,
        })
      }
    } catch {
      // Non-fatal progression header sync fallback
    }
  }, [presentBatch])

  // Initial load & Realtime subscription across devices/tabs/MCP mutations
  useEffect(() => {
    const config = getSupabaseConfig(publicEnv)
    if (!config) return

    const supabase = createSupabaseBrowserClient()
    let cancelled = false
    let setupSeq = 0
    let subscribedUserId: string | null = null
    let queue: Promise<void> = Promise.resolve()
    let channel: ReturnType<typeof supabase.channel> | null = null

    const tearDown = async (topic?: string) => {
      if (channel) {
        const current = channel
        channel = null
        await supabase.removeChannel(current)
      }
      if (topic && typeof supabase.getChannels === "function") {
        const expectedTopic = `realtime:${topic}`
        const leftovers = supabase
          .getChannels()
          .filter((c) => c.topic === expectedTopic || c.topic === topic)
        for (const stale of leftovers) {
          await supabase.removeChannel(stale)
        }
      }
      subscribedUserId = null
    }

    const subscribeForUser = (userId: string | null) => {
      const seq = ++setupSeq
      queue = queue
        .then(async () => {
          if (cancelled || seq !== setupSeq) return
          if (!userId) {
            await tearDown()
            if (!cancelled) setSnapshot(DEFAULT_SNAPSHOT)
            return
          }
          if (subscribedUserId === userId && channel) return

          const topic = `progression-sync:${userId}`
          await tearDown(topic)
          if (cancelled || seq !== setupSeq) return

          await refreshProgression()
          if (cancelled || seq !== setupSeq) return

          const nextChannel = supabase.channel(topic)
          nextChannel
            .on(
              "postgres_changes",
              {
                event: "INSERT",
                schema: "public",
                table: "reward_notifications",
                filter: `user_id=eq.${userId}`,
              },
              (payload) => {
                const row = payload.new as {
                  id?: string
                  event_type?: string
                  delivered_at?: string
                  payload?: Record<string, unknown>
                }
                if (!row.id || !row.payload) return
                const event: ConfirmedRewardEvent = {
                  transactionId: row.id,
                  kind:
                    (row.payload.kind as ConfirmedRewardEvent["kind"]) ??
                    "xp_gained",
                  xpAwarded: Number(row.payload.xpAwarded ?? 0),
                  previousTotalXp: Number(row.payload.previousTotalXp ?? 0),
                  newTotalXp: Number(row.payload.newTotalXp ?? 0),
                  previousLevel: Number(row.payload.previousLevel ?? 1),
                  newLevel: Number(row.payload.newLevel ?? 1),
                  previousRankKey: String(
                    row.payload.previousRankKey ?? "curious_learner",
                  ),
                  newRankKey: String(
                    row.payload.newRankKey ?? "curious_learner",
                  ),
                  title: String(row.payload.title ?? "XP earned"),
                  subtitle: String(row.payload.subtitle ?? ""),
                  badgeKey:
                    typeof row.payload.badgeKey === "string"
                      ? row.payload.badgeKey
                      : undefined,
                  rarity:
                    typeof row.payload.rarity === "string"
                      ? (row.payload.rarity as ConfirmedRewardEvent["rarity"])
                      : undefined,
                  createdAt: row.delivered_at ?? new Date().toISOString(),
                }
                presentBatch([event], {
                  markPersistedSeen: true,
                  updateBalanceOnlyIfGreater: true,
                })
                if (refreshTimerRef.current) {
                  clearTimeout(refreshTimerRef.current)
                }
                refreshTimerRef.current = setTimeout(() => {
                  void refreshProgression()
                }, 600)
              },
            )
            .on(
              "postgres_changes",
              {
                event: "UPDATE",
                schema: "public",
                table: "user_progression",
                filter: `user_id=eq.${userId}`,
              },
              (payload) => {
                const row = payload.new as {
                  total_xp?: number
                  current_level?: number
                  current_rank_key?: string
                  motion_preference?: RewardMotionPreference
                }
                if (typeof row.total_xp === "number") {
                  setSnapshot((prev) => ({
                    ...prev,
                    totalXp: row.total_xp!,
                    currentLevel: row.current_level ?? prev.currentLevel,
                    currentRankKey: row.current_rank_key ?? prev.currentRankKey,
                    motionPreference:
                      row.motion_preference ?? prev.motionPreference,
                  }))
                }
              },
            )

          if (cancelled || seq !== setupSeq) return
          channel = nextChannel
          subscribedUserId = userId
          nextChannel.subscribe()
        })
        .catch(() => {
          // Non-fatal realtime progression sync failure
        })
    }

    void supabase.auth.getSession().then(({ data }) => {
      if (!cancelled) {
        subscribeForUser(data.session?.user?.id ?? null)
      }
    })

    const { data: sub } = supabase.auth.onAuthStateChange((_ev, session) => {
      if (!cancelled) {
        subscribeForUser(session?.user?.id ?? null)
      }
    })

    return () => {
      cancelled = true
      setupSeq += 1
      if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current)
      sub.subscription.unsubscribe()
      if (channel) {
        const active = channel
        channel = null
        void supabase.removeChannel(active)
      }
    }
  }, [presentBatch, refreshProgression])

  const triggerConfirmedRewards = useCallback(
    (
      rewards: readonly ConfirmedRewardEvent[],
      origin?: HTMLElement | DOMRect | null,
    ) => {
      if (!rewards || rewards.length === 0) return
      presentBatch(rewards, {
        origin,
        markPersistedSeen: true,
        updateBalanceOnlyIfGreater: false,
      })
      if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current)
      refreshTimerRef.current = setTimeout(() => {
        void refreshProgression()
      }, 950)
    },
    [presentBatch, refreshProgression],
  )

  const triggerPlaygroundPreview = useCallback(
    (
      rewards: readonly ConfirmedRewardEvent[],
      options: {
        motionOverride?: RewardMotionPreference
        origin?: HTMLElement | DOMRect | null
      } = {},
    ) => {
      if (options.motionOverride) {
        setPlaygroundMotionOverride(options.motionOverride)
      } else {
        setPlaygroundMotionOverride(null)
      }
      // Playground previews use unique ephemeral IDs and NEVER write to Supabase
      const previewEvents = rewards.map((r, idx) => ({
        ...r,
        transactionId: `preview-${Date.now()}-${idx}`,
      }))
      presentBatch(previewEvents, {
        origin: options.origin,
        markPersistedSeen: false,
        updateBalanceOnlyIfGreater: false,
        motionOverride: options.motionOverride,
      })
    },
    [presentBatch],
  )

  const setLocalMotionPreference = useCallback(
    (pref: RewardMotionPreference) => {
      setSnapshot((prev) => ({ ...prev, motionPreference: pref }))
    },
    [],
  )

  const value = useMemo<RewardContextValue>(
    () => ({
      snapshot,
      indicatorPulse,
      registerIndicatorTarget,
      refreshProgression,
      triggerConfirmedRewards,
      triggerPlaygroundPreview,
      setLocalMotionPreference,
    }),
    [
      indicatorPulse,
      refreshProgression,
      registerIndicatorTarget,
      setLocalMotionPreference,
      snapshot,
      triggerConfirmedRewards,
      triggerPlaygroundPreview,
    ],
  )

  const celBreakdown = activeCelebration
    ? computeLevelFromXp(activeCelebration.newTotalXp)
    : null
  const celRank = activeCelebration
    ? resolveRankForLevel(activeCelebration.newLevel)
    : null
  const prevCelRank = activeCelebration
    ? findRankByKey(activeCelebration.previousRankKey)
    : null
  const isRankUp =
    activeCelebration?.kind === "rank_up" ||
    (activeCelebration !== null &&
      activeCelebration.previousRankKey !== activeCelebration.newRankKey)

  const celebrationBody = activeCelebration && celBreakdown && celRank && (
    <div
      className="rabit-reward-celebration"
      data-reduced={effectiveMotion === "reduced" ? "true" : undefined}
    >
      <div className="rabit-reward-spotlight" aria-hidden="true" />
      <span className="rabit-reward-kicker">
        {isRankUp ? "DEVELOPER RANK PROMOTED" : "LEVEL UNLOCKED"}
      </span>

      <div className="rabit-reward-emblem-stage">
        <LevelEmblem
          level={activeCelebration.newLevel}
          rank={celRank.name}
          variant={celRank.emblemVariant}
          size={128}
          animated={effectiveMotion === "full"}
        />
      </div>

      <h2 className="rabit-reward-title">Level {activeCelebration.newLevel}</h2>
      <p className="rabit-reward-rank">
        {isRankUp && prevCelRank
          ? `${prevCelRank.name} → ${celRank.name}`
          : celRank.name}
      </p>
      <p className="rabit-reward-desc">{celRank.description}</p>

      <div className="rabit-reward-progress-box">
        <div className="rabit-reward-progress-meta">
          <span>{activeCelebration.newTotalXp.toLocaleString()} total XP</span>
          <span>
            {celBreakdown.xpIntoLevel} / {celBreakdown.xpRequiredForCurrentLevel} XP
          </span>
        </div>
        <XpProgressBar
          currentXpIntoLevel={celBreakdown.xpIntoLevel}
          requiredXpForLevel={celBreakdown.xpRequiredForCurrentLevel}
          animated={effectiveMotion === "full"}
          label={`Level ${activeCelebration.newLevel} progression`}
        />
      </div>

      <div className="rabit-reward-actions">
        <Button
          variant="primary"
          onClick={() => setActiveCelebration(null)}
          leading={<Icon name="check" size={16} />}
        >
          Continue learning
        </Button>
        <Link
          href="/learning/progression"
          onClick={() => setActiveCelebration(null)}
        >
          <Button variant="outline">View progression</Button>
        </Link>
      </div>
    </div>
  )

  return (
    <RewardContext.Provider value={value}>
      {children}

      {/* Accessible single confirmation live region */}
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>

      {/* Viewport non-blocking Floating +XP, Radial Particles & Energy Transfer Overlay */}
      {bursts.length > 0 && (
        <div className="rabit-xp-overlay" aria-hidden="true">
          {bursts.map((burst) => {
            const dx =
              burst.targetX !== null ? burst.targetX - burst.startX : 0
            const dy =
              burst.targetY !== null ? burst.targetY - burst.startY : -44
            return (
              <div
                key={burst.id}
                className="rabit-xp-burst-origin"
                data-reduced={burst.reduced ? "true" : undefined}
                style={{ left: burst.startX, top: burst.startY }}
              >
                <div className="rabit-xp-floating-label">
                  +{burst.xpAwarded} XP
                </div>

                {!burst.reduced &&
                  Array.from({ length: 14 }).map((_, idx) => {
                    const angle = (idx / 14) * Math.PI * 2
                    const dist = 26 + (idx % 3) * 14
                    const shape =
                      idx % 3 === 0 ? "diamond" : idx % 2 === 0 ? "square" : "dot"
                    return (
                      <span
                        key={idx}
                        className="rabit-xp-particle"
                        data-shape={shape}
                        style={
                          {
                            "--px": `${Math.cos(angle) * dist}px`,
                            "--py": `${Math.sin(angle) * dist}px`,
                            "--pdelay": `${(idx % 4) * 28}ms`,
                          } as CSSProperties
                        }
                      />
                    )
                  })}

                {!burst.reduced &&
                  burst.targetX !== null &&
                  Array.from({ length: 6 }).map((_, idx) => (
                    <span
                      key={`tx-${idx}`}
                      className="rabit-xp-energy-particle"
                      style={
                        {
                          "--tx": `${dx}px`,
                          "--ty": `${dy}px`,
                          "--cx": `${dx * 0.45 + (idx - 2.5) * 16}px`,
                          "--cy": `${Math.min(dy * 0.3, -48) - (idx % 3) * 14}px`,
                          "--tdelay": `${260 + idx * 55}ms`,
                        } as CSSProperties
                      }
                    />
                  ))}
              </div>
            )
          })}
        </div>
      )}

      {/* Desktop Dialog / Mobile Bottom Sheet Celebration (auto via responsiveSheet) */}
      <Dialog
        title="Progression Milestone"
        description="Authoritative Rabit progression advancement."
        open={Boolean(activeCelebration)}
        onOpenChange={(open) => {
          if (!open) setActiveCelebration(null)
        }}
        responsiveSheet
      >
        {celebrationBody}
      </Dialog>
    </RewardContext.Provider>
  )
}

export function useRewards(): RewardContextValue {
  const ctx = useContext(RewardContext)
  if (!ctx) {
    return {
      snapshot: DEFAULT_SNAPSHOT,
      indicatorPulse: false,
      registerIndicatorTarget: () => undefined,
      refreshProgression: async () => undefined,
      triggerConfirmedRewards: () => undefined,
      triggerPlaygroundPreview: () => undefined,
      setLocalMotionPreference: () => undefined,
    }
  }
  return ctx
}
