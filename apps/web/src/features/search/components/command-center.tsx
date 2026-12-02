"use client"

import { Button, Dialog, IconButton } from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import { cn } from "@rabit/ui/lib/utils"
import { LazyMotion, domAnimation } from "motion/react"
import * as m from "motion/react-m"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react"
import { RabitIllustration } from "@/components/illustrations"
import { NavigationBackButton } from "@/components/mobile-navigation"
import { useRabitReducedMotion } from "@/lib/landing/reduced-motion"
import { useCommandCenter } from "../context"
import type { SearchItem, SearchMode } from "../types"
import { HighlightText } from "./highlight-text"

const SEARCH_TABS: readonly {
  id: SearchMode
  label: string
  prefixHint?: string
}[] = [
  { id: "all", label: "All" },
  { id: "docs", label: "Docs", prefixHint: "@docs" },
  { id: "commands", label: "Commands", prefixHint: ">" },
  { id: "themes", label: "Themes", prefixHint: "@themes" },
  { id: "mcp", label: "MCP", prefixHint: "@mcp" },
]

function groupLabelForItem(item: SearchItem, isEmptyQuery: boolean): string {
  if (isEmptyQuery && item.pinned) return "Pinned"
  if (isEmptyQuery && item.recent) return "Recent"
  if (isEmptyQuery) {
    if (item.domain === "navigation") return "Quick access"
    if (item.domain === "commands") return "Commands"
    if (item.domain === "themes") return "Themes"
  }
  return item.category
}

/** Shared preview-pane toggle used across mobile, submenu, and tab headers. */
function CommandPreviewToggle({
  pressed,
  onToggle,
}: {
  pressed: boolean
  onToggle: () => void
}) {
  return (
    <button
      type="button"
      className="rabit-cmd-preview-toggle"
      onClick={onToggle}
      aria-pressed={pressed}
      title="Toggle inspector preview"
    >
      <Icon name="expand" size={12} />
      <span>Preview</span>
    </button>
  )
}

