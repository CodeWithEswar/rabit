"use client"

import { copyText } from "@rabit/foundation/browser"
import type { ConfirmedRewardEvent } from "@rabit/progression"
import {
  Button,
  DropdownMenu,
  IconButton,
  toast,
  type MenuAction,
} from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import { useRewards } from "@/features/learning/rewards/reward-provider"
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

interface ArticleOverlayState {
  loading: boolean
  authenticated: boolean
  mfaVerified: boolean
  bookmark: BookmarkRecord | null
  highlights: ArticleHighlightRecord[]
  progress: LearningProgressRecord | null
  history: ReadingHistoryRecord | null
  pauseReadingHistory: boolean
}

interface PendingSelection {
  selectedText: string
  startOffset: number
  endOffset: number
  headingKey: string | null
  fullText: string
  top: number
  left: number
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
        mark.title = hl.annotation || `${highlightCategoryMeta[hl.categoryKey].label} highlight`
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
  const { triggerConfirmedRewards } = useRewards()
  const [state, setState] = useState<ArticleOverlayState>({
    loading: true,
    authenticated: false,
    mfaVerified: false,
    bookmark: null,
    highlights: [],
    progress: null,
    history: null,
    pauseReadingHistory: false,
  })
  const [busyAction, setBusyAction] = useState<string | null>(null)
  const [selectionPopover, setSelectionPopover] =
    useState<PendingSelection | null>(null)
  const [activeHighlight, setActiveHighlight] = useState<{
    hl: ArticleHighlightRecord
    top: number
    left: number
  } | null>(null)
  const [annotationDraft, setAnnotationDraft] = useState("")
  const [selectedCategory, setSelectedCategory] =
    useState<HighlightCategoryKey>("important")

  const proseRef = useRef<HTMLElement | null>(null)
  const historyPostedRef = useRef(false)

  useEffect(() => {
    let active = true
    historyPostedRef.current = false
    fetch(
      `/api/workspace/article?articleKey=${encodeURIComponent(articleKey)}`,
      { cache: "no-store" },
    )
      .then(async (res) => {
        if (!active || !res.ok) return
        const json = (await res.json()) as Partial<ArticleOverlayState>
        if (!active) return
        setState({
          loading: false,
          authenticated: Boolean(json.authenticated),
          mfaVerified: Boolean(json.mfaVerified),
          bookmark: json.bookmark ?? null,
          highlights: json.highlights ?? [],
          progress: json.progress ?? null,
          history: json.history ?? null,
          pauseReadingHistory: Boolean(json.pauseReadingHistory),
        })
      })
      .catch(() => {
        if (active) setState((prev) => ({ ...prev, loading: false }))
      })
    return () => {
      active = false
    }
  }, [articleKey])

