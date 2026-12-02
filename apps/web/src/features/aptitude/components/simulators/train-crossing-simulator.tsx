"use client"

import {
  buildTrainCrossingScenario,
  solveTrainCrossing,
  type TrainScenarioKind,
} from "@rabit/aptitude-engine"
import { Alert, Badge, Input, SelectField } from "@rabit/ui"
import { useMemo, useState } from "react"
import { useMotionPlayback } from "../../hooks/use-motion-playback"
import { AptitudeMetric } from "../aptitude-metric"
import { KatexMath } from "../aptitude-math"
import { useAptitudeViewStore } from "../aptitude-view-options"
import { MotionPlaybackFrame } from "./motion-playback-frame"

export function TrainCrossingSimulator({
  preset = "platform",
}: {
  preset?: "pole" | "platform" | "platform-crossing" | "two-trains-opposite" | "two-trains-same"
}) {
  const normalizedPreset: TrainScenarioKind =
    preset === "platform-crossing" ? "platform" : preset

  const [scenarioKind, setScenarioKind] =
    useState<TrainScenarioKind>(normalizedPreset)
  const [lengthA, setLengthA] = useState(
    normalizedPreset === "two-trains-opposite" ? "150" : "180",
  )
  const [lengthB, setLengthB] = useState(
    normalizedPreset === "two-trains-opposite" ? "250" : "120",
  )
  const [speedA, setSpeedA] = useState("54")
  const [speedB, setSpeedB] = useState(
    normalizedPreset === "two-trains-opposite" ? "90" : "36",
  )
  const viewOpts = useAptitudeViewStore((s) => s.options)

  const handleScenarioChange = (next: string) => {
    const kind = next as TrainScenarioKind
    setScenarioKind(kind)
    if (kind === "two-trains-opposite") {
      setLengthA("150")
      setLengthB("250")
      setSpeedA("54")
      setSpeedB("90")
    } else if (kind === "two-trains-same") {
      setLengthA("200")
      setLengthB("160")
      setSpeedA("72")
      setSpeedB("36")
    } else if (kind === "pole") {
      setLengthA("180")
      setSpeedA("54")
    } else {
      setLengthA("180")
      setLengthB("120")
      setSpeedA("54")
    }
  }

  const outcome = useMemo(
    () =>
      solveTrainCrossing({
        scenario: scenarioKind,
        lengthA,
        obstacleOrLengthB: scenarioKind === "pole" ? 0 : lengthB,
        lengthUnit: "m",
        speedA,
        speedB:
          scenarioKind === "two-trains-opposite" ||
          scenarioKind === "two-trains-same"
            ? speedB
            : 0,
        speedUnit: "kmph",
      }),
    [scenarioKind, lengthA, lengthB, speedA, speedB],
  )

  const modelScenario = useMemo(
    () =>
      buildTrainCrossingScenario({
        scenario: scenarioKind,
        lengthAM: Number(lengthA) || 180,
        lengthBM: scenarioKind === "pole" ? 0 : Number(lengthB) || 120,
        speedAKmph: Number(speedA) || 54,
        speedBKmph: Number(speedB) || 36,
        crossingSeconds: outcome.data?.crossingSeconds ?? 20,
      }),
    [scenarioKind, lengthA, lengthB, speedA, speedB, outcome.data?.crossingSeconds],
  )

  const playback = useMotionPlayback(modelScenario, {
    autoResetKey: `${scenarioKind}-${lengthA}-${lengthB}-${speedA}-${speedB}`,
  })

  const eA = playback.snapshot.entities[0]
  const eB = playback.snapshot.entities[1]
  const lenAM = Number(lengthA) || 180
  const obsLenM = scenarioKind === "pole" ? 0 : Number(lengthB) || 120

  // Map metres onto 640px SVG track: offset by left buffer = max(lenAM, obsLenM)
  const leftPadM = lenAM + 40
  const worldSpanM = leftPadM + modelScenario.domainLengthMeters + 60
  const toSvgX = (posM: number) => 40 + ((posM + leftPadM) / worldSpanM) * 560
  const toSvgLen = (lenM: number) => (lenM / worldSpanM) * 560

  const frontX = eA ? toSvgX(eA.positionMeters) : toSvgX(0)
  const rearX = frontX - toSvgLen(lenAM)
  const obsStart = toSvgX(0)
  const obsWidth = Math.max(4, toSvgLen(obsLenM))
  const rearCleared =
    eA && outcome.status === "valid"
      ? eA.rearMeters >= (scenarioKind === "pole" ? -0.5 : obsLenM - 0.5) &&
        playback.elapsedSeconds >= playback.duration - 0.05
      : false

  return (
    <MotionPlaybackFrame
      kicker="Train Crossing Simulator"
      title="Rear-Clearance Geometry & Relative Crossing"
      testId="apt-train-simulator"
      playback={playback}
      supportedOptions={[
        "showRuler",
        "showVelocityArrows",
        "showEntityLabels",
        "showElapsedTime",
        "showRelativeSpeed",
        "showEventMarkers",
        "showEquations",
        "showGrid",
      ]}
      elapsedDisplay={`${playback.elapsedSeconds.toFixed(1)} s`}
      totalDisplay={`${playback.duration.toFixed(1)} s`}
      announcement={outcome.message}
      controls={
        <div className="rabit-apt-controls-grid">
          <SelectField
            label="Crossing scenario"
            value={scenarioKind}
            onValueChange={handleScenarioChange}
            options={[
              { value: "pole", label: "Crossing a stationary pole" },
              { value: "platform", label: "Crossing a platform / bridge" },
              { value: "two-trains-opposite", label: "Two trains — opposite" },
              { value: "two-trains-same", label: "Two trains — same direction" },
            ]}
          />
          <div>
            <label
              htmlFor="trn-la"
              style={{
                display: "block",
                fontSize: "0.75rem",
                fontWeight: 600,
                marginBottom: "0.25rem",
                color: "var(--text-secondary)",
              }}
            >
              Train A length (m)
            </label>
            <Input
              id="trn-la"
              value={lengthA}
              onChange={(e) => setLengthA(e.target.value)}
            />
          </div>
          <div>
            <label
              htmlFor="trn-va"
              style={{
                display: "block",
                fontSize: "0.75rem",
                fontWeight: 600,
                marginBottom: "0.25rem",
                color: "var(--text-secondary)",
              }}
            >
              Train A speed (km/h)
            </label>
            <Input
              id="trn-va"
              value={speedA}
              onChange={(e) => setSpeedA(e.target.value)}
            />
          </div>
          {scenarioKind !== "pole" && (
            <div>
              <label
                htmlFor="trn-lb"
                style={{
                  display: "block",
                  fontSize: "0.75rem",
                  fontWeight: 600,
                  marginBottom: "0.25rem",
                  color: "var(--text-secondary)",
                }}
              >
                {scenarioKind === "platform" ? "Platform length (m)" : "Train B length (m)"}
              </label>
              <Input
                id="trn-lb"
                value={lengthB}
                onChange={(e) => setLengthB(e.target.value)}
              />
            </div>
          )}
          {(scenarioKind === "two-trains-opposite" ||
            scenarioKind === "two-trains-same") && (
            <div>
              <label
                htmlFor="trn-vb"
                style={{
                  display: "block",
                  fontSize: "0.75rem",
                  fontWeight: 600,
                  marginBottom: "0.25rem",
                  color: "var(--text-secondary)",
                }}
              >
                Train B speed (km/h)
              </label>
              <Input
                id="trn-vb"
                value={speedB}
                onChange={(e) => setSpeedB(e.target.value)}
              />
            </div>
          )}
        </div>
      }
      canvas={
        outcome.status !== "valid" || !outcome.data ? (
          <Alert title="Invalid train configuration">{outcome.message}</Alert>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
            <div style={{ display: "flex", gap: "0.5rem", alignItems: "center", flexWrap: "wrap" }}>
              <Badge
                tone={rearCleared ? "success" : "note"}
                data-testid="apt-train-clearance-badge"
              >
                {rearCleared ? "Rear cleared — complete" : "Crossing in progress"}
              </Badge>
              {viewOpts.showRelativeSpeed && (
                <Badge tone="information">
                  v_rel = {outcome.data.relativeSpeedMps} m/s
                </Badge>
              )}
            </div>
            <div className="rabit-apt-scroll-x">
              <svg
                viewBox="0 0 640 165"
                className="rabit-apt-svg rabit-apt-svg--scrollable"
                role="img"
                aria-label={`Train crossing diagram: required clearance ${outcome.data.requiredClearanceMeters} m in ${outcome.data.crossingSeconds} s`}
              >
                {/* Track sleepers & rails */}
                <line x1="25" y1="82" x2="615" y2="82" stroke="var(--border-strong)" strokeWidth="3" />
                {(scenarioKind === "two-trains-opposite" ||
                  scenarioKind === "two-trains-same") && (
                  <line x1="25" y1="126" x2="615" y2="126" stroke="var(--border-strong)" strokeWidth="3" />
                )}

                {/* Obstacle or Train B */}
                {scenarioKind === "pole" ? (
                  <g>
                    <line
                      x1={obsStart}
                      y1="28"
                      x2={obsStart}
                      y2="86"
                      stroke="var(--viz-state-compare, #eab308)"
                      strokeWidth="4"
                    />
                    <circle cx={obsStart} cy="28" r="5" fill="var(--viz-state-compare, #eab308)" />
                    {viewOpts.showEntityLabels && (
                      <text x={obsStart} y="18" textAnchor="middle" fill="var(--text-secondary)" fontSize="10">
                        Pole
                      </text>
                    )}
                  </g>
                ) : scenarioKind === "platform" ? (
                  <g>
                    <rect
                      x={obsStart}
                      y="86"
                      width={obsWidth}
                      height="24"
                      rx="3"
                      fill="color-mix(in srgb, var(--viz-state-compare, #eab308) 28%, var(--surface))"
                      stroke="var(--viz-state-compare, #eab308)"
                      strokeWidth="1.5"
                    />
                    {viewOpts.showEntityLabels && (
                      <text
                        x={obsStart + obsWidth / 2}
                        y="102"
                        textAnchor="middle"
                        fill="var(--foreground)"
                        fontSize="10"
                        fontWeight="600"
                      >
                        Platform ({obsLenM} m)
                      </text>
                    )}
                    {viewOpts.showEventMarkers && (
                      <line
                        x1={obsStart + obsWidth}
                        y1="30"
                        x2={obsStart + obsWidth}
                        y2="118"
                        stroke="var(--viz-state-done, #22c55e)"
                        strokeDasharray="4 3"
                        strokeWidth="1.5"
                      />
                    )}
                  </g>
                ) : (
                  eB && (
                    <g>
                      <rect
                        x={
                          eB.direction === -1
                            ? toSvgX(eB.positionMeters)
                            : toSvgX(eB.positionMeters) - toSvgLen(eB.length)
                        }
                        y="96"
                        width={Math.max(16, toSvgLen(eB.length))}
                        height="24"
                        rx="4"
                        fill="var(--viz-state-compare, #eab308)"
                      />
                      {viewOpts.showEntityLabels && (
                        <text
                          x={
                            (eB.direction === -1
                              ? toSvgX(eB.positionMeters)
                              : toSvgX(eB.positionMeters) - toSvgLen(eB.length)) +
                            toSvgLen(eB.length) / 2
                          }
                          y="142"
                          textAnchor="middle"
                          fill="var(--foreground)"
                          fontSize="10"
                        >
                          Train B ({eB.length} m)
                        </text>
                      )}
                    </g>
                  )
                )}

                {/* Train A body with carriages + engine nose */}
                <g>
                  <rect
                    x={rearX}
                    y="52"
                    width={Math.max(20, frontX - rearX)}
                    height="24"
                    rx="4"
                    fill="var(--viz-state-active, #3b82f6)"
                  />
                  {/* Carriages divider lines */}
                  <line
                    x1={rearX + (frontX - rearX) * 0.33}
                    y1="54"
                    x2={rearX + (frontX - rearX) * 0.33}
                    y2="74"
                    stroke="rgba(255,255,255,0.4)"
                    strokeWidth="1.2"
                  />
                  <line
                    x1={rearX + (frontX - rearX) * 0.67}
                    y1="54"
                    x2={rearX + (frontX - rearX) * 0.67}
                    y2="74"
                    stroke="rgba(255,255,255,0.4)"
                    strokeWidth="1.2"
                  />
                  {/* Front and rear markers */}
                  <circle cx={rearX} cy="64" r="3.5" fill="var(--foreground)" />
                  <circle cx={frontX} cy="64" r="3.5" fill="var(--viz-state-done, #22c55e)" />
                  {viewOpts.showEntityLabels && (
                    <text
                      x={(rearX + frontX) / 2}
                      y="43"
                      textAnchor="middle"
                      fill="var(--foreground)"
                      fontSize="10.5"
                      fontWeight="600"
                    >
                      Train A ({lenAM} m · Rear → Front)
                    </text>
                  )}
                </g>

                {viewOpts.showRuler && (
                  <text x="40" y="156" fill="var(--text-secondary)" fontSize="10">
                    Clearance length: {outcome.data.requiredClearanceMeters} m · Rear position:{" "}
                    {eA ? eA.rearMeters.toFixed(1) : "0"} m
                  </text>
                )}
              </svg>
            </div>
          </div>
        )
      }
      metrics={
        outcome.status === "valid" && outcome.data ? (
          <>
            <AptitudeMetric
              label="Required distance"
              value={`${outcome.data.requiredClearanceMeters} m`}
            />
            <AptitudeMetric
              label="Crossing time"
              value={
                <span data-testid="apt-train-time">
                  {outcome.solution?.answer.formatted}
                </span>
              }
            />
            <AptitudeMetric
              label="Relative speed"
              value={`${outcome.data.relativeSpeedMps} m/s`}
            />
          </>
        ) : undefined
      }
      footer={
        viewOpts.showEquations && outcome.solution?.steps[1]?.latex ? (
          <div className="rabit-apt-math-box">
            <KatexMath latex={outcome.solution.steps[1].latex} />
          </div>
        ) : undefined
      }
    />
  )
}
