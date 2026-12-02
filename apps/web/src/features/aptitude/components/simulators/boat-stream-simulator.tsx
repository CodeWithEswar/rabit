"use client"

import {
  buildBoatStreamScenario,
  solveBoatAndStream,
} from "@rabit/aptitude-engine"
import { Alert, Input, SelectField } from "@rabit/ui"
import { useMemo, useState } from "react"
import { useMotionPlayback } from "../../hooks/use-motion-playback"
import { AptitudeMetric } from "../aptitude-metric"
import { KatexMath } from "../aptitude-math"
import { useAptitudeViewStore } from "../aptitude-view-options"
import { MotionPlaybackFrame } from "./motion-playback-frame"

export function BoatStreamSimulator({
  defaultDirection = "downstream",
}: {
  defaultDirection?: "downstream" | "upstream"
}) {
  const [boatSpeed, setBoatSpeed] = useState("12")
  const [streamSpeed, setStreamSpeed] = useState("3")
  const [distance, setDistance] = useState("45")
  const [direction, setDirection] = useState<"downstream" | "upstream">(
    defaultDirection,
  )
  const viewOpts = useAptitudeViewStore((s) => s.options)

  const bothOutcome = useMemo(
    () =>
      solveBoatAndStream({
        boatSpeed,
        streamSpeed,
        distance,
        direction: "both",
      }),
    [boatSpeed, streamSpeed, distance],
  )

  const dirOutcome = useMemo(
    () =>
      solveBoatAndStream({
        boatSpeed,
        streamSpeed,
        distance,
        direction,
      }),
    [boatSpeed, streamSpeed, distance, direction],
  )

  const modelScenario = useMemo(
    () =>
      buildBoatStreamScenario({
        boatSpeedKmph: Number(boatSpeed) || 0,
        streamSpeedKmph: Number(streamSpeed) || 0,
        distanceKm: Number(distance) || 45,
        direction,
      }),
    [boatSpeed, streamSpeed, distance, direction],
  )

  const playback = useMotionPlayback(modelScenario, {
    autoResetKey: `${direction}-${boatSpeed}-${streamSpeed}-${distance}`,
  })

  const boat = playback.snapshot.entities[0]
  const distM = Math.max(1000, modelScenario.domainLengthMeters)
  const frac = boat ? Math.min(1, boat.positionMeters / distM) : 0
  const bx =
    direction === "downstream" ? 56 + frac * 508 : 564 - frac * 508

  return (
    <MotionPlaybackFrame
      kicker="Boats & Streams Simulator"
      title="Still-Water Propulsion vs. Uniform River Current"
      testId="apt-boat-simulator"
      playback={playback}
      supportedOptions={[
        "showRuler",
        "showVelocityArrows",
        "showEntityLabels",
        "showElapsedTime",
        "showEquations",
        "showGrid",
      ]}
      elapsedDisplay={`${(playback.elapsedSeconds / 3600).toFixed(2)} h`}
      totalDisplay={`${(playback.duration / 3600).toFixed(2)} h`}
      announcement={dirOutcome.message}
      controls={
        <div className="rabit-apt-controls-grid">
          <SelectField
            label="Direction"
            value={direction}
            onValueChange={(v) => setDirection(v as "downstream" | "upstream")}
            options={[
              { value: "downstream", label: "Downstream (with current)" },
              { value: "upstream", label: "Upstream (against current)" },
            ]}
          />
          <div>
            <label
              htmlFor="bs-u"
              style={{
                display: "block",
                fontSize: "0.75rem",
                fontWeight: 600,
                marginBottom: "0.25rem",
                color: "var(--text-secondary)",
              }}
            >
              Boat speed u (km/h)
            </label>
            <Input
              id="bs-u"
              value={boatSpeed}
              onChange={(e) => setBoatSpeed(e.target.value)}
            />
          </div>
          <div>
            <label
              htmlFor="bs-c"
              style={{
                display: "block",
                fontSize: "0.75rem",
                fontWeight: 600,
                marginBottom: "0.25rem",
                color: "var(--text-secondary)",
              }}
            >
              Stream speed c (km/h)
            </label>
            <Input
              id="bs-c"
              value={streamSpeed}
              onChange={(e) => setStreamSpeed(e.target.value)}
            />
          </div>
          <div>
            <label
              htmlFor="bs-d"
              style={{
                display: "block",
                fontSize: "0.75rem",
                fontWeight: 600,
                marginBottom: "0.25rem",
                color: "var(--text-secondary)",
              }}
            >
              Journey distance (km)
            </label>
            <Input
              id="bs-d"
              value={distance}
              onChange={(e) => setDistance(e.target.value)}
            />
          </div>
        </div>
      }
      canvas={
        dirOutcome.status === "invalid_input" ? (
          <Alert title="Invalid river parameters">{dirOutcome.message}</Alert>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.55rem" }}>
            {dirOutcome.status === "no_solution" && (
              <Alert title="Upstream travel impossible" data-testid="apt-boat-impossible">
                {dirOutcome.message}
              </Alert>
            )}
            <div className="rabit-apt-scroll-x">
              <svg
                viewBox="0 0 620 140"
                className="rabit-apt-svg rabit-apt-svg--scrollable"
                role="img"
                aria-label={`Boat moving ${direction}: ${dirOutcome.message}`}
              >
                {/* River banks */}
                <rect
                  x="30"
                  y="32"
                  width="560"
                  height="76"
                  rx="8"
                  fill="color-mix(in srgb, var(--viz-state-active, #3b82f6) 10%, var(--surface))"
                  stroke="var(--border-strong)"
                  strokeWidth="1.5"
                />

                {/* Current streamlines moving left -> right */}
                {viewOpts.showVelocityArrows &&
                  [130, 260, 390, 500].map((cx) => (
                    <g key={cx} opacity="0.55">
                      <line
                        x1={cx - 18}
                        y1="88"
                        x2={cx + 16}
                        y2="88"
                        stroke="var(--viz-state-active, #3b82f6)"
                        strokeWidth="1.6"
                      />
                      <polygon
                        points={`${cx + 16},84 ${cx + 22},88 ${cx + 16},92`}
                        fill="var(--viz-state-active, #3b82f6)"
                      />
                    </g>
                  ))}

                {/* Start & destination markers */}
                <circle cx="56" cy="70" r="4" fill="var(--foreground)" />
                <circle cx="564" cy="70" r="4" fill="var(--viz-state-done, #22c55e)" />

                {/* Boat hull */}
                <polygon
                  points={
                    direction === "downstream"
                      ? `${bx - 16},58 ${bx + 12},58 ${bx + 22},66 ${bx - 12},66`
                      : `${bx + 16},58 ${bx - 12},58 ${bx - 22},66 ${bx + 12},66`
                  }
                  fill="var(--viz-state-compare, #eab308)"
                />

                {viewOpts.showEntityLabels && (
                  <text
                    x={bx}
                    y="48"
                    textAnchor="middle"
                    fill="var(--foreground)"
                    fontSize="10.5"
                    fontWeight="600"
                  >
                    {direction === "downstream"
                      ? `Downstream: ${bothOutcome.data?.downstreamSpeedKmph ?? 0} km/h`
                      : `Upstream: ${bothOutcome.data?.upstreamSpeedKmph ?? "Blocked"} km/h`}
                  </text>
                )}

                {viewOpts.showRuler && (
                  <text x="56" y="126" fill="var(--text-secondary)" fontSize="10">
                    Current: → {streamSpeed || 0} km/h · Covered:{" "}
                    {boat ? (boat.distanceTravelledMeters / 1000).toFixed(2) : "0"} / {distance} km
                  </text>
                )}
              </svg>
            </div>
          </div>
        )
      }
      metrics={
        bothOutcome.data ? (
          <>
            <AptitudeMetric
              label="Downstream speed"
              value={`${bothOutcome.data.downstreamSpeedKmph} km/h`}
            />
            <AptitudeMetric
              label="Downstream time"
              value={`${Number(bothOutcome.data.downstreamTimeHours.toFixed(3))} h`}
            />
            <AptitudeMetric
              label="Upstream speed"
              value={
                bothOutcome.data.upstreamSpeedKmph !== null
                  ? `${bothOutcome.data.upstreamSpeedKmph} km/h`
                  : "Blocked (u <= c)"
              }
            />
            <AptitudeMetric
              label="Upstream time"
              value={
                bothOutcome.data.upstreamTimeHours !== null
                  ? `${Number(bothOutcome.data.upstreamTimeHours.toFixed(3))} h`
                  : "Impossible"
              }
            />
          </>
        ) : undefined
      }
      footer={
        viewOpts.showEquations ? (
          <div className="rabit-apt-math-box">
            <KatexMath
              latex={
                direction === "downstream"
                  ? `t_{\\text{down}} = \\frac{${distance || 0}}{${boatSpeed || 0} + ${streamSpeed || 0}}`
                  : `t_{\\text{up}} = \\frac{${distance || 0}}{${boatSpeed || 0} - ${streamSpeed || 0}}`
              }
            />
          </div>
        ) : undefined
      }
    />
  )
}
