"use client"

import {
  Button,
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Tooltip,
} from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from "react"
import {
  getSupportedVisualizationOptions,
  isVisualizationOptionDisabled,
  type VisualizationOptionId,
} from "../config/visualization-options"
import {
  useAlgorithmSessionStore,
  useResolvedVisualizationOptions,
} from "../stores/algorithm-session-store"

const COMPACT_TOOLBAR_BREAKPOINT_PX = 440

const VisualizationCanvasToolbarContext = createContext(false)

export const VisualizationCanvasToolbarProvider =
  VisualizationCanvasToolbarContext.Provider

export function useInsideVisualizationCanvasToolbar() {
  return useContext(VisualizationCanvasToolbarContext)
}

function useCompactViewOptionsMode(
  anchorRef: RefObject<HTMLDivElement | null>,
  explicitCompact?: boolean,
) {
  const [narrowContainer, setNarrowContainer] = useState(false)
  const [narrowViewport, setNarrowViewport] = useState(false)

  useEffect(() => {
    if (explicitCompact !== undefined || typeof window === "undefined") return

    const mql = window.matchMedia?.("(max-width: 39.99rem)")
    const syncViewport = () => {
      setNarrowViewport(
        mql ? mql.matches : window.innerWidth < COMPACT_TOOLBAR_BREAKPOINT_PX,
      )
    }
    syncViewport()
    mql?.addEventListener?.("change", syncViewport)
    window.addEventListener("resize", syncViewport)

    const anchorEl = anchorRef.current
    const containerEl =
      anchorEl?.closest<HTMLElement>(
        ".rabit-viz-toolbar, .rabit-sort-stage, .rabit-algo-card, .rabit-viz-canvas-shell",
      ) ?? anchorEl?.parentElement

    let observer: ResizeObserver | undefined
    if (containerEl && typeof ResizeObserver !== "undefined") {
      const updateWidth = (width: number) => {
        if (width > 0) {
          setNarrowContainer(width < COMPACT_TOOLBAR_BREAKPOINT_PX)
        }
      }
      updateWidth(containerEl.getBoundingClientRect().width)
      observer = new ResizeObserver((entries) => {
        const entry = entries[0]
        if (entry) {
          updateWidth(entry.contentRect.width)
        }
      })
      observer.observe(containerEl)
    }

    return () => {
      mql?.removeEventListener?.("change", syncViewport)
      window.removeEventListener("resize", syncViewport)
      observer?.disconnect()
    }
  }, [anchorRef, explicitCompact])

  return explicitCompact ?? (narrowContainer || narrowViewport)
}

export function VisualizationViewOptions({
  algorithmId,
  includePlaybackOptions = false,
  hiddenOptionIds,
  compact,
  className,
}: {
  algorithmId: string
  includePlaybackOptions?: boolean
  hiddenOptionIds?: readonly VisualizationOptionId[]
  compact?: boolean
  className?: string
}) {
  const anchorRef = useRef<HTMLDivElement | null>(null)
  const isCompact = useCompactViewOptionsMode(anchorRef, compact)

  const [menuOpen, setMenuOpen] = useState(false)

  const hydrateFromStorage = useAlgorithmSessionStore(
    (s) => s.hydrateFromStorage,
  )
  const setVisualizationOption = useAlgorithmSessionStore(
    (s) => s.setVisualizationOption,
  )
  const resetVisualizationOptions = useAlgorithmSessionStore(
    (s) => s.resetVisualizationOptions,
  )

  useEffect(() => {
    hydrateFromStorage()
  }, [hydrateFromStorage])

  const options = useMemo(
    () =>
      getSupportedVisualizationOptions({
        algorithmId,
        includePlaybackOptions,
      }).filter((opt) => !hiddenOptionIds?.includes(opt.id)),
    [algorithmId, hiddenOptionIds, includePlaybackOptions],
  )

  const values = useResolvedVisualizationOptions(
    algorithmId,
    includePlaybackOptions,
  )

  const visualizationGroup = useMemo(
    () => options.filter((opt) => opt.group === "visualization"),
    [options],
  )
  const behaviorGroup = useMemo(
    () => options.filter((opt) => opt.group === "behavior"),
    [options],
  )

  const hasChanges = options.some((opt) => values[opt.id] !== opt.defaultValue)

  if (options.length === 0) return null

  return (
    <div
      ref={anchorRef}
      className={
        className
          ? `rabit-view-options-anchor ${className}`
          : "rabit-view-options-anchor"
      }
      data-compact={isCompact ? "true" : undefined}
    >
      <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
        <Tooltip
          label="View options"
          description="Overlays, indices, and playback display"
          side="bottom"
          disabled={menuOpen}
        >
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              size={isCompact ? "icon" : "sm"}
              variant="outline"
              aria-label="View options"
              className="rabit-view-options-trigger"
            >
              <Icon name="settings" size={16} />
              {!isCompact && (
                <>
                  <span>View</span>
                  <Icon name="chevron" size={12} />
                </>
              )}
            </Button>
          </DropdownMenuTrigger>
        </Tooltip>
        <DropdownMenuContent align="end" className="rabit-view-options-menu">
          {visualizationGroup.length > 0 && (
            <>
              <DropdownMenuLabel>Visualization</DropdownMenuLabel>
              {visualizationGroup.map((opt) => {
                const disabled = isVisualizationOptionDisabled(opt, values)
                return (
                  <DropdownMenuCheckboxItem
                    key={opt.id}
                    checked={values[opt.id]}
                    disabled={disabled}
                    description={opt.description}
                    onSelect={(event) => event.preventDefault()}
                    onCheckedChange={(checked) =>
                      setVisualizationOption(
                        algorithmId,
                        opt.id,
                        checked === true,
                      )
                    }
                  >
                    {opt.label}
                  </DropdownMenuCheckboxItem>
                )
              })}
            </>
          )}

          {visualizationGroup.length > 0 && behaviorGroup.length > 0 && (
            <DropdownMenuSeparator />
          )}

          {behaviorGroup.length > 0 && (
            <>
              <DropdownMenuLabel>Behavior</DropdownMenuLabel>
              {behaviorGroup.map((opt) => {
                const disabled = isVisualizationOptionDisabled(opt, values)
                return (
                  <DropdownMenuCheckboxItem
                    key={opt.id}
                    checked={values[opt.id]}
                    disabled={disabled}
                    description={opt.description}
                    onSelect={(event) => event.preventDefault()}
                    onCheckedChange={(checked) =>
                      setVisualizationOption(
                        algorithmId,
                        opt.id,
                        checked === true,
                      )
                    }
                  >
                    {opt.label}
                  </DropdownMenuCheckboxItem>
                )
              })}
            </>
          )}

          <DropdownMenuSeparator />
          <DropdownMenuItem
            disabled={!hasChanges}
            onSelect={() =>
              resetVisualizationOptions(algorithmId, includePlaybackOptions)
            }
          >
            <Icon name="refresh" size={16} />
            <span>Reset to defaults</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
