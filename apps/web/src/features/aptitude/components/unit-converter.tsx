"use client"

import {
  convertQuantityWithSteps,
  DISTANCE_UNITS,
  getUnitDefinition,
  SPEED_UNITS,
  TIME_UNITS,
  type AnyUnit,
  type QuantityDimension,
} from "@rabit/aptitude-engine"
import {
  Alert,
  Badge,
  IconButton,
  Input,
  InsetPanel,
  SelectField,
  Stack,
  Text,
} from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import { useMemo, useState } from "react"
import { AptitudeMetric } from "./aptitude-metric"
import { KatexMath } from "./aptitude-math"

const DIMENSION_UNITS: Record<
  "speed" | "distance" | "time",
  readonly AnyUnit[]
> = {
  speed: SPEED_UNITS,
  distance: DISTANCE_UNITS,
  time: TIME_UNITS,
}

export function UnitConverter({
  dimension: initialDimension = "speed",
}: {
  dimension?: "speed" | "distance" | "time"
}) {
  const [dimension, setDimension] = useState<"speed" | "distance" | "time">(
    initialDimension,
  )
  const units = DIMENSION_UNITS[dimension]

  const [fromUnit, setFromUnit] = useState<AnyUnit>(
    initialDimension === "speed"
      ? "kmph"
      : initialDimension === "distance"
        ? "km"
        : "h",
  )
  const [toUnit, setToUnit] = useState<AnyUnit>(
    initialDimension === "speed"
      ? "mps"
      : initialDimension === "distance"
        ? "m"
        : "s",
  )
  const [rawValue, setRawValue] = useState(
    initialDimension === "speed"
      ? "72"
      : initialDimension === "distance"
        ? "1.5"
        : "2.5",
  )

  const handleDimensionChange = (nextDim: string) => {
    const dim = nextDim as "speed" | "distance" | "time"
    setDimension(dim)
    const nextUnits = DIMENSION_UNITS[dim]
    setFromUnit(nextUnits[1] ?? nextUnits[0]!)
    setToUnit(nextUnits[0]!)
    setRawValue(dim === "speed" ? "72" : dim === "distance" ? "1500" : "90")
  }

  const handleSwap = () => {
    setFromUnit(toUnit)
    setToUnit(fromUnit)
  }

  const conversion = useMemo(() => {
    try {
      const res = convertQuantityWithSteps(rawValue, fromUnit, toUnit)
      return { ok: true as const, res }
    } catch (err) {
      return {
        ok: false as const,
        error: err instanceof Error ? err.message : "Invalid numeric quantity.",
      }
    }
  }, [rawValue, fromUnit, toUnit])

  const unitChoices = units.map((u) => {
    const def = getUnitDefinition(u)
    return { value: u, label: `${def.label} (${def.symbol})` }
  })

  return (
    <div className="rabit-apt-frame rabit-apt-wide-embed" data-testid="apt-unit-converter">
      <InsetPanel className="rabit-apt-panel">
        <Stack gap={12}>
          <div className="rabit-apt-panel-head">
            <Stack gap={4}>
              <span className="rabit-algo-kicker">Exact Rational Unit Converter</span>
              <Text variant="small" style={{ color: "var(--text-secondary)", margin: 0 }}>
                Live dimension-validated conversion with step-by-step derivation
              </Text>
            </Stack>
            <Badge tone="information">{dimension}</Badge>
          </div>

          <div className="rabit-apt-controls-grid">
            <SelectField
              label="Dimension"
              value={dimension}
              onValueChange={handleDimensionChange}
              options={[
                { value: "speed", label: "Speed" },
                { value: "distance", label: "Distance" },
                { value: "time", label: "Time" },
              ]}
            />
            <div>
              <label
                htmlFor="apt-uc-input"
                style={{
                  display: "block",
                  fontSize: "0.75rem",
                  fontWeight: 600,
                  marginBottom: "0.3rem",
                  color: "var(--text-secondary)",
                }}
              >
                Value
              </label>
              <Input
                id="apt-uc-input"
                value={rawValue}
                onChange={(e) => setRawValue(e.target.value)}
                placeholder="e.g. 72 or 3/2"
                aria-label="Conversion numeric value"
              />
            </div>
            <SelectField
              label="From unit"
              value={fromUnit}
              onValueChange={(v) => setFromUnit(v as AnyUnit)}
              options={unitChoices}
            />
            <div style={{ display: "flex", alignItems: "flex-end", gap: "0.5rem" }}>
              <IconButton
                label="Swap units"
                variant="secondary"
                tooltip={{ label: "Swap source and target units", side: "top" }}
                onClick={handleSwap}
                className="rabit-apt-touch-btn"
              >
                <Icon name="refresh" size={16} />
              </IconButton>
              <div style={{ flex: 1, minWidth: 0 }}>
                <SelectField
                  label="To unit"
                  value={toUnit}
                  onValueChange={(v) => setToUnit(v as AnyUnit)}
                  options={unitChoices}
                />
              </div>
            </div>
          </div>

          {!conversion.ok ? (
            <Alert title="Invalid quantity input">
              {conversion.error}
            </Alert>
          ) : (
            <Stack gap={8}>
              <dl className="rabit-apt-metrics">
                <AptitudeMetric
                  label="Converted result"
                  value={
                    <span data-testid="apt-uc-result">
                      {conversion.res.answer.isApproximate ? "≈ " : ""}
                      {conversion.res.answer.formatted}
                    </span>
                  }
                />
                <AptitudeMetric
                  label="Exact rational"
                  value={conversion.res.answer.value.exactString}
                />
                <AptitudeMetric
                  label="Multiplier factor"
                  value={conversion.res.factor.n.toString() + (conversion.res.factor.d === 1n ? "" : `/${conversion.res.factor.d.toString()}`)}
                />
              </dl>

              <div className="rabit-apt-math-box">
                <Stack gap={8}>
                  {conversion.res.steps.map((step) => (
                    <div key={step.id} style={{ display: "flex", flexDirection: "column", gap: "0.25rem" }}>
                      <Text variant="small" style={{ fontWeight: 600, margin: 0 }}>
                        {step.title}
                      </Text>
                      <Text variant="small" style={{ color: "var(--text-secondary)", margin: 0 }}>
                        {step.explanation}
                      </Text>
                      {step.latex && <KatexMath latex={step.latex} />}
                    </div>
                  ))}
                </Stack>
              </div>
            </Stack>
          )}
        </Stack>
      </InsetPanel>
    </div>
  )
}
void (undefined as unknown as QuantityDimension)
