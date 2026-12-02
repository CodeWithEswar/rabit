"use client"

import {
  buildConstantMotionScenario,
  buildRelativeMotionScenario,
  solveBasicMotion,
  solveRelativeMotion,
  type RelativeScenarioKind,
} from "@rabit/aptitude-engine"
import { Alert, Input, SelectField, Text } from "@rabit/ui"
import { useMemo, useState } from "react"
import { useMotionPlayback } from "../../hooks/use-motion-playback"
import { AptitudeMetric } from "../aptitude-metric"
import { KatexMath } from "../aptitude-math"
import { useAptitudeViewStore } from "../aptitude-view-options"
import { MotionPlaybackFrame } from "./motion-playback-frame"

export function MotionVisualization({
  scenarioId = "constant-speed",
  defaultSpeedKmph = 60,
  defaultDurationHours = 2,
}: {
  scenarioId?: string
  defaultSpeedKmph?: number
  defaultDurationHours?: number
}) {
  if (scenarioId === "relative-motion") {
    return <RelativeSpeedExplorer />
  }

  return (
    <ConstantMotionExplorerInner
      defaultSpeedKmph={defaultSpeedKmph}
      defaultDurationHours={defaultDurationHours}
    />
  )
}

function ConstantMotionExplorerInner({
  defaultSpeedKmph,
  defaultDurationHours,
}: {
  defaultSpeedKmph: number
  defaultDurationHours: number
}) {
  const [speedInput, setSpeedInput] = useState(String(defaultSpeedKmph))
  const [durationInput, setDurationInput] = useState(String(defaultDurationHours))
  const viewOpts = useAptitudeViewStore((s) => s.options)

  const check = useMemo(
    () =>
      solveBasicMotion({
        solveFor: "distance",
        speed: speedInput,
        time: durationInput,
        speedUnit: "kmph",
        timeUnit: "h",
        distanceUnit: "km",
      }),
    [speedInput, durationInput],
  )

  const validSpeed = check.status === "valid" ? Math.max(0, Number(speedInput) || 0) : 60
  const validHours =
    check.status === "valid" ? Math.max(0.1, Number(durationInput) || 0.5) : 2

  const scenario = useMemo(
    () =>
      buildConstantMotionScenario({
        speedKmph: validSpeed,
        durationHours: validHours,
      }),
    [validSpeed, validHours],
  )

  const playback = useMotionPlayback(scenario)
  const entity = playback.snapshot.entities[0]
  const coveredKm = entity ? entity.distanceTravelledMeters / 1000 : 0
  const maxKm = scenario.domainLengthMeters / 1000
  const frac = maxKm > 0 ? Math.min(1, coveredKm / maxKm) : 0
  const vx = 48 + frac * 524

  return (
    <MotionPlaybackFrame
      kicker="Motion Explorer"
      title="Uniform Motion Simulator"
      testId="apt-motion-explorer"
      playback={playback}
      supportedOptions={[
        "showRuler",
        "showVelocityArrows",
        "showEntityLabels",
        "showElapsedTime",
        "showMotionTrails",
        "showEquations",
        "showGrid",
      ]}
      elapsedDisplay={`${(playback.elapsedSeconds / 3600).toFixed(2)} h`}
      totalDisplay={`${validHours.toFixed(2)} h`}
      announcement={
        playback.status === "completed"
          ? `Constant motion simulation complete at ${coveredKm.toFixed(1)} km.`
          : undefined
      }
      controls={
        <div className="rabit-apt-controls-grid">
          <div>
            <label
              htmlFor="cme-speed"
              style={{
                display: "block",
                fontSize: "0.75rem",
                fontWeight: 600,
                marginBottom: "0.25rem",
                color: "var(--text-secondary)",
              }}
            >
              Speed (km/h)
            </label>
            <Input
              id="cme-speed"
              value={speedInput}
              onChange={(e) => setSpeedInput(e.target.value)}
            />
          </div>
          <div>
            <label
              htmlFor="cme-time"
              style={{
                display: "block",
                fontSize: "0.75rem",
                fontWeight: 600,
                marginBottom: "0.25rem",
                color: "var(--text-secondary)",
              }}
            >
              Duration (hours)
            </label>
            <Input
              id="cme-time"
              value={durationInput}
              onChange={(e) => setDurationInput(e.target.value)}
            />
          </div>
        </div>
      }
      canvas={
        check.status !== "valid" ? (
          <Alert title="Invalid motion inputs">{check.message}</Alert>
        ) : (
          <div className="rabit-apt-scroll-x">
            <svg
              viewBox="0 0 620 120"
              className="rabit-apt-svg rabit-apt-svg--scrollable"
              role="img"
              aria-label={`Vehicle travelling at ${validSpeed} km/h covering ${coveredKm.toFixed(1)} of ${maxKm.toFixed(1)} km`}
            >
              <line x1="48" y1="70" x2="572" y2="70" stroke="var(--border-strong)" strokeWidth="3" />
              {viewOpts.showMotionTrails && (
                <line
                  x1="48"
                  y1="70"
                  x2={vx}
                  y2="70"
                  stroke="var(--viz-state-active, #3b82f6)"
                  strokeWidth="4"
                />
              )}
              {viewOpts.showRuler &&
                [0, 0.25, 0.5, 0.75, 1].map((tick) => {
                  const tx = 48 + tick * 524
                  return (
                    <g key={tick}>
                      <line x1={tx} y1="70" x2={tx} y2="78" stroke="var(--text-secondary)" strokeWidth="1.2" />
                      <text
                        x={tx}
                        y="94"
                        textAnchor="middle"
                        fill="var(--text-secondary)"
                        fontSize="10"
                      >
                        {(maxKm * tick).toFixed(1).replace(/\.0$/, "")} km
                      </text>
                    </g>
                  )
                })}
              <rect
                x={vx - 16}
                y="42"
                width="32"
                height="20"
                rx="5"
                fill="var(--viz-state-active, #3b82f6)"
              />
              {viewOpts.showVelocityArrows && validSpeed > 0 && (
                <g>
                  <line
                    x1={vx + 20}
                    y1="52"
                    x2={vx + 48}
                    y2="52"
                    stroke="var(--viz-state-done, #22c55e)"
                    strokeWidth="2"
                  />
                  <polygon
                    points={`${vx + 48},48 ${vx + 56},52 ${vx + 48},56`}
                    fill="var(--viz-state-done, #22c55e)"
                  />
                </g>
              )}
              {viewOpts.showEntityLabels && (
                <text
                  x={vx}
                  y="32"
                  textAnchor="middle"
                  fill="var(--foreground)"
                  fontSize="11"
                  fontWeight="600"
                >
                  {validSpeed} km/h
                </text>
              )}
            </svg>
          </div>
        )
      }
      metrics={
        check.status === "valid" ? (
          <>
            <AptitudeMetric label="Current distance" value={`${coveredKm.toFixed(2)} km`} />
            <AptitudeMetric
              label="Total distance"
              value={check.solution?.answer.formatted ?? "—"}
            />
            <AptitudeMetric label="Constant speed" value={`${validSpeed} km/h`} />
          </>
        ) : undefined
      }
      footer={
        viewOpts.showEquations && check.status === "valid" && scenario.formulaLatex ? (
          <div className="rabit-apt-math-box">
            <KatexMath latex={scenario.formulaLatex} />
          </div>
        ) : undefined
      }
    />
  )
}

