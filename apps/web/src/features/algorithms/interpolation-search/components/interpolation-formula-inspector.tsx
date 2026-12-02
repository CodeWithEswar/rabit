"use client"

import {
  EQUAL_BOUNDARIES_EXPLANATION,
  type InterpolationFormulaSnapshot,
} from "@rabit/algorithm-engine"
import { Badge, InlineMessage, InsetPanel, Stack, Text } from "@rabit/ui"
import katex from "katex"
import "katex/dist/katex.min.css"
import { useMemo } from "react"

function renderMathHtml(tex: string, displayMode = false): string {
  return katex.renderToString(tex, {
    displayMode,
    throwOnError: false,
    strict: false,
  })
}

export function InterpolationFormulaInspector({
  formula,
  target,
  compact = false,
}: {
  formula: InterpolationFormulaSnapshot | null
  target: number
  compact?: boolean
}) {
  const baseFormulaHtml = useMemo(
    () =>
      renderMathHtml(
        String.raw`\text{pos} = \text{low} + \left\lfloor \frac{(\text{target} - a[\text{low}])(\text{high} - \text{low})}{a[\text{high}] - a[\text{low}]} \right\rfloor`,
        false,
      ),
    [],
  )

  const substitutedHtml = useMemo(() => {
    if (!formula || formula.lowValue === null || formula.highValue === null) {
      return null
    }
    if (formula.stage === "equal-boundaries" || formula.denominator === 0) {
      return renderMathHtml(
        String.raw`a[\text{high}] - a[\text{low}] = ${formula.highValue} - (${formula.lowValue}) = 0 \implies \text{return } ${formula.low}`,
        !compact,
      )
    }
    if (
      formula.numerator !== null &&
      formula.denominator !== null &&
      formula.estimatedPosition !== null
    ) {
      return renderMathHtml(
        String.raw`${formula.low} + \left\lfloor \frac{(${formula.target} - ${formula.lowValue})(${formula.high} - ${formula.low})}{${formula.highValue} - ${formula.lowValue}} \right\rfloor = ${formula.low} + \left\lfloor \frac{${formula.numerator}}{${formula.denominator}} \right\rfloor = ${formula.estimatedPosition}`,
        !compact,
      )
    }
    return renderMathHtml(
      String.raw`\text{low}=${formula.low},\; \text{high}=${formula.high},\; a[\text{low}]=${formula.lowValue},\; a[\text{high}]=${formula.highValue},\; \text{target}=${target}`,
      false,
    )
  }, [compact, formula, target])

  const isEqualBoundaries =
    formula !== null &&
    (formula.stage === "equal-boundaries" || formula.denominator === 0)

  const stageLabel = useMemo(() => {
    if (!formula) return "Awaiting bounds"
    switch (formula.stage) {
      case "boundaries-read":
        return "1 · Boundary values read"
      case "range-passed":
        return "2 · Range check passed"
      case "equal-boundaries":
        return "Equal-boundary protection"
      case "numerator-computed":
        return "3 · Numerator computed"
      case "denominator-computed":
        return "4 · Denominator computed"
      case "position-estimated":
        return "5 · Floor & estimated index"
      case "probed":
        return "6 · Probe value inspected"
      default:
        return "Ready"
    }
  }, [formula])

  return (
    <InsetPanel data-testid="interpolation-formula-inspector">
      <Stack gap={8}>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "0.4rem",
          }}
        >
          <span className="rabit-algo-kicker">Formula calculation</span>
          <Badge tone={isEqualBoundaries ? "warning" : "information"}>
            {stageLabel}
          </Badge>
        </div>

        <div className="rabit-interp-formula-scroll">
          <div
            className="rabit-interp-katex-line"
            dangerouslySetInnerHTML={{
              __html: substitutedHtml ?? baseFormulaHtml,
            }}
          />
        </div>

        {isEqualBoundaries && (
          <InlineMessage
            variant="warning"
            data-testid="equal-boundaries-notice"
          >
            {formula?.equalBoundaryExplanation ?? EQUAL_BOUNDARIES_EXPLANATION}
          </InlineMessage>
        )}

        {formula && !isEqualBoundaries && (
          <div
            className="rabit-interp-operand-row"
            data-testid="interp-operands"
          >
            <span className="rabit-interp-operand-chip">
              <span className="rabit-interp-operand-k">Δval</span>
              <strong>{formula.valueDifference ?? "—"}</strong>
            </span>
            <span className="rabit-interp-operand-chip">
              <span className="rabit-interp-operand-k">span</span>
              <strong>{formula.indexSpan}</strong>
            </span>
            <span className="rabit-interp-operand-chip">
              <span className="rabit-interp-operand-k">num</span>
              <strong>{formula.numerator ?? "—"}</strong>
            </span>
            <span className="rabit-interp-operand-chip">
              <span className="rabit-interp-operand-k">den</span>
              <strong>{formula.denominator ?? "—"}</strong>
            </span>
            <span className="rabit-interp-operand-chip" data-role="pivot">
              <span className="rabit-interp-operand-k">pos</span>
              <strong>{formula.estimatedPosition ?? "—"}</strong>
            </span>
          </div>
        )}

        {!formula && !compact && (
          <Text variant="caption" style={{ color: "var(--text-secondary)" }}>
            Step forward to observe live numerator, denominator, and floored
            index substitution.
          </Text>
        )}
      </Stack>
    </InsetPanel>
  )
}
