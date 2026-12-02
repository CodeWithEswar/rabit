"use client"

const DRAFT_PREFIX = "rabit:ws-draft:"

export interface LocalNoteDraft {
  userId: string
  noteId: string
  baseRevision: number
  title: string
  bodyMarkdown: string
  tags: string[]
  updatedAt: number
}

function buildKey(userId: string, noteId: string) {
  return `${DRAFT_PREFIX}${userId}:${noteId}`
}

export function readLocalNoteDraft(
  userId: string,
  noteId: string,
): LocalNoteDraft | null {
  if (typeof window === "undefined") return null
  try {
    const raw = window.localStorage.getItem(buildKey(userId, noteId))
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<LocalNoteDraft>
    if (
      parsed.userId !== userId ||
      parsed.noteId !== noteId ||
      typeof parsed.title !== "string" ||
      typeof parsed.bodyMarkdown !== "string" ||
      typeof parsed.baseRevision !== "number"
    ) {
      return null
    }
    return {
      userId,
      noteId,
      baseRevision: parsed.baseRevision,
      title: parsed.title,
      bodyMarkdown: parsed.bodyMarkdown,
      tags: Array.isArray(parsed.tags)
        ? parsed.tags.filter((t): t is string => typeof t === "string")
        : [],
      updatedAt:
        typeof parsed.updatedAt === "number" ? parsed.updatedAt : Date.now(),
    }
  } catch {
    return null
  }
}

export function writeLocalNoteDraft(draft: LocalNoteDraft): void {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(
      buildKey(draft.userId, draft.noteId),
      JSON.stringify(draft),
    )
  } catch {
    // Storage full or disabled; gracefully rely on cloud save.
  }
}

export function clearLocalNoteDraft(userId: string, noteId: string): void {
  if (typeof window === "undefined") return
  try {
    window.localStorage.removeItem(buildKey(userId, noteId))
  } catch {
    // Ignore storage access errors.
  }
}

export function clearWorkspaceDraftsForSignOut(): void {
  if (typeof window === "undefined") return
  try {
    const keys: string[] = []
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i)
      if (k && k.startsWith(DRAFT_PREFIX)) keys.push(k)
    }
    for (const key of keys) {
      window.localStorage.removeItem(key)
    }
  } catch {
    // Ignore storage access errors.
  }
}
