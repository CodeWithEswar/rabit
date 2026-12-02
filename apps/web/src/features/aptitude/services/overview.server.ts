import "server-only"

import {
  listPublishedLessonsForTopic,
  type AptitudeLesson,
} from "@rabit/aptitude-engine"
import type { LearningProgressState } from "@rabit/workspace"
import { getServerIdentityContext } from "@/features/identity/identity.server"
import { createSupabaseServerClient } from "@/lib/supabase/server"

export interface AptitudePersonalSnapshot {
  authenticated: boolean
  completedLessonsCount: number
  inProgressLessonsCount: number
  totalPublishedLessons: number
  progressByLessonKey: ReadonlyMap<string, LearningProgressState>
  continueLesson: AptitudeLesson | null
  dueRevisionsCount: number
  bookmarkedLessonsCount: number
}

export async function getAptitudePersonalSnapshot(): Promise<AptitudePersonalSnapshot> {
  const lessons = listPublishedLessonsForTopic("time-speed-distance")
  const identity = await getServerIdentityContext()

  if (!identity.user) {
    return {
      authenticated: false,
      completedLessonsCount: 0,
      inProgressLessonsCount: 0,
      totalPublishedLessons: lessons.length,
      progressByLessonKey: new Map(),
      continueLesson: null,
      dueRevisionsCount: 0,
      bookmarkedLessonsCount: 0,
    }
  }

  try {
    const supabase = await createSupabaseServerClient()
    const [progressRes, revRes, bmRes] = await Promise.all([
      supabase
        .from("learning_progress")
        .select("article_key, status")
        .eq("user_id", identity.user.id)
        .like("article_key", "aptitude.%"),
      supabase
        .from("revision_items")
        .select("article_key, due_at")
        .eq("user_id", identity.user.id)
        .like("article_key", "aptitude.%"),
      supabase
        .from("bookmarks")
        .select("id")
        .eq("user_id", identity.user.id)
        .like("target_key", "aptitude.%"),
    ])

    const map = new Map<string, LearningProgressState>()
    for (const row of progressRes.data ?? []) {
      const s = row.status
      if (s === "completed" || s === "in_progress" || s === "not_started") {
        map.set(row.article_key, s)
      }
    }

    const completedCount = [...map.values()].filter((s) => s === "completed").length
    const inProgressCount = [...map.values()].filter((s) => s === "in_progress").length

    const continueLesson =
      lessons.find((l) => map.get(l.articleKey) === "in_progress") ??
      (completedCount > 0
        ? lessons.find((l) => map.get(l.articleKey) !== "completed") ?? null
        : null)

    const nowMs = Date.now()
    const dueRevisionsCount = (revRes.data ?? []).filter(
      (r) => new Date(r.due_at).getTime() <= nowMs,
    ).length

    return {
      authenticated: true,
      completedLessonsCount: completedCount,
      inProgressLessonsCount: inProgressCount,
      totalPublishedLessons: lessons.length,
      progressByLessonKey: map,
      continueLesson,
      dueRevisionsCount,
      bookmarkedLessonsCount: bmRes.data?.length ?? 0,
    }
  } catch {
    return {
      authenticated: true,
      completedLessonsCount: 0,
      inProgressLessonsCount: 0,
      totalPublishedLessons: lessons.length,
      progressByLessonKey: new Map(),
      continueLesson: null,
      dueRevisionsCount: 0,
      bookmarkedLessonsCount: 0,
    }
  }
}
