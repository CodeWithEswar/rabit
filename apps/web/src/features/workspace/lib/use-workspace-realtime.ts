"use client"

import { useQueryClient } from "@tanstack/react-query"
import { useEffect, useRef } from "react"
import { createSupabaseBrowserClient } from "@/lib/supabase/client"

export const workspaceKeys = {
  all: ["workspace"] as const,
  article: (articleKey: string) =>
    ["workspace", "article", articleKey] as const,
  summary: (range = "12w") => ["workspace", "summary", range] as const,
  notebooks: () => ["workspace", "notebooks"] as const,
  folders: (notebookId?: string) =>
    ["workspace", "folders", notebookId ?? "all"] as const,
  notes: (filter = "all") => ["workspace", "notes", filter] as const,
  note: (noteId: string) => ["workspace", "note", noteId] as const,
  bookmarks: () => ["workspace", "bookmarks"] as const,
  collections: () => ["workspace", "collections"] as const,
  collection: (id: string) => ["workspace", "collection", id] as const,
  highlights: (articleKey?: string) =>
    ["workspace", "highlights", articleKey ?? "all"] as const,
  history: () => ["workspace", "history"] as const,
  progress: () => ["workspace", "progress"] as const,
  study: () => ["workspace", "study"] as const,
  planner: () => ["workspace", "planner"] as const,
  graph: () => ["workspace", "graph"] as const,
  preferences: () => ["workspace", "preferences"] as const,
  proposals: () => ["workspace", "proposals"] as const,
  trash: () => ["workspace", "trash"] as const,
}

const SYNC_TABLES = [
  "notebooks",
  "notebook_folders",
  "notes",
  "bookmarks",
  "collections",
  "collection_items",
  "article_highlights",
  "learning_progress",
  "study_sessions",
  "study_tasks",
  "workspace_preferences",
  "workspace_mutation_proposals",
] as const

export function useWorkspaceRealtime(options?: {
  onRemoteNoteChange?: (noteId: string) => void
}) {
  const queryClient = useQueryClient()
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const noteCallbackRef = useRef(options?.onRemoteNoteChange)

  useEffect(() => {
    noteCallbackRef.current = options?.onRemoteNoteChange
  }, [options?.onRemoteNoteChange])

  useEffect(() => {
    const supabase = createSupabaseBrowserClient()
    let cancelled = false
    let setupSeq = 0
    let subscribedUserId: string | null = null
    let queue: Promise<void> = Promise.resolve()
    let channel: ReturnType<typeof supabase.channel> | null = null

    const scheduleInvalidate = () => {
      if (timerRef.current) clearTimeout(timerRef.current)
      timerRef.current = setTimeout(() => {
        if (!cancelled) {
          void queryClient.invalidateQueries({ queryKey: workspaceKeys.all })
        }
      }, 280)
    }

    async function tearDown() {
      if (channel) {
        const current = channel
        channel = null
        await supabase.removeChannel(current)
      }
      subscribedUserId = null
    }

    function reconcile(nextUserId: string | null) {
      const seq = ++setupSeq
      queue = queue.then(async () => {
        if (cancelled || seq !== setupSeq) return
        if (!nextUserId) {
          await tearDown()
          return
        }
        if (subscribedUserId === nextUserId && channel) return
        await tearDown()
        if (cancelled || seq !== setupSeq) return

        const nextChannel = supabase.channel(`workspace-sync:${nextUserId}`)
        for (const table of SYNC_TABLES) {
          nextChannel.on(
            "postgres_changes",
            {
              event: "*",
              schema: "public",
              table,
              filter: `user_id=eq.${nextUserId}`,
            },
            (payload) => {
              if (table === "notes") {
                const row = (payload.new || payload.old) as {
                  id?: string
                } | null
                if (row?.id) noteCallbackRef.current?.(row.id)
              }
              scheduleInvalidate()
            },
          )
        }
        if (cancelled || seq !== setupSeq) return
        channel = nextChannel
        subscribedUserId = nextUserId
        nextChannel.subscribe()
      })
    }

    void supabase.auth.getSession().then(({ data }) => {
      if (!cancelled) reconcile(data.session?.user.id ?? null)
    })

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        reconcile(session?.user.id ?? null)
      },
    )

    return () => {
      cancelled = true
      setupSeq += 1
      if (timerRef.current) clearTimeout(timerRef.current)
      listener.subscription.unsubscribe()
      void tearDown()
    }
  }, [queryClient])
}
