"use client"

import { copyText } from "@rabit/foundation/browser"
import {
  Badge,
  BevelFrame,
  Button,
  ButtonGroup,
  Checkbox,
  DropdownMenu,
  IconButton,
  toast,
  type MenuAction,
} from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { RabitIllustration } from "@/components/illustrations"
import { workspaceKeys } from "@/features/workspace/lib/use-workspace-realtime"
import {
  buildHighlightAnchor,
  highlightCategoryKeys,
  highlightCategoryMeta,
  resolveHighlightAnchor,
  type ArticleHighlightRecord,
  type BookmarkRecord,
  type HighlightCategoryKey,
  type LearningProgressRecord,
  type LearningProgressState,
  type ReadingHistoryRecord,
} from "@rabit/workspace"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"

interface ArticleOverlayState {
  authenticated: boolean
  mfaVerified: boolean
  bookmark: BookmarkRecord | null
  highlights: ArticleHighlightRecord[]
  progress: LearningProgressRecord | null
  history: ReadingHistoryRecord | null
  pauseReadingHistory: boolean
}

const DEFAULT_ARTICLE_STATE: ArticleOverlayState = {
  authenticated: false,
  mfaVerified: false,
  bookmark: null,
  highlights: [],
  progress: null,
  history: null,
  pauseReadingHistory: false,
}

type FloatingPlacement = "below" | "above"

interface FloatingCoords {
  top: number
  left: number
  placement: FloatingPlacement
}

interface PendingSelection extends FloatingCoords {
  selectedText: string
  startOffset: number
  endOffset: number
  headingKey: string | null
  fullText: string
}

function computeFloatingCoords(rect: DOMRect): FloatingCoords {
  const viewportWidth = window.innerWidth || 1024
  const viewportHeight = window.innerHeight || 768
  const width = Math.min(340, viewportWidth - 24)
  const center = rect.left + rect.width / 2
  const left = Math.max(
    12,
    Math.min(viewportWidth - width - 12, center - width / 2),
  )
  const spaceBelow = viewportHeight - rect.bottom
  const spaceAbove = rect.top
  const placement: FloatingPlacement =
    spaceBelow < 195 && spaceAbove > spaceBelow ? "above" : "below"
  const top =
    placement === "above"
      ? Math.max(12, rect.top - 10)
      : Math.min(viewportHeight - 12, rect.bottom + 10)
  return { top, left, placement }
}

function findNearestHeadingKey(node: Node | null): string | null {
  let cur: Node | null = node
  while (cur) {
    if (cur instanceof HTMLElement) {
      if (/^H[1-6]$/.test(cur.tagName) && cur.id) {
        return cur.id
      }
      let prev = cur.previousElementSibling
      while (prev) {
        if (/^H[1-6]$/.test(prev.tagName) && prev.id) {
          return prev.id
        }
        const nested = prev.querySelector("h1[id], h2[id], h3[id], h4[id]")
        if (nested?.id) return nested.id
        prev = prev.previousElementSibling
      }
    }
    cur = cur.parentNode
  }
  return null
}

function getTextNodesUnder(root: HTMLElement): Text[] {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  const nodes: Text[] = []
  let cur = walker.nextNode()
  while (cur) {
    if (cur instanceof Text && cur.data.length > 0) {
      nodes.push(cur)
    }
    cur = walker.nextNode()
  }
  return nodes
}

function clearAppliedHighlightMarks(root: HTMLElement) {
  const marks = root.querySelectorAll("mark[data-rabit-highlight-id]")
  for (const mark of marks) {
    const parent = mark.parentNode
    if (!parent) continue
    while (mark.firstChild) {
      parent.insertBefore(mark.firstChild, mark)
    }
    parent.removeChild(mark)
    parent.normalize()
  }
}

