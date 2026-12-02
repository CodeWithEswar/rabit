"use client"

import { SourceCodePanel } from "@/features/algorithms/components/source-code-panel"
import type { SupportedLanguage } from "@rabit/algorithm-engine"
import { Card, CardContent, CardHeader, InsetPanel, SelectField, Stack, Text } from "@rabit/ui"
import { useMemo, useState } from "react"
import { resolveValidatedAlgorithm } from "./helpers"

export interface CodeWalkthroughStep {
  key: string
  label: string
  explanation: string
  invariant?: string
  metricImpact?: string
}

export function CodeWalkthrough({
  algorithmId,
  steps,
}: {
  algorithmId: string
  steps?: readonly CodeWalkthroughStep[]
}) {
  const def = useMemo(
    () => resolveValidatedAlgorithm({ algorithmId }),
    [algorithmId],
  )
  const [selectedLanguage, setSelectedLanguage] =
    useState<SupportedLanguage>("typescript")

  const derivedSteps = useMemo<readonly CodeWalkthroughStep[]>(() => {
    if (steps && steps.length > 0) return steps
    const tsDef =
      def.sourceCode.find((s) => s.language === "typescript") ??
      def.sourceCode[0]
    const keys = Object.keys(tsDef?.locations ?? {})
    return keys.map((key) => ({
      key,
      label: key.replace(/_/g, " "),
      explanation: `Executes the semantic "${key.replace(/_/g, " ")}" phase inside ${def.name}.`,
    }))
  }, [def, steps])

  const [activeIndex, setActiveIndex] = useState(0)
  const current = derivedSteps[activeIndex] ?? derivedSteps[0]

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
            {def.name} — Synchronized Line Walkthrough
          </strong>
          {current && (
            <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
              Region {activeIndex + 1} / {derivedSteps.length}
            </Text>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <SelectField
            label="Code region"
            value={String(activeIndex)}
            valueLabel={current ? `${activeIndex + 1}. ${current.label}` : ""}
            onValueChange={(next) => setActiveIndex(Number(next))}
            options={derivedSteps.map((step, idx) => ({
              value: String(idx),
              label: `${idx + 1}. ${step.label}`,
            }))}
          />

          {current && (
            <InsetPanel>
              <Stack gap={4}>
                <strong style={{ fontSize: "0.88rem" }}>{current.label}</strong>
                <Text variant="small" as="p" style={{ margin: 0, color: "var(--text-secondary)" }}>
                  {current.explanation}
                </Text>
                {(current.invariant || current.metricImpact) && (
                  <Text variant="caption" as="p" style={{ margin: 0, color: "var(--text-secondary)" }}>
                    {current.invariant ? `Invariant: ${current.invariant}` : ""}
                    {current.invariant && current.metricImpact ? " · " : ""}
                    {current.metricImpact ? `Metric impact: ${current.metricImpact}` : ""}
                  </Text>
                )}
              </Stack>
            </InsetPanel>
          )}

          <SourceCodePanel
            definitions={def.sourceCode}
            selectedLanguage={selectedLanguage}
            activeLocationKey={current?.key}
            onChangeLanguage={setSelectedLanguage}
          />
        </Stack>
      </CardContent>
    </Card>
  )
}