  // Record initial reading history visit for verified users unless paused.
  useEffect(() => {
    if (
      state.loading ||
      !state.authenticated ||
      !state.mfaVerified ||
      state.pauseReadingHistory ||
      historyPostedRef.current
    ) {
      return
    }
    historyPostedRef.current = true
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
    state.authenticated,
    state.loading,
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
          top: rect.bottom + window.scrollY + 8,
          left: Math.max(16, Math.min(window.innerWidth - 300, rect.left + window.scrollX)),
        })
      })
    } else {
      clearAppliedHighlightMarks(prose)
    }

    const handleSelectionCheck = () => {
      if (!state.authenticated || !state.mfaVerified) return
      const sel = window.getSelection()
      if (!sel || sel.isCollapsed || sel.rangeCount === 0) return
      const text = sel.toString().trim()
      if (text.length < 3 || text.length > 1800) return

      const range = sel.getRangeAt(0)
      if (!prose.contains(range.commonAncestorContainer)) return

      const preRange = document.createRange()
      preRange.selectNodeContents(prose)
      preRange.setEnd(range.startContainer, range.startOffset)
      const startOffset = preRange.toString().length
      const endOffset = startOffset + sel.toString().length
      const fullText = prose.textContent ?? ""
      const rect = range.getBoundingClientRect()

      setActiveHighlight(null)
      setSelectionPopover({
        selectedText: text,
        startOffset,
        endOffset,
        headingKey: findNearestHeadingKey(range.startContainer),
        fullText,
        top: rect.bottom + window.scrollY + 10,
        left: Math.max(12, Math.min(window.innerWidth - 310, rect.left + window.scrollX)),
      })
    }

    prose.addEventListener("mouseup", handleSelectionCheck)
    prose.addEventListener("touchend", handleSelectionCheck)
    return () => {
      prose.removeEventListener("mouseup", handleSelectionCheck)
      prose.removeEventListener("touchend", handleSelectionCheck)
      clearAppliedHighlightMarks(prose)
    }
  }, [state.authenticated, state.highlights, state.mfaVerified])

  const handleToggleBookmark = async () => {
    setBusyAction("bookmark")
    try {
      if (state.bookmark) {
        const res = await fetch(
          `/api/workspace/bookmarks?id=${encodeURIComponent(state.bookmark.id)}`,
          { method: "DELETE" },
        )
        if (res.ok) {
          setState((s) => ({ ...s, bookmark: null }))
          toast.success("Bookmark removed")
        }
      } else {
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
        if (res.ok) {
          const json = (await res.json()) as { bookmark: BookmarkRecord }
          setState((s) => ({ ...s, bookmark: json.bookmark }))
          toast.success("Article bookmarked")
        }
      }
    } finally {
      setBusyAction(null)
    }
  }

  const handleUpdateProgress = async (
    nextStatus: LearningProgressState,
    originEl?: HTMLElement | null,
  ) => {
    setBusyAction("progress")
    try {
      const res = await fetch("/api/workspace/progress", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          articleKey,
          subjectKey,
          status: nextStatus,
        }),
      })
      if (res.ok) {
        const json = (await res.json()) as {
          progress: LearningProgressRecord
          rewards?: ConfirmedRewardEvent[]
        }
        setState((s) => ({ ...s, progress: json.progress }))
        if (json.rewards && json.rewards.length > 0) {
          triggerConfirmedRewards(json.rewards, originEl)
        }
        toast.success(
          nextStatus === "completed"
            ? "Topic marked completed"
            : nextStatus === "in_progress"
              ? "Marked in progress"
              : "Progress reset",
        )
      }
    } finally {
      setBusyAction(null)
    }
  }

  const handleCreateNoteFromArticle = async (quote?: {
    text: string
    headingKey: string | null
  }) => {
    setBusyAction("note")
    try {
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
      if (res.ok) {
        const json = (await res.json()) as { note: { id: string } }
        setSelectionPopover(null)
        router.push(`/workspace/notes/${json.note.id}`)
      }
    } finally {
      setBusyAction(null)
    }
  }

  const handleSaveHighlight = async (categoryKey: HighlightCategoryKey) => {
    if (!selectionPopover) return
    setBusyAction("highlight")
    try {
      const anchor = buildHighlightAnchor({
        articleKey,
        headingKey: selectionPopover.headingKey,
        fullText: selectionPopover.fullText,
        startOffset: selectionPopover.startOffset,
        endOffset: selectionPopover.endOffset,
      })
      const res = await fetch("/api/workspace/highlights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          articleKey,
          headingKey: selectionPopover.headingKey,
          selectedText: selectionPopover.selectedText,
          anchor,
          categoryKey,
        }),
      })
      if (res.ok) {
        const json = (await res.json()) as { highlight: ArticleHighlightRecord }
        setState((s) => ({
          ...s,
          highlights: [...s.highlights, json.highlight],
        }))
        setSelectionPopover(null)
        window.getSelection()?.removeAllRanges()
        toast.success("Highlight saved")
      }
    } finally {
      setBusyAction(null)
    }
  }

  const handleDeleteHighlight = async (id: string) => {
    setBusyAction("delete-hl")
    try {
      const res = await fetch(`/api/workspace/highlights/${id}`, {
        method: "DELETE",
      })
      if (res.ok) {
        setState((s) => ({
          ...s,
          highlights: s.highlights.filter((h) => h.id !== id),
        }))
        setActiveHighlight(null)
        toast.success("Highlight removed")
      }
    } finally {
      setBusyAction(null)
    }
  }

  const handleSaveAnnotation = async (id: string) => {
    setBusyAction("save-ann")
    try {
      const res = await fetch(`/api/workspace/highlights/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ annotation: annotationDraft }),
      })
      if (res.ok) {
        const json = (await res.json()) as { highlight: ArticleHighlightRecord }
        setState((s) => ({
          ...s,
          highlights: s.highlights.map((h) =>
            h.id === id ? json.highlight : h,
          ),
        }))
        setActiveHighlight(null)
        toast.success("Annotation updated")
      }
    } finally {
      setBusyAction(null)
    }
  }

  if (state.loading) return null

  if (!state.authenticated || !state.mfaVerified) {
    return (
      <div className="rabit-docs-workspace-bar" data-state="locked">
        <span className="rabit-docs-workspace-hint">
          <Icon name="notebook" size={16} />
          <span>
            {state.authenticated
              ? "Complete MFA verification to bookmark, highlight, and track progress."
              : "Sign in to bookmark articles, save highlights, and link private notes."}
          </span>
        </span>
        <Button
          size="sm"
          variant="ghost"
          onClick={() =>
            router.push(
              state.authenticated
                ? `/auth/verify?next=${encodeURIComponent(articleHref)}`
                : `/auth?next=${encodeURIComponent(articleHref)}`,
            )
          }
        >
          {state.authenticated ? "Verify MFA" : "Sign in"}
        </Button>
      </div>
    )
  }

  const progressStatus = state.progress?.status ?? "not_started"

  return (
    <>
      <div
        className="rabit-docs-workspace-bar"
        role="region"
        aria-label="Personal workspace article tools"
      >
        <div className="rabit-docs-workspace-actions">
          <Button
            size="sm"
            variant={state.bookmark ? "primary" : "outline"}
            leading={<Icon name="bookmark" size={16} />}
            disabled={busyAction === "bookmark"}
            onClick={() => void handleToggleBookmark()}
          >
            {state.bookmark ? "Bookmarked" : "Bookmark"}
          </Button>

          <Button
            size="sm"
            variant={progressStatus === "completed" ? "primary" : "outline"}
            leading={<Icon name="check" size={16} />}
            loading={busyAction === "progress"}
            loadingText="Updating…"
            disabled={busyAction === "progress"}
            onClick={(e) =>
              void handleUpdateProgress(
                progressStatus === "completed"
                  ? "in_progress"
                  : "completed",
                e.currentTarget,
              )
            }
          >
            {progressStatus === "completed"
              ? "Completed"
              : progressStatus === "in_progress"
                ? "Mark completed"
                : "Start topic"}
          </Button>

          <Button
            size="sm"
            variant="ghost"
            className="rabit-docs-ws-desktop-only"
            leading={<Icon name="note" size={16} />}
            disabled={busyAction === "note"}
            onClick={() => void handleCreateNoteFromArticle()}
          >
            Add note
          </Button>

          <Button
            size="sm"
            variant="ghost"
            className="rabit-docs-ws-desktop-only"
            leading={<Icon name="clock" size={16} />}
            onClick={() =>
              router.push(
                `/workspace/study?articleKey=${encodeURIComponent(articleKey)}&subjectKey=${encodeURIComponent(subjectKey)}`,
              )
            }
          >
            Study timer
          </Button>

          <div className="rabit-docs-ws-mobile-menu">
            <DropdownMenu
              align="end"
              header="Study tools"
              actions={[
                {
                  id: "docs-ws-note",
                  label: "Add note",
                  icon: <Icon name="note" size={16} />,
                  disabled: busyAction === "note",
                  onSelect: () => void handleCreateNoteFromArticle(),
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
              ]}
              trigger={
                <IconButton label="More study actions" tooltip={false}>
                  <Icon name="more-vertical" size={16} />
                </IconButton>
              }
            />
          </div>
        </div>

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

      {selectionPopover && (
        <div
          className="rabit-highlight-popover"
          style={{ top: selectionPopover.top, left: selectionPopover.left }}
          role="dialog"
          aria-label="Selection highlight actions"
        >
          <div className="rabit-highlight-categories">
            {highlightCategoryKeys.map((key) => (
              <button
                key={key}
                type="button"
                className="rabit-hl-cat-btn"
                data-category={key}
                data-active={selectedCategory === key ? "true" : "false"}
                onClick={() => {
                  setSelectedCategory(key)
                  void handleSaveHighlight(key)
                }}
              >
                <span>{highlightCategoryMeta[key].symbol}</span>
                <span>{highlightCategoryMeta[key].label}</span>
              </button>
            ))}
          </div>
          <div className="rabit-highlight-popover-actions">
            <button
              type="button"
              onClick={() =>
                void handleCreateNoteFromArticle({
                  text: selectionPopover.selectedText,
                  headingKey: selectionPopover.headingKey,
                })
              }
            >
              Note from selection
            </button>
            <button
              type="button"
              onClick={() => {
                void copyText(selectionPopover.selectedText)
                setSelectionPopover(null)
                toast.success("Quote copied")
              }}
            >
              Copy quote
            </button>
            <button
              type="button"
              onClick={() => {
                const url = `${window.location.origin}${articleHref}${selectionPopover.headingKey ? `#${selectionPopover.headingKey}` : ""}`
                void copyText(url)
                setSelectionPopover(null)
                toast.success("Section link copied")
              }}
            >
              Section link
            </button>
            <button type="button" onClick={() => setSelectionPopover(null)}>
              Close
            </button>
          </div>
        </div>
      )}

      {activeHighlight && (
        <div
          className="rabit-highlight-popover"
          style={{ top: activeHighlight.top, left: activeHighlight.left }}
          role="dialog"
          aria-label="Inspect highlight"
        >
          <div className="rabit-highlight-inspector">
            <span className="rabit-hl-badge" data-category={activeHighlight.hl.categoryKey}>
              {highlightCategoryMeta[activeHighlight.hl.categoryKey].label}
            </span>
            <textarea
              value={annotationDraft}
              onChange={(e) => setAnnotationDraft(e.target.value)}
              placeholder="Add personal annotation..."
              rows={2}
            />
            <div className="rabit-highlight-popover-actions">
              <button
                type="button"
                onClick={() => void handleSaveAnnotation(activeHighlight.hl.id)}
              >
                Save note
              </button>
              <button
                type="button"
                onClick={() => void handleDeleteHighlight(activeHighlight.hl.id)}
              >
                Remove
              </button>
              <button type="button" onClick={() => setActiveHighlight(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