function applyHighlightMarks(
  root: HTMLElement,
  highlights: readonly ArticleHighlightRecord[],
  onSelectExisting: (hl: ArticleHighlightRecord, rect: DOMRect) => void,
) {
  clearAppliedHighlightMarks(root)
  if (highlights.length === 0) return

  const fullText = root.textContent ?? ""
  if (!fullText) return

  const resolvedRanges: Array<{
    hl: ArticleHighlightRecord
    start: number
    end: number
  }> = []

  for (const hl of highlights) {
    const res = resolveHighlightAnchor(fullText, hl.anchor)
    if (
      res.status === "resolved" &&
      res.startOffset !== null &&
      res.endOffset !== null &&
      res.endOffset > res.startOffset
    ) {
      resolvedRanges.push({ hl, start: res.startOffset, end: res.endOffset })
    }
  }

  // Apply from back to front so earlier text offsets remain valid.
  resolvedRanges.sort((a, b) => b.start - a.start)

  for (const { hl, start, end } of resolvedRanges) {
    const nodes = getTextNodesUnder(root)
    let cursor = 0
    for (const textNode of nodes) {
      const len = textNode.data.length
      const nodeStart = cursor
      const nodeEnd = cursor + len
      cursor = nodeEnd

      const overlapStart = Math.max(start, nodeStart)
      const overlapEnd = Math.min(end, nodeEnd)
      if (overlapStart >= overlapEnd) continue
      if (textNode.parentElement?.closest("mark[data-rabit-highlight-id]")) {
        continue
      }

      try {
        const range = document.createRange()
        range.setStart(textNode, overlapStart - nodeStart)
        range.setEnd(textNode, overlapEnd - nodeStart)
        const mark = document.createElement("mark")
        mark.setAttribute("data-rabit-highlight-id", hl.id)
        mark.setAttribute("data-category", hl.categoryKey)
        mark.className = "rabit-doc-highlight"
        mark.title =
          hl.annotation ||
          `${highlightCategoryMeta[hl.categoryKey].label} highlight`
        mark.addEventListener("click", (e) => {
          e.stopPropagation()
          onSelectExisting(hl, mark.getBoundingClientRect())
        })
        range.surroundContents(mark)
      } catch {
        // Skip DOM nodes that cannot cleanly surround inline spans.
      }
    }
  }
}

