"use client"

import {
  getLanguageMetadata,
  type SourceCodeDefinition,
  type SupportedLanguage,
} from "@rabit/algorithm-engine"
import { CopyButton, DropdownMenu, IconButton, SelectField } from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import { useEffect, useId, useMemo, useRef, useState, type CSSProperties } from "react"
import { createPortal } from "react-dom"

export function SourceCodePanel({
  definitions,
  selectedLanguage,
  activeLocationKey,
  onChangeLanguage,
}: {
  definitions: readonly SourceCodeDefinition[]
  selectedLanguage: SupportedLanguage
  activeLocationKey?: string
  onChangeLanguage: (language: SupportedLanguage) => void
}) {
  const [wrapLines, setWrapLines] = useState(false)
  const [showNumbers, setShowNumbers] = useState(true)
  const [fullscreen, setFullscreen] = useState(false)
  const [autoScroll, setAutoScroll] = useState(true)
  const [expanded, setExpanded] = useState(false)
  const [previewOverflows, setPreviewOverflows] = useState(false)
  const sourceId = useId()
  const scrollContainerRef = useRef<HTMLDivElement>(null)
  const codeLinesRef = useRef<HTMLDivElement>(null)
  const activeLineRef = useRef<HTMLDivElement>(null)

  const currentDef = useMemo(
    () =>
      definitions.find((d) => d.language === selectedLanguage) ??
      definitions[0],
    [definitions, selectedLanguage],
  )

  const [highlighted, setHighlighted] = useState<{
    key: string
    lines: { text: string; dark?: string; light?: string }[][]
  } | null>(null)

  const defKey = currentDef
    ? `${currentDef.language}:${currentDef.version}:${currentDef.source.length}`
    : "none"

  // Highlight source once per language/version change (never on every execution step).
  useEffect(() => {
    if (!currentDef) return
    let active = true
    const meta = getLanguageMetadata(currentDef.language)
    void import("@rabit/content/highlight")
      .then((mod) => mod.highlightCode(currentDef.source, meta.shikiLanguage))
      .then((tokens) => {
        if (active && tokens) {
          setHighlighted({ key: defKey, lines: tokens })
        }
      })
      .catch(() => {
        // Fallback plain rendering remains crisp if highlighter chunk fails to load.
      })
    return () => {
      active = false
    }
  }, [currentDef, defKey])

  const activeRange =
    activeLocationKey && currentDef
      ? currentDef.locations[activeLocationKey]
      : undefined

  useEffect(() => {
    if (!autoScroll || !activeRange || (expanded && !fullscreen)) return
    const el = activeLineRef.current
    if (el && typeof el.scrollIntoView === "function") {
      el.scrollIntoView({ block: "nearest", behavior: "smooth" })
    }
  }, [autoScroll, activeRange, expanded, fullscreen])

  useEffect(() => {
    if (expanded || fullscreen) return
    const viewport = scrollContainerRef.current
    const lines = codeLinesRef.current
    if (!viewport || !lines) return

    function measure() {
      if (viewport) {
        setPreviewOverflows(viewport.scrollHeight > viewport.clientHeight + 1)
      }
    }

    measure()
    if (typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(measure)
    observer.observe(viewport)
    observer.observe(lines)
    return () => observer.disconnect()
  }, [currentDef, expanded, fullscreen])

  useEffect(() => {
    if (!fullscreen || typeof document === "undefined") return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setFullscreen(false)
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener("keydown", handleKeyDown)
    }
  }, [fullscreen])

  if (!currentDef) {
    return (
      <div className="rabit-code-panel">
        <div className="rabit-algo-surface">
          <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: "0.85rem" }}>
            No verified source mapping available for this algorithm.
          </p>
        </div>
      </div>
    )
  }

  const rawLines = currentDef.source.split(/\r?\n/)
  const tokensForRender =
    highlighted?.key === defKey ? highlighted.lines : undefined
  const meta = getLanguageMetadata(currentDef.language)

  const mobileCodeActions = [
    {
      id: "autoscroll",
      label: "Auto-scroll active line",
      icon: <Icon name="pin" size={16} />,
      checked: autoScroll,
      onSelect: () => setAutoScroll((v) => !v),
    },
    {
      id: "wrap",
      label: "Wrap long lines",
      icon: <Icon name="wrap-text" size={16} />,
      checked: wrapLines,
      onSelect: () => setWrapLines((v) => !v),
    },
    {
      id: "numbers",
      label: "Line numbers",
      icon: <Icon name="code" size={16} />,
      checked: showNumbers,
      onSelect: () => setShowNumbers((v) => !v),
    },
  ]

  const panelNode = (
    <section
      className="rabit-code-panel"
      data-fullscreen={fullscreen ? "true" : undefined}
      data-expanded={expanded && !fullscreen ? "true" : undefined}
      data-wrap={wrapLines ? "true" : undefined}
      aria-label="Synchronized source code"
      role={fullscreen ? "dialog" : undefined}
      aria-modal={fullscreen ? true : undefined}
    >
      <div className="rabit-code-toolbar">
        <div className="rabit-code-toolbar-lang">
          <SelectField
            label="Source code language"
            value={currentDef.language}
            valueLabel={meta.label}
            onValueChange={(value) => onChangeLanguage(value as SupportedLanguage)}
            options={definitions.map((d) => ({
              value: d.language,
              label: getLanguageMetadata(d.language).label,
            }))}
          />
        </div>

        <span
          className="rabit-algo-kicker rabit-code-support-label"
          title={
            meta.canExecuteDirectly
              ? "Canonical TypeScript execution"
              : "Synchronized reference code mapped to canonical trace"
          }
        >
          {meta.supportLabel}
        </span>

        <div className="rabit-code-toolbar-actions">
          <div className="rabit-code-desktop-toggles">
            <IconButton
              label={autoScroll ? "Pause auto-scroll" : "Auto-scroll active line"}
              tooltip={autoScroll ? "Auto-scroll on" : "Auto-scroll off"}
              variant={autoScroll ? "primary" : "ghost"}
              onClick={() => setAutoScroll((v) => !v)}
            >
              <Icon name="pin" size={16} />
            </IconButton>
            <IconButton
              label={wrapLines ? "Disable line wrapping" : "Wrap long lines"}
              tooltip="Toggle wrap"
              variant={wrapLines ? "primary" : "ghost"}
              onClick={() => setWrapLines((v) => !v)}
            >
              <Icon name="wrap-text" size={16} />
            </IconButton>
            <IconButton
              label={showNumbers ? "Hide line numbers" : "Show line numbers"}
              tooltip="Toggle line numbers"
              variant={showNumbers ? "primary" : "ghost"}
              onClick={() => setShowNumbers((v) => !v)}
            >
              <Icon name="code" size={16} />
            </IconButton>
          </div>
          <CopyButton value={currentDef.source} />
          <IconButton
            label={fullscreen ? "Exit fullscreen code" : "Fullscreen source code"}
            tooltip={fullscreen ? "Exit fullscreen" : "Fullscreen code"}
            variant={fullscreen ? "outline" : "ghost"}
            onClick={() => setFullscreen((v) => !v)}
          >
            <Icon name={fullscreen ? "close" : "expand"} size={16} />
          </IconButton>
          <div className="rabit-code-mobile-menu">
            <DropdownMenu
              align="end"
              header="Code options"
              actions={mobileCodeActions}
              trigger={
                <IconButton label="Code options" tooltip={false}>
                  <Icon name="more-vertical" size={16} />
                </IconButton>
              }
            />
          </div>
        </div>
      </div>

      <div id={sourceId} ref={scrollContainerRef} className="rabit-code-scroll">
        <div ref={codeLinesRef}>
          {rawLines.map((lineText, idx) => {
            const lineNumber = idx + 1
            const isActive =
              Boolean(activeRange) &&
              lineNumber >= activeRange!.startLine &&
              lineNumber <= activeRange!.endLine
            const lineTokens = tokensForRender?.[idx]
            const attachRef = isActive && lineNumber === activeRange?.startLine

            return (
              <div
                key={lineNumber}
                ref={attachRef ? activeLineRef : undefined}
                className="rabit-code-line"
                data-active={isActive ? "true" : undefined}
                data-line-number={lineNumber}
              >
                {showNumbers && (
                  <span className="rabit-code-ln" aria-hidden="true">
                    {lineNumber}
                  </span>
                )}
                <code style={{ flex: 1, minWidth: 0 }}>
                  {lineTokens
                    ? lineTokens.map((tok, tIdx) => (
                        <span
                          key={tIdx}
                          className="rabit-code-tok"
                          style={
                            {
                              "--tok-light": tok.light,
                              "--tok-dark": tok.dark,
                            } as CSSProperties
                          }
                        >
                          {tok.text}
                        </span>
                      ))
                    : lineText || " "}
                </code>
              </div>
            )
          })}
        </div>
      </div>

      {!fullscreen && (previewOverflows || expanded) && (
        <div className="rabit-code-preview-actions">
          <IconButton
            label={expanded ? "Show code preview" : "Show full code"}
            variant="ghost"
            aria-controls={sourceId}
            aria-expanded={expanded}
            onClick={(event) => {
              const trigger = event.currentTarget
              setExpanded(!expanded)
              if (expanded) {
                requestAnimationFrame(() => trigger.scrollIntoView({ block: "nearest" }))
              }
            }}
          >
            <Icon name="chevron" size={16} />
          </IconButton>
        </div>
      )}

      {activeRange?.label && (
        <div className="rabit-viz-caption-strip">
          <div style={{ display: "flex", alignItems: "flex-start", gap: "0.45rem", minWidth: 0 }}>
            <span style={{ display: "inline-flex", flex: "none", marginTop: "0.14rem" }}>
              <Icon name="code" size={16} />
            </span>
            <span style={{ minWidth: 0, lineHeight: 1.45 }}>
              Active region: <strong>{activeRange.label}</strong>{" "}
              <span style={{ whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>
                (L{activeRange.startLine}
                {activeRange.endLine !== activeRange.startLine
                  ? `–${activeRange.endLine}`
                  : ""}
                )
              </span>
            </span>
          </div>
        </div>
      )}
    </section>
  )

  if (fullscreen && typeof document !== "undefined") {
    return createPortal(panelNode, document.body)
  }

  return panelNode
}
