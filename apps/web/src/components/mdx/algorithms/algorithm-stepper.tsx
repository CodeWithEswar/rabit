"use client"

import { ArrayBarRenderer } from "@/features/algorithms/components/renderers/array-bar-renderer"
import { ArrayCellRenderer } from "@/features/algorithms/components/renderers/array-cell-renderer"
import { RendererHost } from "@/features/algorithms/components/renderers/renderer-host"
import { SourceCodePanel } from "@/features/algorithms/components/source-code-panel"
import {
  applyUniversalEvent,
  generateExecutionTrace,
  type SupportedLanguage,
  type UniversalVisualizationState,
} from "@rabit/algorithm-engine"
import { Button, Card, CardContent, CardHeader, InsetPanel, SelectField, Stack, Text } from "@rabit/ui"
import { useMemo, useState } from "react"
import {
  buildAlgorithmInputForDoc,
  resolveValidatedAlgorithm,
  WALKTHROUGH_STAGES,
} from "./helpers"
import { OperationCounter } from "./operation-counter"

export function AlgorithmStepper({
  algorithmId,
  preset = "classic",
  walkthroughId,
}: {
  algorithmId: string
  preset?: string
  walkthroughId: string
}) {
  const def = useMemo(
    () => resolveValidatedAlgorithm({ algorithmId, preset }),
    [algorithmId, preset],
  )
  const stages = WALKTHROUGH_STAGES[def.id]?.[walkthroughId]
  if (!stages || stages.length === 0) {
    throw new Error(
      `Invalid walkthroughId "${walkthroughId}" for algorithm "${def.id}".`,
    )
  }

  const [language, setLanguage] = useState<SupportedLanguage>("pseudocode")
  const [stageIndex, setStageIndex] = useState(0)

  const stageSnapshots = useMemo(() => {
    const input = buildAlgorithmInputForDoc(def, preset)
    const outcome = generateExecutionTrace(def, input, {
      limits: { maxTraceEvents: 2000 },
    })
    if (!outcome.ok) {
      throw new Error(
        `Walkthrough trace generation failed for "${def.id}": ${outcome.message}`,
      )
    }

    const snapshots: {
      stageTitle: string
      description: string
      stepIndex: number
      summary: string
      state: UniversalVisualizationState
    }[] = []

    const states: UniversalVisualizationState[] = []
    let cursor = outcome.trace.initialState
    for (const evt of outcome.trace.events) {
      cursor = applyUniversalEvent(cursor, evt)
      states.push(cursor)
    }

    for (const stage of stages) {
      const eventTypeSet = new Set(stage.eventTypes)
      const matchedIdx = outcome.trace.events.findIndex((evt) =>
        eventTypeSet.has(evt.type),
      )
      if (matchedIdx === -1) {
        throw new Error(
          `Stale walkthrough stage "${stage.id}" in "${def.id}/${walkthroughId}": no matching trace event among [${stage.eventTypes.join(", ")}].`,
        )
      }
      const evt = outcome.trace.events[matchedIdx]!
      snapshots.push({
        stageTitle: stage.title,
        description: stage.description,
        stepIndex: matchedIdx + 1,
        summary: evt.explanation.summary,
        state: states[matchedIdx]!,
      })
    }

    return {
      totalSteps: outcome.trace.events.length,
      snapshots,
    }
  }, [def, preset, stages, walkthroughId])

  const active = stageSnapshots.snapshots[stageIndex] ?? stageSnapshots.snapshots[0]!

  return (
    <Card variant="framed" style={{ marginBlock: "1rem" }}>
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
          <strong style={{ fontSize: "0.98rem" }}>
            {def.name} — Guided Semantic Walkthrough
          </strong>
          <Text
            variant="caption"
            as="span"
            style={{ color: "var(--text-secondary)", fontVariantNumeric: "tabular-nums" }}
          >
            Stage {stageIndex + 1} / {stageSnapshots.snapshots.length} · Step {active.stepIndex} / {stageSnapshots.totalSteps}
          </Text>
        </div>
      </CardHeader>

      <CardContent>
        <Stack gap={12}>
          <SelectField
            label="Walkthrough stage"
            value={String(stageIndex)}
            valueLabel={`${stageIndex + 1}. ${active.stageTitle}`}
            onValueChange={(next) => setStageIndex(Number(next))}
            options={stageSnapshots.snapshots.map((item, idx) => ({
              value: String(idx),
              label: `${idx + 1}. ${item.stageTitle}`,
            }))}
          />

          <InsetPanel>
            <Stack gap={4}>
              <strong style={{ fontSize: "0.9rem" }}>{active.stageTitle}</strong>
              <Text variant="small" as="p" style={{ margin: 0, color: "var(--text-secondary)" }}>
                {active.description}
              </Text>
              <Text variant="caption" as="p" style={{ margin: 0, color: "var(--text-secondary)" }}>
                Canonical event: <strong>{active.summary}</strong>
              </Text>
            </Stack>
          </InsetPanel>

          <div
            style={{
              padding: "0.75rem",
              borderRadius: 10,
              border: "1px solid var(--border)",
              background: "var(--viz-canvas-bg, var(--surface))",
            }}
          >
            {def.category === "searching" ? (
              <ArrayCellRenderer state={active.state} />
            ) : def.category === "linked-lists" ? (
              <RendererHost
                rendererId={def.rendererId}
                algorithmId={def.id}
                state={active.state}
              />
            ) : (
              <ArrayBarRenderer state={active.state} />
            )}
          </div>

          <OperationCounter
            metrics={active.state.metrics}
            algorithmId={def.id}
            showShifts={def.id === "insertion-sort" || def.id === "shell-sort"}
            isSearch={def.category === "searching"}
          />

          <div className="rabit-docs-two-col">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={stageIndex === 0}
              onClick={() => setStageIndex((i) => Math.max(0, i - 1))}
            >
              Previous stage
            </Button>
            <Button
              type="button"
              size="sm"
              variant="primary"
              disabled={stageIndex >= stageSnapshots.snapshots.length - 1}
              onClick={() =>
                setStageIndex((i) => Math.min(stageSnapshots.snapshots.length - 1, i + 1))
              }
            >
              Next stage
            </Button>
          </div>

          <SourceCodePanel
            definitions={def.sourceCode}
            selectedLanguage={language}
            activeLocationKey={active.state.lastLocationKey}
            onChangeLanguage={setLanguage}
          />
        </Stack>
      </CardContent>
    </Card>
  )
}