export function DocsArticleWorkspaceBar({
  articleKey,
  articleHref,
  subjectKey,
  title,
}: {
  articleKey: string
  articleHref: string
  subjectKey: string
  title: string
}) {
  const router = useRouter()
  const queryClient = useQueryClient()
  const articleQueryKey = workspaceKeys.article(articleKey)

  const articleQuery = useQuery<ArticleOverlayState>({
    queryKey: articleQueryKey,
    queryFn: async ({ signal }) => {
      const res = await fetch(
        `/api/workspace/article?articleKey=${encodeURIComponent(articleKey)}`,
        { cache: "no-store", signal },
      )
      if (!res.ok) {
        throw new Error("Failed to load article workspace state")
      }
      const json = (await res.json()) as Partial<ArticleOverlayState>
      return {
        authenticated: Boolean(json.authenticated),
        mfaVerified: Boolean(json.mfaVerified),
        bookmark: json.bookmark ?? null,
        highlights: json.highlights ?? [],
        progress: json.progress ?? null,
        history: json.history ?? null,
        pauseReadingHistory: Boolean(json.pauseReadingHistory),
      }
    },
    staleTime: 30_000,
    refetchOnWindowFocus: false,
  })

  const state = articleQuery.data ?? DEFAULT_ARTICLE_STATE

  const [selectionPopover, setSelectionPopover] =
    useState<PendingSelection | null>(null)
  const [activeHighlight, setActiveHighlight] = useState<
    ({ hl: ArticleHighlightRecord } & FloatingCoords) | null
  >(null)
  const [annotationDraft, setAnnotationDraft] = useState("")
  const [selectedCategory, setSelectedCategory] =
    useState<HighlightCategoryKey>("important")

  const proseRef = useRef<HTMLElement | null>(null)
  const popoverRef = useRef<HTMLDivElement | null>(null)
  const postedHistoryKeyRef = useRef<string | null>(null)

  // Record initial reading history visit for verified users unless paused.
  useEffect(() => {
    if (
      articleQuery.isPending ||
      !state.authenticated ||
      !state.mfaVerified ||
      state.pauseReadingHistory ||
      postedHistoryKeyRef.current === articleKey
    ) {
      return
    }
    postedHistoryKeyRef.current = articleKey
    const headingKey = window.location.hash
      ? window.location.hash.slice(1)
      : null
    void fetch("/api/workspace/history", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        articleKey,
        headingKey,
        scrollRatio: 0,
      }),
    })
  }, [
    articleKey,
    articleQuery.isPending,
    state.authenticated,
    state.mfaVerified,
    state.pauseReadingHistory,
  ])

  // Attach highlight mark rendering and selection listener to .docs-prose.
  useEffect(() => {
    const prose = document.querySelector<HTMLElement>(".docs-prose")
    proseRef.current = prose
    if (!prose) return

    if (state.authenticated && state.mfaVerified) {
      applyHighlightMarks(prose, state.highlights, (hl, rect) => {
        setSelectionPopover(null)
        setAnnotationDraft(hl.annotation)
        setActiveHighlight({
          hl,
          ...computeFloatingCoords(rect),
        })
      })
    } else {
      clearAppliedHighlightMarks(prose)
    }

    let selectionTimer = 0
    let touchTimer = 0

    const clearPendingSelection = () => {
      window.clearTimeout(selectionTimer)
      setSelectionPopover(null)
    }

    const evaluateSelection = () => {
      if (!state.authenticated || !state.mfaVerified) {
        setSelectionPopover(null)
        return
      }
      const sel = window.getSelection()
      if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
        setSelectionPopover(null)
        return
      }
      const text = sel.toString().trim()
      if (text.length < 3 || text.length > 1800) {
        setSelectionPopover(null)
        return
      }

      const range = sel.getRangeAt(0)
      if (!prose.contains(range.commonAncestorContainer)) {
        setSelectionPopover(null)
        return
      }

      const rect = range.getBoundingClientRect()
      if (rect.width === 0 && rect.height === 0) {
        setSelectionPopover(null)
        return
      }

      const preRange = document.createRange()
      preRange.selectNodeContents(prose)
      preRange.setEnd(range.startContainer, range.startOffset)
      const startOffset = preRange.toString().length
      const endOffset = startOffset + sel.toString().length
      const fullText = prose.textContent ?? ""

      setActiveHighlight(null)
      setSelectionPopover({
        selectedText: text,
        startOffset,
        endOffset,
        headingKey: findNearestHeadingKey(range.startContainer),
        fullText,
        ...computeFloatingCoords(rect),
      })
    }

    const handleTouchEnd = () => {
      window.clearTimeout(touchTimer)
      touchTimer = window.setTimeout(evaluateSelection, 25)
    }

    const handleSelectionChange = () => {
      const sel = window.getSelection()
      if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
        clearPendingSelection()
        return
      }
      const range = sel.getRangeAt(0)
      if (!prose.contains(range.commonAncestorContainer)) {
        clearPendingSelection()
        return
      }
      window.clearTimeout(selectionTimer)
      selectionTimer = window.setTimeout(evaluateSelection, 140)
    }

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target
      if (target instanceof Node && popoverRef.current?.contains(target)) {
        return
      }
      if (target instanceof Element && target.closest(".rabit-doc-highlight")) {
        return
      }
      setActiveHighlight(null)
      setSelectionPopover(null)
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSelectionPopover(null)
        setActiveHighlight(null)
      }
    }

    const scrollContainer = document.getElementById("rabit-workspace-scroll")
    const handleScroll = () => {
      setActiveHighlight(null)
      const sel = window.getSelection()
      if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
        setSelectionPopover(null)
        return
      }
      const range = sel.getRangeAt(0)
      if (!prose.contains(range.commonAncestorContainer)) {
        setSelectionPopover(null)
        return
      }
      const rect = range.getBoundingClientRect()
      if (rect.bottom < 0 || rect.top > window.innerHeight) {
        setSelectionPopover(null)
        return
      }
      setSelectionPopover((prev) =>
        prev ? { ...prev, ...computeFloatingCoords(rect) } : null,
      )
    }

    prose.addEventListener("mouseup", evaluateSelection)
    prose.addEventListener("touchend", handleTouchEnd)
    prose.addEventListener("keyup", evaluateSelection)
    document.addEventListener("selectionchange", handleSelectionChange)
    document.addEventListener("pointerdown", handlePointerDown)
    document.addEventListener("keydown", handleKeyDown)
    window.addEventListener("scroll", handleScroll, { passive: true })
    window.addEventListener("resize", handleScroll, { passive: true })
    scrollContainer?.addEventListener("scroll", handleScroll, { passive: true })

    return () => {
      window.clearTimeout(selectionTimer)
      window.clearTimeout(touchTimer)
      prose.removeEventListener("mouseup", evaluateSelection)
      prose.removeEventListener("touchend", handleTouchEnd)
      prose.removeEventListener("keyup", evaluateSelection)
      document.removeEventListener("selectionchange", handleSelectionChange)
      document.removeEventListener("pointerdown", handlePointerDown)
      document.removeEventListener("keydown", handleKeyDown)
      window.removeEventListener("scroll", handleScroll)
      window.removeEventListener("resize", handleScroll)
      scrollContainer?.removeEventListener("scroll", handleScroll)
      clearAppliedHighlightMarks(prose)
    }
  }, [state.authenticated, state.highlights, state.mfaVerified])

  const bookmarkMutation = useMutation({
    mutationFn: async (currentBookmark: BookmarkRecord | null) => {
      if (currentBookmark) {
        const res = await fetch(
          `/api/workspace/bookmarks?id=${encodeURIComponent(currentBookmark.id)}`,
          { method: "DELETE" },
        )
        if (!res.ok) throw new Error("Failed to remove bookmark")
        return { action: "removed" as const, bookmark: null }
      }
      const res = await fetch("/api/workspace/bookmarks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetType: "article",
          targetKey: articleKey,
          title,
          subtitle: subjectKey,
          subjectKey,
          href: articleHref,
        }),
      })
      if (!res.ok) throw new Error("Failed to create bookmark")
      const json = (await res.json()) as { bookmark: BookmarkRecord }
      return { action: "added" as const, bookmark: json.bookmark }
    },
    onMutate: async (currentBookmark) => {
      await queryClient.cancelQueries({ queryKey: articleQueryKey })
      const previous =
        queryClient.getQueryData<ArticleOverlayState>(articleQueryKey)
      const now = new Date().toISOString()
      const optimisticBookmark: BookmarkRecord | null = currentBookmark
        ? null
        : {
            id: `optimistic-bm-${now}`,
            userId: "",
            targetType: "article",
            targetKey: articleKey,
            title,
            subtitle: subjectKey,
            subjectKey,
            href: articleHref,
            tags: [],
            createdAt: now,
          }
      queryClient.setQueryData<ArticleOverlayState>(articleQueryKey, (old) =>
        old ? { ...old, bookmark: optimisticBookmark } : old,
      )
      return { previous }
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(articleQueryKey, context.previous)
      }
      toast.error("Could not update bookmark")
    },
    onSuccess: (result) => {
      queryClient.setQueryData<ArticleOverlayState>(articleQueryKey, (old) =>
        old ? { ...old, bookmark: result.bookmark } : old,
      )
      toast.success(
        result.action === "added" ? "Article bookmarked" : "Bookmark removed",
      )
      void queryClient.invalidateQueries({
        queryKey: workspaceKeys.bookmarks(),
      })
      void queryClient.invalidateQueries({ queryKey: workspaceKeys.summary() })
    },
  })

  const progressMutation = useMutation({
    mutationKey: [...articleQueryKey, "progress"],
    mutationFn: async ({
      articleKey: targetArticle,
      subjectKey: targetSubject,
      nextStatus,
    }: {
      articleKey: string
      subjectKey: string
      nextStatus: LearningProgressState
    }) => {
      const res = await fetch("/api/workspace/progress", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          articleKey: targetArticle,
          subjectKey: targetSubject,
          status: nextStatus,
        }),
      })
      if (!res.ok) throw new Error("Failed to update progress")
      return (await res.json()) as { progress: LearningProgressRecord }
    },
    onError: () => {
      toast.error("Could not update topic progress")
    },
    onSuccess: async ({ progress }, vars) => {
      const queryKey = workspaceKeys.article(vars.articleKey)
      await queryClient.cancelQueries({ queryKey, exact: true }, { revert: false })
      queryClient.setQueryData<ArticleOverlayState>(queryKey, (old) =>
        old ? { ...old, progress } : old,
      )
      toast.success(
        vars.nextStatus === "completed"
          ? "Topic marked completed"
          : vars.nextStatus === "in_progress"
            ? "Marked in progress"
            : "Progress reset",
      )
      void queryClient.invalidateQueries({
        queryKey: workspaceKeys.progress(),
      })
      void queryClient.invalidateQueries({ queryKey: workspaceKeys.summary() })
    },
  })

  function updateProgress(nextStatus: LearningProgressState) {
    if (progressMutation.isPending) return
    progressMutation.mutate({ articleKey, subjectKey, nextStatus })
  }

  const createNoteMutation = useMutation({
    mutationFn: async (quote?: { text: string; headingKey: string | null }) => {
      const headingSuffix = quote?.headingKey ? `#${quote.headingKey}` : ""
      const bodyMarkdown = quote
        ? `> "${quote.text}"\n\n[[article:${articleKey}${headingSuffix}]]\n\n## Key takeaways\n\n`
        : `# ${title}\n\n[[article:${articleKey}]]\n\n## Summary\n\n## Questions & Edge Cases\n\n`

      const res = await fetch("/api/workspace/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: quote ? `${title} — Quote note` : `${title} notes`,
          bodyMarkdown,
          tags: [subjectKey],
          linkedArticleKey: articleKey,
        }),
      })
      if (!res.ok) throw new Error("Failed to create note")
      return (await res.json()) as { note: { id: string } }
    },
    onError: () => {
      toast.error("Could not create note")
    },
    onSuccess: (json) => {
      setSelectionPopover(null)
      void queryClient.invalidateQueries({ queryKey: workspaceKeys.notes() })
      void queryClient.invalidateQueries({ queryKey: workspaceKeys.summary() })
      router.push(`/workspace/notes/${json.note.id}`)
    },
  })

  const saveHighlightMutation = useMutation({
    mutationFn: async ({
      selection,
      categoryKey,
    }: {
      selection: PendingSelection
      categoryKey: HighlightCategoryKey
      optimisticId: string
    }) => {
      const anchor = buildHighlightAnchor({
        articleKey,
        headingKey: selection.headingKey,
        fullText: selection.fullText,
        startOffset: selection.startOffset,
        endOffset: selection.endOffset,
      })
      const res = await fetch("/api/workspace/highlights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          articleKey,
          headingKey: selection.headingKey,
          selectedText: selection.selectedText,
          anchor,
          categoryKey,
        }),
      })
      if (!res.ok) throw new Error("Failed to save highlight")
      return (await res.json()) as { highlight: ArticleHighlightRecord }
    },
    onMutate: async ({ selection, categoryKey, optimisticId }) => {
      await queryClient.cancelQueries({ queryKey: articleQueryKey })
      const previous =
        queryClient.getQueryData<ArticleOverlayState>(articleQueryKey)
      const now = new Date().toISOString()
      const anchor = buildHighlightAnchor({
        articleKey,
        headingKey: selection.headingKey,
        fullText: selection.fullText,
        startOffset: selection.startOffset,
        endOffset: selection.endOffset,
      })
      const optimisticHighlight: ArticleHighlightRecord = {
        id: optimisticId,
        userId: "",
        articleKey,
        headingKey: selection.headingKey,
        selectedText: selection.selectedText,
        anchor,
        anchorVersion: 1,
        articleRevision: null,
        categoryKey,
        annotation: "",
        linkedNoteId: null,
        createdAt: now,
        updatedAt: now,
      }
      queryClient.setQueryData<ArticleOverlayState>(articleQueryKey, (old) =>
        old
          ? { ...old, highlights: [...old.highlights, optimisticHighlight] }
          : old,
      )
      setSelectionPopover(null)
      window.getSelection()?.removeAllRanges()
      return { previous }
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(articleQueryKey, context.previous)
      }
      toast.error("Could not save highlight")
    },
    onSuccess: (json, vars) => {
      queryClient.setQueryData<ArticleOverlayState>(articleQueryKey, (old) =>
        old
          ? {
              ...old,
              highlights: old.highlights.map((h) =>
                h.id === vars.optimisticId ? json.highlight : h,
              ),
            }
          : old,
      )
      toast.success("Highlight saved")
      void queryClient.invalidateQueries({
        queryKey: workspaceKeys.highlights(articleKey),
      })
    },
  })

  const deleteHighlightMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/workspace/highlights/${id}`, {
        method: "DELETE",
      })
      if (!res.ok) throw new Error("Failed to remove highlight")
      return id
    },
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: articleQueryKey })
      const previous =
        queryClient.getQueryData<ArticleOverlayState>(articleQueryKey)
      queryClient.setQueryData<ArticleOverlayState>(articleQueryKey, (old) =>
        old
          ? { ...old, highlights: old.highlights.filter((h) => h.id !== id) }
          : old,
      )
      setActiveHighlight(null)
      return { previous }
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(articleQueryKey, context.previous)
      }
      toast.error("Could not remove highlight")
    },
    onSuccess: () => {
      toast.success("Highlight removed")
      void queryClient.invalidateQueries({
        queryKey: workspaceKeys.highlights(articleKey),
      })
    },
  })

  const saveAnnotationMutation = useMutation({
    mutationFn: async ({
      id,
      annotation,
    }: {
      id: string
      annotation: string
    }) => {
      const res = await fetch(`/api/workspace/highlights/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ annotation }),
      })
      if (!res.ok) throw new Error("Failed to update annotation")
      return (await res.json()) as { highlight: ArticleHighlightRecord }
    },
    onMutate: async ({ id, annotation }) => {
      await queryClient.cancelQueries({ queryKey: articleQueryKey })
      const previous =
        queryClient.getQueryData<ArticleOverlayState>(articleQueryKey)
      queryClient.setQueryData<ArticleOverlayState>(articleQueryKey, (old) =>
        old
          ? {
              ...old,
              highlights: old.highlights.map((h) =>
                h.id === id ? { ...h, annotation } : h,
              ),
            }
          : old,
      )
      setActiveHighlight(null)
      return { previous }
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(articleQueryKey, context.previous)
      }
      toast.error("Could not update annotation")
    },
    onSuccess: (json, vars) => {
      queryClient.setQueryData<ArticleOverlayState>(articleQueryKey, (old) =>
        old
          ? {
              ...old,
              highlights: old.highlights.map((h) =>
                h.id === vars.id ? json.highlight : h,
              ),
            }
          : old,
      )
      toast.success("Annotation updated")
    },
  })

  if (articleQuery.isPending) {
    return (
      <div
        className="rabit-docs-workspace-bar rabit-docs-ws-skeleton"
        aria-hidden="true"
      />
    )
  }

  if (!state.authenticated || !state.mfaVerified) {
    const needsMfa = state.authenticated
    return (
      <BevelFrame
        depth="subtle"
        className="rabit-docs-workspace-bar"
        innerClassName="rabit-docs-locked-inner"
        data-state="locked"
      >
        <span className="rabit-docs-locked-art-wrap" aria-hidden="true">
          <RabitIllustration
            name={needsMfa ? "401" : "login"}
            size="sm"
            decorative
            className="rabit-docs-locked-art"
          />
        </span>
        <div className="rabit-docs-locked-copy">
          <div className="rabit-docs-locked-title-row">
            <strong>
              {needsMfa ? "Verification required" : "Personal study workspace"}
            </strong>
            <Badge tone="note">{needsMfa ? "MFA" : "Account"}</Badge>
          </div>
          <p className="rabit-docs-workspace-hint">
            {needsMfa
              ? "Complete MFA verification to bookmark, highlight, and track progress."
              : "Sign in to bookmark articles, save highlights, and link private notes."}
          </p>
        </div>
        <Button
          size="sm"
          variant="primary"
          className="rabit-docs-locked-cta"
          trailing={<Icon name="arrow" size={16} />}
          onClick={() =>
            router.push(
              needsMfa
                ? `/auth/verify?next=${encodeURIComponent(articleHref)}`
                : `/auth?next=${encodeURIComponent(articleHref)}`,
            )
          }
        >
          {needsMfa ? "Verify MFA" : "Sign in"}
        </Button>
      </BevelFrame>
    )
  }

  const pendingStatus = progressMutation.isPending &&
    progressMutation.variables.articleKey === articleKey
    ? progressMutation.variables.nextStatus
    : undefined
  const progressStatus = pendingStatus ?? state.progress?.status ?? "not_started"
  const isCompleted = progressStatus === "completed"

  const studyMenuActions: MenuAction[] = [
    {
      id: "docs-ws-note",
      label: "Add note",
      icon: <Icon name="note" size={16} />,
      disabled: createNoteMutation.isPending,
      onSelect: () => createNoteMutation.mutate(undefined),
    },
    {
      id: "docs-ws-timer",
      label: "Study timer",
      icon: <Icon name="clock" size={16} />,
      onSelect: () =>
        router.push(
          `/workspace/study?articleKey=${encodeURIComponent(articleKey)}&subjectKey=${encodeURIComponent(subjectKey)}`,
        ),
    },
    ...(state.history?.headingKey
      ? [
          {
            id: "docs-ws-resume",
            label: `Resume #${state.history.headingKey}`,
            icon: <Icon name="arrow" size={16} />,
            onSelect: () => {
              window.location.hash = `#${state.history!.headingKey!}`
            },
          } satisfies MenuAction,
        ]
      : []),
    ...(progressStatus !== "in_progress"
      ? [
          {
            id: "docs-ws-in-progress",
            label: "Mark in progress",
            icon: <Icon name="clock" size={16} />,
            disabled: progressMutation.isPending,
            onSelect: () => updateProgress("in_progress"),
          } satisfies MenuAction,
        ]
      : []),
    ...(progressStatus !== "not_started"
      ? [
          {
            id: "docs-ws-reset-progress",
            label: "Reset progress",
            icon: <Icon name="close" size={16} />,
            disabled: progressMutation.isPending,
            onSelect: () => updateProgress("not_started"),
          } satisfies MenuAction,
        ]
      : []),
  ]

  return (
    <>
      <BevelFrame
        depth="subtle"
        className="rabit-docs-workspace-bar"
        innerClassName="rabit-docs-ws-unlocked-inner"
        role="region"
        aria-label="Personal workspace article tools"
      >
        <div className="rabit-docs-ws-left">
          <label className="rabit-docs-ws-check-label">
            <Checkbox
              checked={isCompleted}
              aria-label={isCompleted ? "Completed" : "Mark topic completed"}
              aria-busy={pendingStatus !== undefined}
              disabled={progressMutation.isPending}
              onCheckedChange={(checked) =>
                updateProgress(checked === true ? "completed" : "in_progress")
              }
            />
            <span className="rabit-docs-ws-check-text">
              <strong>
                {isCompleted
                  ? "Completed"
                  : progressStatus === "in_progress"
                    ? "In progress"
                    : "Mark completed"}
              </strong>
            </span>
          </label>

          {state.history?.headingKey && (
            <a
              href={`#${state.history.headingKey}`}
              className="rabit-docs-resume-pill rabit-docs-ws-desktop-only"
            >
              <Icon name="arrow" size={12} />
              <span>Resume #{state.history.headingKey}</span>
            </a>
          )}
        </div>

        <ButtonGroup className="rabit-docs-ws-group" aria-label="Study actions">
          <Button
            size="sm"
            variant={state.bookmark ? "primary" : "outline"}
            leading={<Icon name="bookmark" size={16} />}
            aria-pressed={Boolean(state.bookmark)}
            onClick={() => {
              if (bookmarkMutation.isPending) return
              bookmarkMutation.mutate(state.bookmark)
            }}
          >
            {state.bookmark ? "Bookmarked" : "Bookmark"}
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="rabit-docs-ws-desktop-only"
            leading={<Icon name="note" size={16} />}
            loading={createNoteMutation.isPending}
            onClick={() => createNoteMutation.mutate(undefined)}
          >
            Add note
          </Button>
          <DropdownMenu
            align="end"
            header="Study options"
            actions={studyMenuActions}
            trigger={
              <IconButton
                label="More study actions"
                variant="outline"
                tooltip={false}
              >
                <Icon name="chevron" size={12} />
              </IconButton>
            }
          />
        </ButtonGroup>
      </BevelFrame>

      {selectionPopover &&
        typeof document !== "undefined" &&
        createPortal(
          <BevelFrame
            ref={popoverRef}
            depth="strong"
            className="rabit-highlight-popover"
            innerClassName="rabit-highlight-popover-inner"
            data-placement={selectionPopover.placement}
            style={{ top: selectionPopover.top, left: selectionPopover.left }}
            role="dialog"
            aria-label="Selection highlight actions"
          >
            <div className="rabit-hl-pop-head">
              <span className="rabit-hl-pop-title">Highlight &amp; notes</span>
              <IconButton
                label="Close"
                tooltip={false}
                className="rabit-hl-pop-close"
                onClick={() => setSelectionPopover(null)}
              >
                <Icon name="close" size={16} />
              </IconButton>
            </div>
            <div className="rabit-highlight-categories">
              {highlightCategoryKeys.map((key) => (
                <button
                  key={key}
                  type="button"
                  className="rabit-hl-cat-btn"
                  data-category={key}
                  data-active={selectedCategory === key ? "true" : "false"}
                  disabled={saveHighlightMutation.isPending}
                  onClick={() => {
                    setSelectedCategory(key)
                    saveHighlightMutation.mutate({
                      selection: selectionPopover,
                      categoryKey: key,
                      optimisticId: `optimistic-hl-${Date.now()}`,
                    })
                  }}
                >
                  <span className="rabit-hl-cat-symbol" aria-hidden="true">
                    {highlightCategoryMeta[key].symbol}
                  </span>
                  <span>{highlightCategoryMeta[key].label}</span>
                </button>
              ))}
            </div>
            <div className="rabit-highlight-popover-actions">
              <Button
                size="xs"
                variant="secondary"
                leading={<Icon name="note" size={12} />}
                disabled={createNoteMutation.isPending}
                onClick={() =>
                  createNoteMutation.mutate({
                    text: selectionPopover.selectedText,
                    headingKey: selectionPopover.headingKey,
                  })
                }
              >
                Note from selection
              </Button>
              <Button
                size="xs"
                variant="ghost"
                leading={<Icon name="copy" size={12} />}
                onClick={() => {
                  void copyText(selectionPopover.selectedText)
                  setSelectionPopover(null)
                  toast.success("Quote copied")
                }}
              >
                Copy quote
              </Button>
              <Button
                size="xs"
                variant="ghost"
                leading={<Icon name="link" size={12} />}
                onClick={() => {
                  const url = `${window.location.origin}${articleHref}${selectionPopover.headingKey ? `#${selectionPopover.headingKey}` : ""}`
                  void copyText(url)
                  setSelectionPopover(null)
                  toast.success("Section link copied")
                }}
              >
                Section link
              </Button>
            </div>
          </BevelFrame>,
          document.body,
        )}

      {activeHighlight &&
        typeof document !== "undefined" &&
        createPortal(
          <BevelFrame
            ref={popoverRef}
            depth="strong"
            className="rabit-highlight-popover"
            innerClassName="rabit-highlight-popover-inner"
            data-placement={activeHighlight.placement}
            style={{ top: activeHighlight.top, left: activeHighlight.left }}
            role="dialog"
            aria-label="Inspect highlight"
          >
            <div className="rabit-hl-pop-head">
              <span
                className="rabit-hl-badge"
                data-category={activeHighlight.hl.categoryKey}
              >
                <span aria-hidden="true">
                  {highlightCategoryMeta[activeHighlight.hl.categoryKey].symbol}
                </span>
                <span>
                  {highlightCategoryMeta[activeHighlight.hl.categoryKey].label}
                </span>
              </span>
              <IconButton
                label="Close"
                tooltip={false}
                className="rabit-hl-pop-close"
                onClick={() => setActiveHighlight(null)}
              >
                <Icon name="close" size={16} />
              </IconButton>
            </div>
            <div className="rabit-highlight-inspector">
              <textarea
                value={annotationDraft}
                onChange={(e) => setAnnotationDraft(e.target.value)}
                placeholder="Add personal annotation…"
                rows={2}
              />
              <div className="rabit-highlight-popover-actions">
                <Button
                  size="xs"
                  variant="primary"
                  disabled={saveAnnotationMutation.isPending}
                  onClick={() =>
                    saveAnnotationMutation.mutate({
                      id: activeHighlight.hl.id,
                      annotation: annotationDraft,
                    })
                  }
                >
                  Save note
                </Button>
                <Button
                  size="xs"
                  variant="ghost"
                  leading={<Icon name="trash" size={12} />}
                  disabled={deleteHighlightMutation.isPending}
                  onClick={() =>
                    deleteHighlightMutation.mutate(activeHighlight.hl.id)
                  }
                >
                  Remove
                </Button>
              </div>
            </div>
          </BevelFrame>,
          document.body,
        )}
    </>
  )
}
