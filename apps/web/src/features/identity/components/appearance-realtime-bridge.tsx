"use client"

import { useEffect } from "react"
import { Button } from "@rabit/ui"
import { publicEnv } from "@/config/env"
import { getSupabaseConfig } from "@/config/env-schema"
import {
  APPEARANCE_SYNC_CHANNEL,
  applyCloudAppearanceToStudio,
  broadcastAppearanceRevision,
  fetchAndReconcileCloudAppearance,
  useAppearanceSyncStore,
} from "@/features/identity/appearance-sync"
import { useAppearance } from "@/hooks/use-appearance"
import { createSupabaseBrowserClient } from "@/lib/supabase/client"

export function AppearanceRealtimeBridge() {
  const { setPreference } = useAppearance()
  const pendingExternalUpdate = useAppearanceSyncStore(
    (s) => s.pendingExternalUpdate,
  )
  const dismissPendingUpdate = useAppearanceSyncStore(
    (s) => s.dismissPendingUpdate,
  )
  const setLastKnownRevision = useAppearanceSyncStore(
    (s) => s.setLastKnownRevision,
  )
  const setPendingExternalUpdate = useAppearanceSyncStore(
    (s) => s.setPendingExternalUpdate,
  )
  const setStatus = useAppearanceSyncStore((s) => s.setStatus)

  useEffect(() => {
    const config = getSupabaseConfig(publicEnv)
    if (!config) return

    let cancelled = false
    let setupSeq = 0
    let subscribedUserId: string | null = null
    let setupQueue: Promise<void> = Promise.resolve()
    const supabase = createSupabaseBrowserClient()
    let realtimeChannel: ReturnType<typeof supabase.channel> | null = null
    let bc: BroadcastChannel | null = null

    async function clearRealtimeChannel() {
      const ch = realtimeChannel
      realtimeChannel = null
      subscribedUserId = null
      if (ch) {
        await supabase.removeChannel(ch)
      }
    }

    function scheduleSetup(userId: string | null) {
      const seq = ++setupSeq
      setupQueue = setupQueue
        .catch(() => undefined)
        .then(async () => {
          if (cancelled || seq !== setupSeq) return

          if (!userId) {
            await clearRealtimeChannel()
            if (!cancelled && seq === setupSeq) {
              setStatus("idle")
            }
            return
          }

          if (subscribedUserId === userId && realtimeChannel) {
            return
          }

          await clearRealtimeChannel()
          if (cancelled || seq !== setupSeq) return

          if (typeof supabase.getChannels === "function") {
            const staleTopics = new Set([
              `appearance-sync:${userId}`,
              `realtime:appearance-sync:${userId}`,
            ])
            const stale = supabase
              .getChannels()
              .filter((ch) => staleTopics.has(ch.topic))
            for (const ch of stale) {
              await supabase.removeChannel(ch)
            }
          }
          if (cancelled || seq !== setupSeq) return

          const { data: aalData } =
            await supabase.auth.mfa.getAuthenticatorAssuranceLevel()
          if (
            cancelled ||
            seq !== setupSeq ||
            aalData?.currentLevel !== "aal2"
          ) {
            if (!cancelled && seq === setupSeq) {
              setStatus("idle")
            }
            return
          }

          subscribedUserId = userId
          realtimeChannel = supabase
            .channel(`appearance-sync:${userId}`)
            .on(
              "postgres_changes",
              {
                event: "*",
                schema: "public",
                table: "user_appearance_preferences",
                filter: `user_id=eq.${userId}`,
              },
              (payload) => {
                const nextRev =
                  typeof (payload.new as { revision?: unknown })?.revision ===
                  "number"
                    ? ((payload.new as { revision: number }).revision ?? 0)
                    : null
                void fetchAndReconcileCloudAppearance({ setPreference }).then(
                  (result) => {
                    if (result === "applied" && nextRev !== null) {
                      broadcastAppearanceRevision(nextRev)
                    }
                  },
                )
              },
            )
            .subscribe((state) => {
              if (!cancelled && seq === setupSeq && state === "SUBSCRIBED") {
                setStatus("subscribed")
              }
            })
        })
    }

    if (typeof BroadcastChannel !== "undefined") {
      try {
        bc = new BroadcastChannel(APPEARANCE_SYNC_CHANNEL)
        bc.onmessage = (event) => {
          const data = event.data as { type?: string; revision?: number } | null
          if (data?.type !== "appearance:updated") return
          const known = useAppearanceSyncStore.getState().lastKnownRevision
          if (
            typeof data.revision === "number" &&
            known !== null &&
            data.revision <= known
          ) {
            return
          }
          void fetchAndReconcileCloudAppearance({ setPreference })
        }
      } catch {
        bc = null
      }
    }

    void supabase.auth.getUser().then(({ data }) => {
      if (cancelled || !data.user) return
      scheduleSetup(data.user.id)
    })

    const { data: authSub } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (cancelled) return
        scheduleSetup(session?.user?.id ?? null)
      },
    )

    return () => {
      cancelled = true
      setupSeq += 1
      authSub.subscription.unsubscribe()
      if (realtimeChannel) {
        const ch = realtimeChannel
        realtimeChannel = null
        subscribedUserId = null
        void supabase.removeChannel(ch)
      }
      bc?.close()
    }
  }, [setPreference, setStatus])

  if (!pendingExternalUpdate) return null

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed right-4 bottom-4 z-50 flex max-w-sm flex-col gap-2 rounded-lg border border-border bg-card p-3.5 shadow-lg"
    >
      <div className="text-sm font-medium text-foreground">
        External appearance update available
      </div>
      <p className="text-xs text-muted-foreground">
        Cloud revision #{pendingExternalUpdate.revision} was committed while
        your local Theme Studio draft has unsaved changes.
      </p>
      <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
        <Button size="sm" variant="outline" onClick={dismissPendingUpdate}>
          Keep local draft
        </Button>
        <Button
          size="sm"
          variant="primary"
          onClick={() => {
            applyCloudAppearanceToStudio({
              cloudAppearance: pendingExternalUpdate.cloudAppearance,
              cloudThemes: pendingExternalUpdate.cloudThemes,
              favoriteBuiltins: pendingExternalUpdate.favoriteBuiltins,
              setPreference,
            })
            setLastKnownRevision(pendingExternalUpdate.revision)
            setPendingExternalUpdate(null)
          }}
        >
          Apply update
        </Button>
      </div>
    </div>
  )
}
