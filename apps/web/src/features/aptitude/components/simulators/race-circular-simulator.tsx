"use client"

import {
  buildCircularTrackScenario,
  buildRaceScenario,
  solveCircularTrack,
  solveLinearRace,
} from "@rabit/aptitude-engine"
import {
  Alert,
  Badge,
  Input,
  SelectField,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "@rabit/ui"
import { useMemo, useState } from "react"
import { useMotionPlayback } from "../../hooks/use-motion-playback"
import { AptitudeMetric } from "../aptitude-metric"
import { KatexMath } from "../aptitude-math"
import { useAptitudeViewStore } from "../aptitude-view-options"
import { MotionPlaybackFrame } from "./motion-playback-frame"

export function RaceSimulator() {
  const [raceLength, setRaceLength] = useState("100")
  const [speedA, setSpeedA] = useState("10")
  const [speedB, setSpeedB] = useState("8")
  const [headStartA, setHeadStartA] = useState("0")
  const [headStartB, setHeadStartB] = useState("0")
  const viewOpts = useAptitudeViewStore((s) => s.options)

  const outcome = useMemo(
    () =>
      solveLinearRace({
        raceLength,
        distanceUnit: "m",
        speedA,
        speedB,
        speedUnit: "mps",
        headStartA,
        headStartB,
      }),
    [raceLength, speedA, speedB, headStartA, headStartB],
  )

  const scenario = useMemo(
    () =>
      buildRaceScenario({
        raceLengthM: Number(raceLength) || 100,
        speedAMps: Number(speedA) || 10,
        speedBMps: Number(speedB) || 8,
        headStartAM: Number(headStartA) || 0,
        headStartBM: Number(headStartB) || 0,
      }),
    [raceLength, speedA, speedB, headStartA, headStartB],
  )

  const playback = useMotionPlayback(scenario, {
    autoResetKey: `${raceLength}-${speedA}-${speedB}-${headStartA}-${headStartB}`,
  })

  const eA = playback.snapshot.entities[0]
  const eB = playback.snapshot.entities[1]
  const lenM = Math.max(1, Number(raceLength) || 100)
  const mapX = (posM: number) => 46 + Math.min(1, Math.max(0, posM / lenM)) * 520

  return (
    <MotionPlaybackFrame
      kicker="Race Simulator"
      title="Multi-Lane Finish Line & Head-Start Inspector"
      testId="apt-race-simulator"
      playback={playback}
      supportedOptions={[
        "showRuler",
        "showEntityLabels",
        "showElapsedTime",
        "showEventMarkers",
        "showGrid",
      ]}
      elapsedDisplay={`${playback.elapsedSeconds.toFixed(2)} s`}
      totalDisplay={`${playback.duration.toFixed(2)} s`}
      announcement={outcome.message}
      controls={
        <div className="rabit-apt-controls-grid">
          <div>
            <label
              htmlFor="race-len"
              style={{
                display: "block",
                fontSize: "0.75rem",
                fontWeight: 600,
                marginBottom: "0.25rem",
                color: "var(--text-secondary)",
              }}
            >
              Race length (m)
            </label>
            <Input
              id="race-len"
              value={raceLength}
              onChange={(e) => setRaceLength(e.target.value)}
            />
          </div>
          <div>
            <label
              htmlFor="race-va"
              style={{
                display: "block",
                fontSize: "0.75rem",
                fontWeight: 600,
                marginBottom: "0.25rem",
                color: "var(--text-secondary)",
              }}
            >
              Runner A (m/s)
            </label>
            <Input
              id="race-va"
              value={speedA}
              onChange={(e) => setSpeedA(e.target.value)}
            />
          </div>
          <div>
            <label
              htmlFor="race-ha"
              style={{
                display: "block",
                fontSize: "0.75rem",
                fontWeight: 600,
                marginBottom: "0.25rem",
                color: "var(--text-secondary)",
              }}
            >
              A Head start (m)
            </label>
            <Input
              id="race-ha"
              value={headStartA}
              onChange={(e) => setHeadStartA(e.target.value)}
            />
          </div>
          <div>
            <label
              htmlFor="race-vb"
              style={{
                display: "block",
                fontSize: "0.75rem",
                fontWeight: 600,
                marginBottom: "0.25rem",
                color: "var(--text-secondary)",
              }}
            >
              Runner B (m/s)
            </label>
            <Input
              id="race-vb"
              value={speedB}
              onChange={(e) => setSpeedB(e.target.value)}
            />
          </div>
          <div>
            <label
              htmlFor="race-hb"
              style={{
                display: "block",
                fontSize: "0.75rem",
                fontWeight: 600,
                marginBottom: "0.25rem",
                color: "var(--text-secondary)",
              }}
            >
              B Head start (m)
            </label>
            <Input
              id="race-hb"
              value={headStartB}
              onChange={(e) => setHeadStartB(e.target.value)}
            />
          </div>
        </div>
      }
      canvas={
        outcome.status !== "valid" || !outcome.data ? (
          <Alert title="Invalid race configuration">{outcome.message}</Alert>
        ) : (
          <div className="rabit-apt-scroll-x">
            <svg
              viewBox="0 0 620 135"
              className="rabit-apt-svg rabit-apt-svg--scrollable"
              role="img"
              aria-label={outcome.message}
            >
              <line x1="46" y1="45" x2="566" y2="45" stroke="var(--border-strong)" strokeWidth="2" />
              <line x1="46" y1="90" x2="566" y2="90" stroke="var(--border-strong)" strokeWidth="2" />
              {/* Finish line */}
              <line
                x1="566"
                y1="20"
                x2="566"
                y2="112"
                stroke="var(--viz-state-done, #22c55e)"
                strokeDasharray="5 3"
                strokeWidth="2.5"
              />
              <circle
                cx={mapX(eA?.positionMeters ?? 0)}
                cy="45"
                r="10"
                fill="var(--viz-state-active, #3b82f6)"
              />
              <circle
                cx={mapX(eB?.positionMeters ?? 0)}
                cy="90"
                r="10"
                fill="var(--viz-state-compare, #eab308)"
              />
              {viewOpts.showEntityLabels && (
                <>
                  <text x={mapX(eA?.positionMeters ?? 0)} y="28" textAnchor="middle" fill="var(--foreground)" fontSize="10.5" fontWeight="600">
                    A: {(eA?.positionMeters ?? 0).toFixed(1)} m
                  </text>
                  <text x={mapX(eB?.positionMeters ?? 0)} y="73" textAnchor="middle" fill="var(--foreground)" fontSize="10.5" fontWeight="600">
                    B: {(eB?.positionMeters ?? 0).toFixed(1)} m
                  </text>
                </>
              )}
              {viewOpts.showRuler && (
                <text x="566" y="126" textAnchor="middle" fill="var(--text-secondary)" fontSize="10">
                  Finish ({lenM} m)
                </text>
              )}
            </svg>
          </div>
        )
      }
      metrics={
        outcome.data ? (
          <>
            <AptitudeMetric
              label="Winner"
              value={
                outcome.data.winner === "tie"
                  ? "Dead heat (Tie)"
                  : `Runner ${outcome.data.winner}`
              }
            />
            <AptitudeMetric
              label="Winning margin"
              value={
                <span data-testid="apt-race-margin">
                  {outcome.solution?.answer.formatted}
                </span>
              }
            />
            <AptitudeMetric
              label="Time difference"
              value={`${Number(outcome.data.timeDifferenceSeconds.toFixed(3))} s`}
            />
            <AptitudeMetric
              label="Winning time"
              value={`${Number(outcome.data.winningTimeSeconds.toFixed(3))} s`}
            />
          </>
        ) : undefined
      }
    />
  )
}

export function CircularTrackSimulator({
  defaultDirection = "same",
}: {
  defaultDirection?: "same" | "opposite"
}) {
  const [circumference, setCircumference] = useState("400")
  const [speedA, setSpeedA] = useState("6")
  const [speedB, setSpeedB] = useState("4")
  const [direction, setDirection] = useState<"same" | "opposite">(defaultDirection)
  const [startB, setStartB] = useState("0")
  const viewOpts = useAptitudeViewStore((s) => s.options)

  const outcome = useMemo(
    () =>
      solveCircularTrack({
        circumference,
        distanceUnit: "m",
        speedA,
        speedB,
        speedUnit: "mps",
        direction,
        startA: 0,
        startB,
      }),
    [circumference, speedA, speedB, direction, startB],
  )

  const scenario = useMemo(
    () =>
      buildCircularTrackScenario({
        circumferenceM: Number(circumference) || 400,
        speedAMps: Number(speedA) || 6,
        speedBMps: Number(speedB) || 4,
        direction,
        startAM: 0,
        startBM: Number(startB) || 0,
        firstMeetingSeconds: outcome.data?.firstMeetingSeconds ?? 200,
      }),
    [circumference, speedA, speedB, direction, startB, outcome.data?.firstMeetingSeconds],
  )

  const playback = useMotionPlayback(scenario, {
    autoResetKey: `${circumference}-${speedA}-${speedB}-${direction}-${startB}`,
  })

  const eA = playback.snapshot.entities[0]
  const eB = playback.snapshot.entities[1]
  const cx = 140
  const cy = 120
  const radius = 84

  const toCoords = (rad: number, rOffset = 0) => ({
    x: cx + (radius + rOffset) * Math.sin(rad),
    y: cy - (radius + rOffset) * Math.cos(rad),
  })

  const posA = toCoords(eA?.angularRadians ?? 0, 8)
  const posB = toCoords(eB?.angularRadians ?? 0, -8)

  return (
    <MotionPlaybackFrame
      kicker="Circular Track Simulator"
      title="Modular Angular Wraparound & Meeting Points"
      testId="apt-circular-simulator"
      playback={playback}
      supportedOptions={[
        "showEntityLabels",
        "showElapsedTime",
        "showRelativeSpeed",
        "showEquations",
        "showGrid",
      ]}
      elapsedDisplay={`${playback.elapsedSeconds.toFixed(1)} s`}
      totalDisplay={`${playback.duration.toFixed(1)} s`}
      announcement={outcome.message}
      controls={
        <div className="rabit-apt-controls-grid">
          <SelectField
            label="Running direction"
            value={direction}
            onValueChange={(v) => setDirection(v as "same" | "opposite")}
            options={[
              { value: "same", label: "Same direction" },
              { value: "opposite", label: "Opposite directions" },
            ]}
          />
          <div>
            <label
              htmlFor="circ-c"
              style={{
                display: "block",
                fontSize: "0.75rem",
                fontWeight: 600,
                marginBottom: "0.25rem",
                color: "var(--text-secondary)",
              }}
            >
              Circumference C (m)
            </label>
            <Input
              id="circ-c"
              value={circumference}
              onChange={(e) => setCircumference(e.target.value)}
            />
          </div>
          <div>
            <label
              htmlFor="circ-va"
              style={{
                display: "block",
                fontSize: "0.75rem",
                fontWeight: 600,
                marginBottom: "0.25rem",
                color: "var(--text-secondary)",
              }}
            >
              Runner A (m/s)
            </label>
            <Input
              id="circ-va"
              value={speedA}
              onChange={(e) => setSpeedA(e.target.value)}
            />
          </div>
          <div>
            <label
              htmlFor="circ-vb"
              style={{
                display: "block",
                fontSize: "0.75rem",
                fontWeight: 600,
                marginBottom: "0.25rem",
                color: "var(--text-secondary)",
              }}
            >
              Runner B (m/s)
            </label>
            <Input
              id="circ-vb"
              value={speedB}
              onChange={(e) => setSpeedB(e.target.value)}
            />
          </div>
          <div>
            <label
              htmlFor="circ-sb"
              style={{
                display: "block",
                fontSize: "0.75rem",
                fontWeight: 600,
                marginBottom: "0.25rem",
                color: "var(--text-secondary)",
              }}
            >
              B Start offset (m)
            </label>
            <Input
              id="circ-sb"
              value={startB}
              onChange={(e) => setStartB(e.target.value)}
            />
          </div>
        </div>
      }
      canvas={
        outcome.status === "invalid_input" ? (
          <Alert title="Invalid circular track input">{outcome.message}</Alert>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 15rem), 1fr))", gap: "1rem", alignItems: "center" }}>
            <svg
              viewBox="0 0 280 240"
              className="rabit-apt-svg"
              style={{ maxWidth: "280px", marginInline: "auto" }}
              role="img"
              aria-label={`Circular track ${circumference} m: Runner A at ${(eA?.angularDegrees ?? 0).toFixed(0)} deg, Runner B at ${(eB?.angularDegrees ?? 0).toFixed(0)} deg`}
            >
              <circle
                cx={cx}
                cy={cy}
                r={radius}
                fill="none"
                stroke="var(--border-strong)"
                strokeWidth="12"
              />
              {/* Start line at 12 o'clock */}
              <line
                x1={cx}
                y1={cy - radius - 14}
                x2={cx}
                y2={cy - radius + 14}
                stroke="var(--viz-state-done, #22c55e)"
                strokeWidth="2.5"
              />
              <text x={cx} y={cy - radius - 18} textAnchor="middle" fill="var(--text-secondary)" fontSize="9.5">
                Start (0 m)
              </text>
              <text x={cx} y={cy + 4} textAnchor="middle" fill="var(--text-secondary)" fontSize="11">
                C = {circumference} m
              </text>

              <circle cx={posA.x} cy={posA.y} r="9" fill="var(--viz-state-active, #3b82f6)" />
              <circle cx={posB.x} cy={posB.y} r="9" fill="var(--viz-state-compare, #eab308)" />

              {viewOpts.showEntityLabels && (
                <>
                  <text x={posA.x} y={posA.y + 3.5} textAnchor="middle" className="rabit-apt-marker-label" fontSize="9" fontWeight="700">
                    A
                  </text>
                  <text x={posB.x} y={posB.y + 3.5} textAnchor="middle" className="rabit-apt-marker-label" fontSize="9" fontWeight="700">
                    B
                  </text>
                </>
              )}
            </svg>

            {/* Accessible textual lap & angular table alternative */}
            <Table label="Runner modular positions and laps">
              <TableHeader>
                <TableRow>
                  <TableCell header>Runner</TableCell>
                  <TableCell header>Pos (m)</TableCell>
                  <TableCell header>Angle</TableCell>
                  <TableCell header>Laps</TableCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell>
                    <Badge tone="information">Runner A</Badge>
                  </TableCell>
                  <TableCell>{(eA?.positionMeters ?? 0).toFixed(1)}</TableCell>
                  <TableCell>{(eA?.angularDegrees ?? 0).toFixed(0)}°</TableCell>
                  <TableCell>{eA?.lapCount ?? 0}</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell>
                    <Badge tone="warning">Runner B</Badge>
                  </TableCell>
                  <TableCell>{(eB?.positionMeters ?? 0).toFixed(1)}</TableCell>
                  <TableCell>{(eB?.angularDegrees ?? 0).toFixed(0)}°</TableCell>
                  <TableCell>{eB?.lapCount ?? 0}</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        )
      }
      metrics={
        outcome.data ? (
          <>
            {viewOpts.showRelativeSpeed && (
              <AptitudeMetric
                label="Relative speed"
                value={`${outcome.data.relativeSpeedMps} m/s`}
              />
            )}
            <AptitudeMetric
              label="First meeting"
              value={
                <span data-testid="apt-circ-first">
                  {outcome.data.firstMeetingSeconds !== null
                    ? `${outcome.data.firstMeetingSeconds} s`
                    : "Never"}
                </span>
              }
            />
            <AptitudeMetric
              label="Return to start line"
              value={
                outcome.data.firstStartLineReturnSeconds !== null
                  ? `${Number(outcome.data.firstStartLineReturnSeconds.toFixed(2))} s`
                  : "Offset start"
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
                direction === "same"
                  ? `t_{\\text{meet}} = \\frac{\\Delta_{\\text{mod}}}{|${speedA} - ${speedB}|}`
                  : `t_{\\text{meet}} = \\frac{\\Delta_{\\text{mod}}}{${speedA} + ${speedB}}`
              }
            />
          </div>
        ) : undefined
      }
    />
  )
}
