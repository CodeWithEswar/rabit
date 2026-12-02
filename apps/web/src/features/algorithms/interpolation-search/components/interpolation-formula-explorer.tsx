"use client"

import {
  computeInterpolationEstimate,
  INTERPOLATION_SEARCH_CLASSIC_TARGET,
  INTERPOLATION_SEARCH_CLASSIC_VALUES,
} from "@rabit/algorithm-engine"
import { AlgorithmCardHeader } from "@/components/mdx/algorithms/algorithm-card-header"
import {
  Card,
  CardContent,
  CardHeader,
  InlineMessage,
  Input,
  InsetPanel,
  ResponsiveGrid,
  Slider,
  Stack,
  StatCard,
  Text,
} from "@rabit/ui"
import katex from "katex"
import "katex/dist/katex.min.css"
import { useMemo, useState } from "react"

function renderMath(tex: string, displayMode = true): string {
  return katex.renderToString(tex, {
    displayMode,
    throwOnError: false,
    strict: false,
  })
}

export function InterpolationFormulaExplorer({
  initialValues = INTERPOLATION_SEARCH_CLASSIC_VALUES,
  initialTarget = INTERPOLATION_SEARCH_CLASSIC_TARGET,
}: {
  initialValues?: readonly number[]
  initialTarget?: number
}) {
  const [low, setLow] = useState(0)
  const [high, setHigh] = useState(Math.max(0, initialValues.length - 1))
  const [target, setTarget] = useState(initialTarget)

  const safeLow = Math.max(0, Math.min(low, initialValues.length - 1))
  const safeHigh = Math.max(safeLow, Math.min(high, initialValues.length - 1))
  const lowValue = initialValues[safeLow] ?? 0
  const highValue = initialValues[safeHigh] ?? 0

  const estimate = useMemo(
    () =>
      computeInterpolationEstimate({
        low: safeLow,
        high: safeHigh,
        lowValue,
        highValue,
        target,
      }),
    [highValue, lowValue, safeHigh, safeLow, target],
  )

  const substitutedTex = useMemo(() => {
    if (estimate.ok) {
      return renderMath(
        String.raw`pos = ${estimate.low} + \left\lfloor \frac{(${estimate.target} - ${estimate.lowValue})(${estimate.high} - ${estimate.low})}{${estimate.highValue} - ${estimate.lowValue}} \right\rfloor = ${estimate.low} + \left\lfloor \frac{${estimate.numerator}}{${estimate.denominator}} \right\rfloor = ${estimate.position}`,
      )
    }
    if (estimate.code === "zero-denominator") {
      return renderMath(
        String.raw`a[\text{high}] - a[\text{low}] = ${highValue} - ${lowValue} = 0 \implies \text{equal boundaries, return } ${safeLow}`,
      )
    }
    return renderMath(
      String.raw`\text{target} = ${target} \notin [a[${safeLow}] = ${lowValue},\; a[${safeHigh}] = ${highValue}] \implies \text{range check terminates search}`,
    )
  }, [estimate, highValue, lowValue, safeHigh, safeLow, target])

  return (
    <Card variant="framed" data-testid="interpolation-formula-explorer">
      <CardHeader>
        <AlgorithmCardHeader
          title="Interactive Interpolation Formula Explorer"
          meta="Substitute live interval boundaries and target values into the estimation equation"
          helpTitle="How linear position estimation works"
          helpDescription="Assuming values grow linearly between (low, a[low]) and (high, a[high]), the numerator scales (target - a[low]) by the index span (high - low), then divides by the value range (a[high] - a[low])."
        />
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <ResponsiveGrid minimum={160} gap={12}>
            <Stack gap={4}>
              <Text variant="caption">Low index: {safeLow}</Text>
              <Slider
                label="Low boundary index"
                min={0}
                max={Math.max(0, initialValues.length - 1)}
                step={1}
                value={[safeLow]}
                onValueChange={(v) => {
                  const nextLow = v[0] ?? 0
                  setLow(nextLow)
                  if (nextLow > high) setHigh(nextLow)
                }}
              />
            </Stack>
            <Stack gap={4}>
              <Text variant="caption">High index: {safeHigh}</Text>
              <Slider
                label="High boundary index"
                min={safeLow}
                max={Math.max(0, initialValues.length - 1)}
                step={1}
                value={[safeHigh]}
                onValueChange={(v) => setHigh(v[0] ?? safeLow)}
              />
            </Stack>
            <label
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "0.25rem",
                fontSize: "0.78rem",
              }}
            >
              <span>Target value</span>
              <Input
                type="number"
                aria-label="Formula explorer target value"
                value={String(target)}
                onChange={(e) => {
                  const next = Number(e.target.value)
                  if (Number.isSafeInteger(next)) setTarget(next)
                }}
              />
            </label>
          </ResponsiveGrid>

          <InsetPanel>
            <div className="rabit-interp-formula-scroll">
              <div dangerouslySetInnerHTML={{ __html: substitutedTex }} />
            </div>
          </InsetPanel>

          {estimate.ok ? (
            <ResponsiveGrid minimum={135} gap={8}>
              <StatCard label="Numerator" value={String(estimate.numerator)} />
              <StatCard
                label="Denominator"
                value={String(estimate.denominator)}
              />
              <StatCard
                label="Estimated pos"
                value={String(estimate.position)}
              />
              <StatCard
                label={`Probe a[${estimate.position}]`}
                value={String(initialValues[estimate.position] ?? "—")}
              />
            </ResponsiveGrid>
          ) : (
            <InlineMessage
              variant={
                estimate.code === "zero-denominator" ? "warning" : "information"
              }
            >
              {estimate.message}
            </InlineMessage>
          )}
        </Stack>
      </CardContent>
    </Card>
  )
}