export function RelativeSpeedExplorer({
  initialScenario = "toward",
}: {
  initialScenario?: RelativeScenarioKind
}) {
  const [scenarioKind, setScenarioKind] =
    useState<RelativeScenarioKind>(initialScenario)
  const [speedA, setSpeedA] = useState("50")
  const [speedB, setSpeedB] = useState("40")
  const [separation, setSeparation] = useState("180")
  const [delayB, setDelayB] = useState("1")
  const viewOpts = useAptitudeViewStore((s) => s.options)

  const handleScenarioChange = (val: string) => {
    const next = val as RelativeScenarioKind
    setScenarioKind(next)
    if (next === "pursuit") {
      setSpeedA("80")
      setSpeedB("60")
      setSeparation("30")
    } else if (next === "delayed-start") {
      setSpeedA("40")
      setSpeedB("60")
      setSeparation("0")
      setDelayB("1")
    } else if (next === "equal-speed") {
      setSpeedA("50")
      setSpeedB("50")
      setSeparation("60")
    } else if (next === "away") {
      setSpeedA("50")
      setSpeedB("40")
      setSeparation("40")
    } else {
      setSpeedA("50")
      setSpeedB("40")
      setSeparation("180")
    }
  }

  const outcome = useMemo(
    () =>
      solveRelativeMotion({
        scenario: scenarioKind,
        speedA,
        speedB,
        separation,
        delayBHours: scenarioKind === "delayed-start" ? delayB : 0,
      }),
    [scenarioKind, speedA, speedB, separation, delayB],
  )

  const modelScenario = useMemo(
    () =>
      buildRelativeMotionScenario({
        scenario: scenarioKind,
        speedAKmph: Number(speedA) || 50,
        speedBKmph: Number(speedB) || 40,
        separationKm: Number(separation) || 0,
        delayBHours: Number(delayB) || 0,
        meetingTimeHours: outcome.data?.meetingTimeHours ?? null,
      }),
    [scenarioKind, speedA, speedB, separation, delayB, outcome.data?.meetingTimeHours],
  )

  const playback = useMotionPlayback(modelScenario, {
    autoResetKey: `${scenarioKind}-${speedA}-${speedB}-${separation}-${delayB}`,
  })

  const eA = playback.snapshot.entities[0]
  const eB = playback.snapshot.entities[1]
  const domainM = Math.max(1000, modelScenario.domainLengthMeters)
  const mapX = (posM: number) => 50 + Math.max(0, Math.min(1, posM / domainM)) * 520
  const xA = eA ? mapX(eA.positionMeters) : 50
  const xB = eB ? mapX(eB.positionMeters) : 570

  return (
    <MotionPlaybackFrame
      kicker="Relative Motion Laboratory"
      title="Two-Vehicle Position & Meeting Simulator"
      testId="apt-relative-explorer"
      playback={playback}
      supportedOptions={[
        "showRuler",
        "showVelocityArrows",
        "showEntityLabels",
        "showElapsedTime",
        "showRelativeSpeed",
        "showMotionTrails",
        "showEventMarkers",
        "showEquations",
        "showGrid",
      ]}
      elapsedDisplay={`${(playback.elapsedSeconds / 3600).toFixed(2)} h`}
      totalDisplay={`${(playback.duration / 3600).toFixed(2)} h`}
      announcement={outcome.message}
      controls={
        <div className="rabit-apt-controls-grid">
          <SelectField
            label="Motion scenario"
            value={scenarioKind}
            onValueChange={handleScenarioChange}
            options={[
              { value: "toward", label: "Moving toward each other" },
              { value: "away", label: "Moving away from each other" },
              { value: "pursuit", label: "Same-direction pursuit" },
              { value: "equal-speed", label: "Equal-speed parallel" },
              { value: "delayed-start", label: "Delayed start catch-up" },
            ]}
          />
          <div>
            <label
              htmlFor="rel-va"
              style={{
                display: "block",
                fontSize: "0.75rem",
                fontWeight: 600,
                marginBottom: "0.25rem",
                color: "var(--text-secondary)",
              }}
            >
              Object A speed (km/h)
            </label>
            <Input
              id="rel-va"
              value={speedA}
              onChange={(e) => setSpeedA(e.target.value)}
            />
          </div>
          <div>
            <label
              htmlFor="rel-vb"
              style={{
                display: "block",
                fontSize: "0.75rem",
                fontWeight: 600,
                marginBottom: "0.25rem",
                color: "var(--text-secondary)",
              }}
            >
              Object B speed (km/h)
            </label>
            <Input
              id="rel-vb"
              value={speedB}
              onChange={(e) => setSpeedB(e.target.value)}
            />
          </div>
          <div>
            <label
              htmlFor="rel-sep"
              style={{
                display: "block",
                fontSize: "0.75rem",
                fontWeight: 600,
                marginBottom: "0.25rem",
                color: "var(--text-secondary)",
              }}
            >
              Initial separation (km)
            </label>
            <Input
              id="rel-sep"
              value={separation}
              onChange={(e) => setSeparation(e.target.value)}
            />
          </div>
          {scenarioKind === "delayed-start" && (
            <div>
              <label
                htmlFor="rel-delay"
                style={{
                  display: "block",
                  fontSize: "0.75rem",
                  fontWeight: 600,
                  marginBottom: "0.25rem",
                  color: "var(--text-secondary)",
                }}
              >
                B Start delay (h)
              </label>
              <Input
                id="rel-delay"
                value={delayB}
                onChange={(e) => setDelayB(e.target.value)}
              />
            </div>
          )}
        </div>
      }
      canvas={
        outcome.status === "invalid_input" ? (
          <Alert title="Invalid relative motion parameters">{outcome.message}</Alert>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.65rem" }}>
            {outcome.status === "no_future_meeting" && (
              <Alert title="No future meeting">
                {outcome.message}
              </Alert>
            )}
            <div className="rabit-apt-scroll-x">
              <svg
                viewBox="0 0 620 150"
                className="rabit-apt-svg rabit-apt-svg--scrollable"
                role="img"
                aria-label={`Relative motion diagram: ${outcome.message}`}
              >
                <line x1="50" y1="60" x2="570" y2="60" stroke="var(--border-strong)" strokeWidth="2.5" />
                <line x1="50" y1="106" x2="570" y2="106" stroke="var(--border-strong)" strokeWidth="2.5" />

                {viewOpts.showRuler &&
                  [0, 0.25, 0.5, 0.75, 1].map((t) => {
                    const tx = 50 + t * 520
                    const kmVal = (domainM / 1000) * t
                    return (
                      <g key={t}>
                        <line x1={tx} y1="120" x2={tx} y2="126" stroke="var(--text-secondary)" strokeWidth="1" />
                        <text x={tx} y="140" textAnchor="middle" fill="var(--text-secondary)" fontSize="10">
                          {kmVal.toFixed(0)} km
                        </text>
                      </g>
                    )
                  })}

                {viewOpts.showEventMarkers &&
                  outcome.data?.meetingPositionKm !== null &&
                  outcome.data?.meetingPositionKm !== undefined && (
                    <line
                      x1={mapX(outcome.data.meetingPositionKm * 1000)}
                      y1="22"
                      x2={mapX(outcome.data.meetingPositionKm * 1000)}
                      y2="118"
                      stroke="var(--viz-state-done, #22c55e)"
                      strokeDasharray="4 4"
                      strokeWidth="1.5"
                    />
                  )}

                <rect x={xA - 14} y="44" width="28" height="16" rx="4" fill="var(--viz-state-active, #3b82f6)" />
                <rect x={xB - 14} y="90" width="28" height="16" rx="4" fill="var(--viz-state-compare, #eab308)" />

                {viewOpts.showVelocityArrows && eA && eA.currentVelocityMps !== 0 && (
                  <line
                    x1={xA}
                    y1="52"
                    x2={xA + (eA.currentVelocityMps > 0 ? 34 : -34)}
                    y2="52"
                    stroke="var(--viz-state-active, #3b82f6)"
                    strokeWidth="2"
                  />
                )}
                {viewOpts.showVelocityArrows && eB && eB.currentVelocityMps !== 0 && (
                  <line
                    x1={xB}
                    y1="98"
                    x2={xB + (eB.currentVelocityMps > 0 ? 34 : -34)}
                    y2="98"
                    stroke="var(--viz-state-compare, #eab308)"
                    strokeWidth="2"
                  />
                )}

                {viewOpts.showEntityLabels && (
                  <>
                    <text x={xA} y="34" textAnchor="middle" fill="var(--foreground)" fontSize="10.5" fontWeight="600">
                      A ({eA ? (eA.positionMeters / 1000).toFixed(1) : "0"} km)
                    </text>
                    <text x={xB} y="82" textAnchor="middle" fill="var(--foreground)" fontSize="10.5" fontWeight="600">
                      B ({eB ? (eB.positionMeters / 1000).toFixed(1) : "0"} km)
                    </text>
                  </>
                )}
              </svg>
            </div>
          </div>
        )
      }
      metrics={
        outcome.data ? (
          <>
            {viewOpts.showRelativeSpeed && (
              <AptitudeMetric
                label="Relative speed"
                value={`${outcome.data.relativeSpeedKmph} km/h`}
              />
            )}
            <AptitudeMetric
              label="Current separation"
              value={`${(playback.snapshot.separationMeters / 1000).toFixed(2)} km`}
            />
            <AptitudeMetric
              label="Meeting time"
              value={
                outcome.data.meetingExists && outcome.data.meetingTimeHours !== null
                  ? `${Number(outcome.data.meetingTimeHours.toFixed(3))} h`
                  : "None"
              }
            />
            <AptitudeMetric
              label="Distance A covered"
              value={
                eA ? `${(eA.distanceTravelledMeters / 1000).toFixed(2)} km` : "0 km"
              }
            />
            <AptitudeMetric
              label="Distance B covered"
              value={
                eB ? `${(eB.distanceTravelledMeters / 1000).toFixed(2)} km` : "0 km"
              }
            />
          </>
        ) : undefined
      }
      footer={
        viewOpts.showEquations ? (
          <div className="rabit-apt-math-box">
            <Text variant="small" style={{ margin: 0, color: "var(--text-secondary)" }}>
              {outcome.message}
            </Text>
          </div>
        ) : undefined
      }
    />
  )
}
