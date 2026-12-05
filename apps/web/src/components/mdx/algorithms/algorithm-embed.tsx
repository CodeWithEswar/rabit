"use client"

import { AlgorithmPlaybackToolbar } from "@/features/algorithms/components/algorithm-playback-toolbar"
import { ArrayBarRenderer } from "@/features/algorithms/components/renderers/array-bar-renderer"
import { RendererHost } from "@/features/algorithms/components/renderers/renderer-host"
import { SourceCodePanel } from "@/features/algorithms/components/source-code-panel"
import {
  VisualizationCanvasToolbarProvider,
  VisualizationViewOptions,
} from "@/features/algorithms/components/visualization-view-options"
import {
  useAlgorithmSessionStore,
  useResolvedVisualizationOptions,
} from "@/features/algorithms/stores/algorithm-session-store"
import {
  applyUniversalEvent,
  generateExecutionTrace,
  PlaybackController,
  type AlgorithmEmbedMode,
  type ArrayFixtureInput,
  type PlaybackSnapshot,
  type PlaybackSpeed,
  type SupportedLanguage,
  type UniversalVisualizationState,
} from "@rabit/algorithm-engine"
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  InsetPanel,
  Stack,
  Text,
  Tooltip,
} from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import Link from "next/link"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { AlgorithmComparison } from "./algorithm-comparison"
import {
  buildAlgorithmInputForDoc,
  resolveDocPaths,
  resolveValidatedAlgorithm,
} from "./helpers"
import { OperationCounter } from "./operation-counter"