export function CommandCenter() {
  const router = useRouter()
  const {
    open,
    setOpen,
    query,
    setQuery,
    setMode,
    parsed,
    results,
    pinnedItems,
    recentEntries,
    activeIndex,
    setActiveIndex,
    activeItem,
    loading,
    degradedReason,
    nestedStack,
    popNestedView,
    confirmation,
    confirmPendingAction,
    dismissConfirmation,
    showPreviewPane,
    togglePreviewPane,
    isDesktop,
    executeItem,
    togglePin,
    clearHistory,
    retrySearch,
  } = useCommandCenter()

  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const reducedMotion = useRabitReducedMotion()
  const listboxId = useId()
  const [navStateHint, setNavStateHint] = useState(0)
  const [previewExpandedOnMobile, setPreviewExpandedOnMobile] = useState(false)

  const currentFrame = nestedStack[nestedStack.length - 1]
  const effectiveShowPreview = isDesktop
    ? showPreviewPane
    : previewExpandedOnMobile

  function handleTogglePreview() {
    if (isDesktop) {
      togglePreviewPane()
    } else {
      setPreviewExpandedOnMobile((prev) => !prev)
    }
  }
  const activeOptionId = activeItem
    ? `${listboxId}-opt-${activeIndex}`
    : undefined
  const orderedListItems = results

  useEffect(() => {
    if (open) {
      requestAnimationFrame(() => {
        inputRef.current?.focus()
      })
    }
  }, [open, currentFrame?.id])

  useEffect(() => {
    if (!activeOptionId || !listRef.current) return
    const selected = listRef.current.querySelector<HTMLElement>(
      `[id="${activeOptionId}"]`,
    )
    selected?.scrollIntoView({ block: "nearest" })
  }, [activeOptionId, navStateHint])

  const cycleMode = (direction: 1 | -1) => {
    const idx = SEARCH_TABS.findIndex((tab) => tab.id === parsed.mode)
    const nextIdx = (idx + direction + SEARCH_TABS.length) % SEARCH_TABS.length
    setMode(SEARCH_TABS[nextIdx]!.id)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return

    if (event.key === "ArrowDown") {
      event.preventDefault()
      if (orderedListItems.length === 0) return
      setActiveIndex((activeIndex + 1) % orderedListItems.length)
      setNavStateHint((n) => n + 1)
      return
    }

    if (event.key === "ArrowUp") {
      event.preventDefault()
      if (orderedListItems.length === 0) return
      setActiveIndex(
        (activeIndex - 1 + orderedListItems.length) % orderedListItems.length,
      )
      setNavStateHint((n) => n + 1)
      return
    }

    if (event.key === "Home" && orderedListItems.length > 0) {
      event.preventDefault()
      setActiveIndex(0)
      return
    }

    if (event.key === "End" && orderedListItems.length > 0) {
      event.preventDefault()
      setActiveIndex(orderedListItems.length - 1)
      return
    }

    if (event.key === "Tab" && nestedStack.length === 0) {
      event.preventDefault()
      cycleMode(event.shiftKey ? -1 : 1)
      return
    }

    if (event.key === "Enter") {
      if (confirmation) {
        event.preventDefault()
        confirmPendingAction()
        return
      }
      if ((event.ctrlKey || event.metaKey) && parsed.text.trim()) {
        event.preventDefault()
        setOpen(false)
        router.push(
          `/search?q=${encodeURIComponent(parsed.text)}&mode=${encodeURIComponent(parsed.mode)}`,
        )
        return
      }
      if (activeItem) {
        event.preventDefault()
        void executeItem(activeItem, event.ctrlKey || event.metaKey)
      }
      return
    }

    if (event.key === "Escape") {
      event.preventDefault()
      event.stopPropagation()
      if (confirmation) {
        dismissConfirmation()
        return
      }
      if (nestedStack.length > 0) {
        popNestedView()
        return
      }
      setOpen(false)
    }
  }

  const handleFrameKeyDownCapture = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Escape") return
    if (confirmation) {
      event.preventDefault()
      event.stopPropagation()
      dismissConfirmation()
      return
    }
    if (nestedStack.length > 0) {
      event.preventDefault()
      event.stopPropagation()
      popNestedView()
    }
  }

  const groupedSections: {
    label: string
    items: { item: SearchItem; flatIndex: number }[]
  }[] = []
  const groupIndexMap = new Map<string, number>()

  orderedListItems.forEach((item, flatIndex) => {
    const label = currentFrame
      ? currentFrame.title
      : groupLabelForItem(item, parsed.isEmpty)
    const existingIdx = groupIndexMap.get(label)
    if (existingIdx !== undefined) {
      groupedSections[existingIdx]!.items.push({ item, flatIndex })
    } else {
      groupIndexMap.set(label, groupedSections.length)
      groupedSections.push({ label, items: [{ item, flatIndex }] })
    }
  })

  const fullSearchHref = parsed.text
    ? `/search?q=${encodeURIComponent(parsed.text)}&mode=${encodeURIComponent(parsed.mode)}`
    : "/search"

  return (
    <LazyMotion features={domAnimation}>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="Rabit Command Center"
        description="Search documentation, run commands, switch themes, and explore MCP capabilities."
        className={cn(
          "rabit-cmd-dialog",
          isDesktop ? "rabit-cmd-desktop" : "rabit-cmd-mobile",
        )}
      >
        <div
          data-command-center-root=""
          onKeyDownCapture={handleFrameKeyDownCapture}
          className="rabit-cmd-root-wrap"
        >
          <m.div
            className="rabit-cmd-frame"
            initial={reducedMotion ? false : { opacity: 0.92, scale: 0.99 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.14 }}
          >
            {!isDesktop && (
              <div className="rabit-cmd-mobile-header">
                <NavigationBackButton
                  label={currentFrame ? "Back" : "Close search"}
                  icon={currentFrame ? "arrow-left" : "close"}
                  onBack={() => {
                    if (currentFrame) popNestedView()
                    else setOpen(false)
                  }}
                />
                <div className="rabit-cmd-mobile-title">
                  <span>{currentFrame ? currentFrame.title : "Search"}</span>
                  <small>
                    {currentFrame
                      ? "Command submenu"
                      : "Docs · Commands · Themes · MCP"}
                  </small>
                </div>
                {orderedListItems.length > 0 && (
                  <CommandPreviewToggle
                    pressed={effectiveShowPreview}
                    onToggle={handleTogglePreview}
                  />
                )}
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setOpen(false)}
                >
                  Done
                </Button>
              </div>
            )}

            {isDesktop && currentFrame && (
              <div className="rabit-cmd-breadcrumb-bar">
                <button
                  type="button"
                  className="rabit-cmd-back-chip"
                  onClick={popNestedView}
                >
                  <Icon name="arrow-left" size={12} />
                  <span>All</span>
                </button>
                <Icon
                  name="chevron"
                  size={12}
                  className="rabit-cmd-crumb-sep"
                />
                <strong>{currentFrame.title}</strong>
                <div className="rabit-cmd-crumb-actions">
                  <span className="rabit-cmd-crumb-hint">Esc to go back</span>
                  <CommandPreviewToggle
                    pressed={effectiveShowPreview}
                    onToggle={handleTogglePreview}
                  />
                </div>
              </div>
            )}

            <div className="rabit-cmd-input-row">
              <span className="rabit-cmd-input-icon" aria-hidden="true">
                <Icon
                  name={loading ? "loading" : "search"}
                  size={18}
                  className={loading ? "rabit-cmd-spin" : undefined}
                />
              </span>
              <input
                ref={inputRef}
                data-command-center-input=""
                type="text"
                role="combobox"
                aria-expanded={open}
                aria-autocomplete="list"
                aria-controls={listboxId}
                aria-activedescendant={activeOptionId}
                aria-label="Search Rabit or type a command"
                placeholder={
                  currentFrame
                    ? `Filter ${currentFrame.title.toLowerCase()}…`
                    : "Search docs, > commands, @themes, @mcp…"
                }
                value={query}
                onChange={(event) => {
                  const nextValue = event.target.value
                  setQuery(nextValue)
                  setActiveIndex(0)
                }}
                onKeyDown={handleKeyDown}
                className="rabit-cmd-input"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
              />
              {query.length > 0 && (
                <IconButton
                  label="Clear search query"
                  variant="ghost"
                  onClick={() => {
                    setQuery("")
                    inputRef.current?.focus()
                  }}
                >
                  <Icon name="close" size={16} />
                </IconButton>
              )}
              {isDesktop && (
                <button
                  type="button"
                  className="rabit-cmd-esc-pill"
                  onClick={() =>
                    nestedStack.length > 0 ? popNestedView() : setOpen(false)
                  }
                  aria-label="Close Command Center"
                >
                  ESC
                </button>
              )}
            </div>

            {!currentFrame && (
              <div className="rabit-cmd-tabs-bar">
                <div
                  className="rabit-cmd-tabs"
                  role="tablist"
                  aria-label="Search categories"
                >
                  {SEARCH_TABS.map((tab) => {
                    const selected = parsed.mode === tab.id
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        className={cn(
                          "rabit-cmd-tab",
                          selected && "rabit-cmd-tab-active",
                        )}
                        onClick={() => {
                          if (parsed.modeExplicit && parsed.prefixToken) {
                            setQuery(parsed.text)
                          }
                          setMode(tab.id)
                          setActiveIndex(0)
                          inputRef.current?.focus()
                        }}
                      >
                        <span>{tab.label}</span>
                        {tab.prefixHint && isDesktop && (
                          <kbd>{tab.prefixHint}</kbd>
                        )}
                      </button>
                    )
                  })}
                </div>
                {isDesktop && (
                  <CommandPreviewToggle
                    pressed={effectiveShowPreview}
                    onToggle={handleTogglePreview}
                  />
                )}
              </div>
            )}

            {confirmation && (
              <div className="rabit-cmd-confirm-bar" role="alert">
                <div className="rabit-cmd-confirm-copy">
                  <Icon name="alert" size={16} />
                  <span>{confirmation.message}</span>
                </div>
                <div className="rabit-cmd-confirm-actions">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={dismissConfirmation}
                  >
                    Cancel
                  </Button>
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={confirmPendingAction}
                  >
                    Confirm & apply
                  </Button>
                </div>
              </div>
            )}

            {degradedReason && !currentFrame && (
              <div className="rabit-cmd-status-banner" role="status">
                <div className="rabit-cmd-status-copy">
                  <Icon
                    name={degradedReason === "offline" ? "wifi-off" : "alert"}
                    size={16}
                  />
                  <span>
                    {degradedReason === "offline"
                      ? "You appear offline. Showing local commands, themes, and cached navigation."
                      : "Docs search is temporarily unavailable. Local commands are available."}
                  </span>
                </div>
                <Button
                  className="rabit-cmd-retry"
                  size="xs"
                  variant="ghost"
                  leading={<Icon name="refresh" size={12} />}
                  onClick={retrySearch}
                >
                  Retry
                </Button>
              </div>
            )}

            <div
              className={cn(
                "rabit-cmd-body",
                effectiveShowPreview &&
                  orderedListItems.length > 0 &&
                  "rabit-cmd-body-split",
              )}
            >
              <div
                ref={listRef}
                id={listboxId}
                role="listbox"
                aria-label="Search results"
                className="rabit-cmd-list"
              >
                {parsed.isEmpty &&
                  !currentFrame &&
                  recentEntries.length > 0 && (
                    <div className="rabit-cmd-recent-bar">
                      <span>
                        Recent activity ({recentEntries.length})
                        {pinnedItems.length > 0
                          ? ` · ${pinnedItems.length} pinned`
                          : ""}
                      </span>
                      <Button
                        size="xs"
                        variant="ghost"
                        leading={<Icon name="trash" size={12} />}
                        onClick={clearHistory}
                        className="rabit-cmd-clear-history"
                      >
                        Clear recent
                      </Button>
                    </div>
                  )}

                {groupedSections.length > 0 ? (
                  groupedSections.map((group) => (
                    <div
                      key={group.label}
                      className="rabit-cmd-group"
                      role="group"
                      aria-label={group.label}
                    >
                      <div className="rabit-cmd-group-heading">
                        {group.label}
                      </div>
                      {group.items.map(({ item, flatIndex }) => {
                        const selected = flatIndex === activeIndex
                        return (
                          <div
                            key={item.id}
                            id={`${listboxId}-opt-${flatIndex}`}
                            role="option"
                            aria-selected={selected}
                            data-selected={selected ? "true" : undefined}
                            className={cn(
                              "rabit-cmd-item",
                              selected && "rabit-cmd-item-selected",
                            )}
                            onMouseMove={() => {
                              if (activeIndex !== flatIndex) {
                                setActiveIndex(flatIndex)
                              }
                            }}
                            onClick={() => void executeItem(item, false)}
                          >
                            <span
                              className="rabit-cmd-item-icon"
                              aria-hidden="true"
                            >
                              <Icon name={item.icon} size={16} />
                            </span>
                            <div className="rabit-cmd-item-copy">
                              <div className="rabit-cmd-item-title-row">
                                <span className="rabit-cmd-item-title">
                                  <HighlightText
                                    text={item.title}
                                    query={parsed.text}
                                  />
                                </span>
                                {item.preview?.palette && (
                                  <span
                                    className="rabit-cmd-swatches"
                                    aria-hidden="true"
                                  >
                                    {item.preview.palette
                                      .slice(0, 4)
                                      .map((hex, i) => (
                                        <span
                                          key={i}
                                          style={{ backgroundColor: hex }}
                                        />
                                      ))}
                                  </span>
                                )}
                              </div>
                              <div className="rabit-cmd-item-meta">
                                <span>{item.breadcrumb}</span>
                                {item.subtitle && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="rabit-cmd-item-subtitle">
                                      <HighlightText
                                        text={item.subtitle}
                                        query={parsed.text}
                                        maxLength={72}
                                      />
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>
                            <div className="rabit-cmd-item-trailing">
                              {item.badges?.slice(0, 2).map((badge) => (
                                <span key={badge} className="rabit-cmd-badge">
                                  {badge}
                                </span>
                              ))}
                              {item.kind === "command" && (
                                <button
                                  type="button"
                                  className={cn(
                                    "rabit-cmd-pin-btn",
                                    item.pinned && "rabit-cmd-pin-active",
                                  )}
                                  aria-label={
                                    item.pinned
                                      ? `Unpin ${item.title}`
                                      : `Pin ${item.title}`
                                  }
                                  title={
                                    item.pinned
                                      ? "Unpin command"
                                      : "Pin command"
                                  }
                                  onClick={(event) => {
                                    event.stopPropagation()
                                    togglePin(item)
                                  }}
                                >
                                  <Icon name="bookmark" size={16} />
                                </button>
                              )}
                              {item.nestedViewId && (
                                <Icon
                                  name="arrow"
                                  size={16}
                                  className="rabit-cmd-chevron"
                                />
                              )}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  ))
                ) : (
                  <div className="rabit-cmd-empty-state">
                    <RabitIllustration
                      name={
                        degradedReason === "offline"
                          ? "offline"
                          : degradedReason === "error"
                            ? "failed"
                            : "no-search-results"
                      }
                      size="sm"
                      decorative
                    />
                    <h3>
                      {degradedReason === "offline"
                        ? "No offline results found"
                        : degradedReason === "error"
                          ? "Search index unavailable"
                          : `No results for "${parsed.text || query}"`}
                    </h3>
                    <p>
                      {parsed.mode !== "all"
                        ? `Nothing matched in ${parsed.mode}. Try switching to All or adjusting your keywords.`
                        : "Try searching for algorithms, Theme Studio presets, or > commands."}
                    </p>
                    <div className="rabit-cmd-empty-actions">
                      {parsed.mode !== "all" && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => {
                            if (parsed.modeExplicit && parsed.prefixToken) {
                              setQuery(parsed.text)
                            }
                            setMode("all")
                          }}
                        >
                          Search All categories
                        </Button>
                      )}
                      <Button asChild size="sm" variant="outline">
                        <Link
                          href={fullSearchHref}
                          onClick={() => setOpen(false)}
                        >
                          Open full Search page
                        </Link>
                      </Button>
                    </div>
                  </div>
                )}
              </div>

              {effectiveShowPreview && activeItem && (
                <aside
                  className="rabit-cmd-preview"
                  aria-label="Selected result preview"
                >
                  <div className="rabit-cmd-preview-dots" aria-hidden="true" />
                  <div className="rabit-cmd-preview-content">
                    <div className="rabit-cmd-preview-header">
                      <span className="rabit-cmd-preview-kicker">
                        {activeItem.breadcrumb}
                      </span>
                      <h4>{activeItem.title}</h4>
                    </div>

                    {activeItem.preview?.palette && (
                      <div className="rabit-cmd-preview-palette">
                        {activeItem.preview.palette.map((hex, idx) => (
                          <div
                            key={idx}
                            className="rabit-cmd-preview-swatch-tile"
                          >
                            <span
                              className="rabit-cmd-preview-swatch-color"
                              style={{ backgroundColor: hex }}
                            />
                            <code>{hex}</code>
                          </div>
                        ))}
                      </div>
                    )}

                    {(activeItem.description ||
                      activeItem.preview?.summary) && (
                      <p className="rabit-cmd-preview-summary">
                        <HighlightText
                          text={
                            activeItem.preview?.summary ||
                            activeItem.description ||
                            ""
                          }
                          query={parsed.text}
                          maxLength={220}
                        />
                      </p>
                    )}

                    {activeItem.preview?.headings &&
                      activeItem.preview.headings.length > 0 && (
                        <div className="rabit-cmd-preview-section">
                          <span className="rabit-cmd-preview-label">
                            In this article
                          </span>
                          <div className="rabit-cmd-preview-headings">
                            {activeItem.preview.headings.map((h) => (
                              <Link
                                key={h.href}
                                href={h.href}
                                onClick={() => setOpen(false)}
                                className="rabit-cmd-preview-heading-link"
                              >
                                <Icon name="wrap-text" size={12} />
                                <span>{h.title}</span>
                              </Link>
                            ))}
                          </div>
                        </div>
                      )}

                    {activeItem.preview?.mcpScopes &&
                      activeItem.preview.mcpScopes.length > 0 && (
                        <div className="rabit-cmd-preview-section">
                          <span className="rabit-cmd-preview-label">
                            Required MCP scopes
                          </span>
                          <div className="rabit-cmd-preview-tags">
                            {activeItem.preview.mcpScopes.map((scope) => (
                              <code key={scope}>{scope}</code>
                            ))}
                          </div>
                        </div>
                      )}

                    {activeItem.preview?.tags &&
                      activeItem.preview.tags.length > 0 && (
                        <div className="rabit-cmd-preview-tags">
                          {activeItem.preview.tags.map((tag) => (
                            <span key={tag} className="rabit-cmd-badge">
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}

                    <div className="rabit-cmd-preview-cta">
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => void executeItem(activeItem, false)}
                      >
                        {activeItem.nestedViewId
                          ? "Browse options"
                          : activeItem.kind === "command" ||
                              activeItem.kind === "theme"
                            ? "Run action"
                            : "Open destination"}
                      </Button>
                    </div>
                  </div>
                </aside>
              )}
            </div>

            <footer className="rabit-cmd-footer">
              {isDesktop ? (
                <>
                  <div className="rabit-cmd-hints">
                    <span>
                      <kbd>↑</kbd> <kbd>↓</kbd> Navigate
                    </span>
                    <span>
                      <kbd>↵</kbd> Select
                    </span>
                    <span>
                      <kbd>Tab</kbd> Mode
                    </span>
                    <span>
                      <kbd>Esc</kbd> {nestedStack.length > 0 ? "Back" : "Close"}
                    </span>
                  </div>
                  <Link
                    href={fullSearchHref}
                    className="rabit-cmd-full-link"
                    onClick={() => setOpen(false)}
                  >
                    <span>Open Search page</span>
                    <Icon name="arrow" size={12} />
                  </Link>
                </>
              ) : (
                <Link
                  href={fullSearchHref}
                  className="rabit-cmd-full-link"
                  onClick={() => setOpen(false)}
                >
                  <span>Open full search results page</span>
                  <Icon name="arrow" size={16} />
                </Link>
              )}
            </footer>
          </m.div>
        </div>
      </Dialog>
    </LazyMotion>
  )
}