export function AlgorithmEmbed({
  algorithmId,
  preset = "classic",
  variant,
  mode = "compact",
  compareWith,
}: {
  algorithmId: string
  preset?: string
  variant?: string
  mode?: AlgorithmEmbedMode
  compareWith?: readonly string[]
}) {
  const def = useMemo(
    () => resolveValidatedAlgorithm({ algorithmId, preset, mode, variant }),
    [algorithmId, preset, mode, variant],
  )
  const paths = useMemo(
    () => resolveDocPaths(def, { preset, variant }),
    [def, preset, variant],
  )
  const input = useMemo(
    () => buildAlgorithmInputForDoc(def, preset),
    [def, preset],
  )
  const effectiveVariant = variant ?? def.defaultVariant

  const [controller] = useState(
    () =>
      new PlaybackController<ArrayFixtureInput, UniversalVisualizationState>({
        baseIntervalMs: 460,
      }),
  )

  const [snapshot, setSnapshot] = useState<
    PlaybackSnapshot<ArrayFixtureInput, UniversalVisualizationState>
  >(() => controller.getSnapshot())
  const [traceLoaded, setTraceLoaded] = useState(false)
  const [language, setLanguage] = useState<SupportedLanguage>("pseudocode")
  const [fullscreen, setFullscreen] = useState(false)
  const embedRef = useRef<HTMLDivElement | null>(null)
  const speed = useAlgorithmSessionStore((s) => s.speed)
  const setSpeed = useAlgorithmSessionStore((s) => s.setSpeed)

  useEffect(() => {
    controller.setSpeed(speed)
  }, [controller, speed])

  useEffect(() => {
    if (!fullscreen || typeof document === "undefined") return
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = prev
    }
  }, [fullscreen])

  useEffect(() => {
    const unsub = controller.subscribe((next) => setSnapshot(next))
    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        controller.pause()
      }
    }
    document.addEventListener("visibilitychange", onVisibility)
    return () => {
      document.removeEventListener("visibilitychange", onVisibility)
      unsub()
      controller.destroy()
    }
  }, [controller])

  const initialPreviewState = useMemo(
    () => def.createInitialState(input, 1337, effectiveVariant),
    [def, effectiveVariant, input],
  )

  const ensureLoaded = useCallback(() => {
    if (traceLoaded) return true
    const out = generateExecutionTrace(def, input, {
      variant: effectiveVariant,
      seed: 1337,
      limits: { maxTraceEvents: 6000 },
    })
    if (!out.ok) return false
    controller.loadTrace(
      out.trace as Parameters<typeof controller.loadTrace>[0],
      applyUniversalEvent,
    )
    setTraceLoaded(true)
    return true
  }, [controller, def, effectiveVariant, input, traceLoaded])

  const handleTogglePlay = () => {
    if (!ensureLoaded()) return
    controller.togglePlayPause()
  }

  const handleStepForward = () => {
    if (!ensureLoaded()) return
    controller.stepForward()
  }

  const handleStepBackward = () => {
    if (!ensureLoaded()) return
    controller.stepBackward()
  }

  const handleRestart = () => {
    if (!ensureLoaded()) return
    controller.restart()
  }

  const handleChangeSpeed = (nextSpeed: PlaybackSpeed) => {
    controller.setSpeed(nextSpeed)
    setSpeed(nextSpeed)
  }

  const viewOptions = useResolvedVisualizationOptions(def.id)

  if (mode === "comparison") {
    const group = [
      def.id,
      ...(compareWith ?? ["insertion-sort", "merge-sort"]),
    ].filter((id, idx, arr) => arr.indexOf(id) === idx)
    return (
      <AlgorithmComparison
        algorithms={group}
        preset={preset === "classic" ? "nearly-sorted" : preset}
      />
    )
  }

  const activeState = snapshot.state ?? initialPreviewState
  const displayedStep = Math.max(0, snapshot.currentStep + 1)

  const embedBody = (
    <Card
      ref={embedRef}
      tabIndex={-1}
      variant="framed"
      style={
        fullscreen
          ? { height: "100%", margin: 0, overflow: "auto" }
          : { marginBlock: "1rem" }
      }
      aria-label={`${def.name} interactive embed`}
    >
      <CardHeader>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "0.5rem",
            width: "100%",
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "0.2rem",
              minWidth: 0,
            }}
          >
            <strong style={{ fontSize: "0.98rem" }}>
              {def.name} — Live Interactive Trace
            </strong>
            <Text
              variant="caption"
              as="span"
              style={{
                color: "var(--text-secondary)",
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {traceLoaded
                ? `Step ${displayedStep} / ${snapshot.totalSteps}`
                : "Lazy session ready"}
            </Text>
          </div>
          <div className="rabit-algo-embed-actions">
            <VisualizationViewOptions algorithmId={def.id} />
            <Tooltip label="Open Algorithm Lab" side="bottom">
              <Button
                asChild
                size="icon"
                variant="outline"
                className="rabit-embed-lab-link"
              >
                <Link
                  href={paths.visualizationPath}
                  aria-label="Open Algorithm Lab"
                >
                  <Icon name="play" size={16} />
                </Link>
              </Button>
            </Tooltip>
          </div>
        </div>
      </CardHeader>

      <CardContent>
        <Stack gap={12}>
          <InsetPanel>
            <Text
              variant="small"
              as="p"
              style={{ margin: 0, color: "var(--text-secondary)" }}
            >
              {activeState.lastExplanation ||
                `Click Play or Next step to generate and inspect canonical ${def.name} execution steps.`}
            </Text>
          </InsetPanel>

          <VisualizationCanvasToolbarProvider value>
            <div
              style={{
                padding: "0.75rem",
                borderRadius: 10,
                border: "1px solid var(--border)",
                background: "var(--viz-canvas-bg, var(--surface))",
                overflowX: "auto",
              }}
            >
              {mode === "full" && traceLoaded ? (
                <RendererHost
                  rendererId={def.rendererId}
                  algorithmId={def.id}
                  state={activeState}
                  selectedVariant={effectiveVariant}
                  onSeekStep={(step) => {
                    if (ensureLoaded()) controller.seek(step)
                  }}
                />
              ) : def.category === "searching" ||
                def.category === "arrays" ||
                def.category === "linked-lists" ? (
                <RendererHost
                  rendererId={def.rendererId}
                  algorithmId={def.id}
                  state={activeState}
                  selectedVariant={effectiveVariant}
                  onSeekStep={(step) => {
                    if (ensureLoaded()) controller.seek(step)
                  }}
                />
              ) : (
                <ArrayBarRenderer
                  state={activeState}
                  showIndices={viewOptions.showIndices}
                  showComparison={viewOptions.showComparison}
                />
              )}
            </div>
          </VisualizationCanvasToolbarProvider>

          <AlgorithmPlaybackToolbar
            status={traceLoaded ? snapshot.status : "ready"}
            currentStep={snapshot.currentStep}
            totalSteps={snapshot.totalSteps}
            speed={snapshot.speed}
            hasTrace={traceLoaded}
            canLazyStart
            supportsReverse={def.capabilities.supportsReversePlayback}
            fullscreen={fullscreen}
            scopeRef={embedRef}
            enableGlobalShortcuts={fullscreen}
            onPlayPause={handleTogglePlay}
            onRestart={handleRestart}
            onStepBackward={handleStepBackward}
            onStepForward={handleStepForward}
            onSeek={(step) => {
              if (ensureLoaded()) controller.seek(step)
            }}
            onJumpToStart={() => {
              if (ensureLoaded()) controller.jumpToStart()
            }}
            onJumpToEnd={() => {
              if (ensureLoaded()) controller.jumpToEnd()
            }}
            onChangeSpeed={handleChangeSpeed}
            onToggleFullscreen={() => setFullscreen((v) => !v)}
            onExitFullscreen={() => setFullscreen(false)}
          />

          <OperationCounter
            metrics={activeState.metrics}
            algorithmId={def.id}
            showShifts={def.id === "insertion-sort" || def.id === "shell-sort"}
            showAuxiliary={!def.complexity.inPlace}
            isSearch={def.category === "searching"}
          />

          {(mode === "guided" || mode === "full") && (
            <SourceCodePanel
              definitions={def.sourceCode}
              selectedLanguage={language}
              activeLocationKey={activeState.lastLocationKey}
              onChangeLanguage={setLanguage}
            />
          )}
        </Stack>
      </CardContent>
    </Card>
  )

  if (fullscreen && typeof document !== "undefined") {
    return createPortal(
      <div
        className="ui-fullscreen"
        role="dialog"
        aria-modal="true"
        aria-label={`${def.name} fullscreen embed`}
      >
        {embedBody}
      </div>,
      document.body,
    )
  }

  return embedBody
}
