"use client"

import {
  DISTANCE_UNITS,
  getUnitDefinition,
  solveJourneySegments,
  SPEED_UNITS,
  TIME_UNITS,
  type DistanceUnit,
  type JourneySegmentInput,
  type SpeedUnit,
  type TimeUnit,
} from "@rabit/aptitude-engine"
import {
  Alert,
  Badge,
  Button,
  IconButton,
  Input,
  InsetPanel,
  SelectField,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
  Text,
} from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import { useMemo, useState } from "react"
import { AptitudeMetric } from "../aptitude-metric"
import { KatexMath } from "../aptitude-math"

const INITIAL_SEGMENTS: JourneySegmentInput[] = [
  {
    id: "seg-1",
    kind: "travel",
    distance: "120",
    distanceUnit: "km",
    speed: "60",
    speedUnit: "kmph",
  },
  {
    id: "seg-rest",
    kind: "rest",
    restDuration: "30",
    restDurationUnit: "min",
  },
  {
    id: "seg-2",
    kind: "travel",
    distance: "60",
    distanceUnit: "km",
    speed: "40",
    speedUnit: "kmph",
  },
]

export function JourneySegmentExplorer() {
  const [segments, setSegments] =
    useState<JourneySegmentInput[]>(INITIAL_SEGMENTS)

  const updateSegment = (id: string, patch: Partial<JourneySegmentInput>) => {
    setSegments((prev) =>
      prev.map((seg) => (seg.id === id ? { ...seg, ...patch } : seg)),
    )
  }

  const addSegment = (kind: "travel" | "rest") => {
    const id = `seg-${Date.now()}-${segments.length + 1}`
    setSegments((prev) => [
      ...prev,
      kind === "rest"
        ? { id, kind: "rest", restDuration: "15", restDurationUnit: "min" }
        : {
            id,
            kind: "travel",
            distance: "60",
            distanceUnit: "km",
            speed: "60",
            speedUnit: "kmph",
          },
    ])
  }

  const removeSegment = (id: string) => {
    setSegments((prev) => prev.filter((s) => s.id !== id))
  }

  const result = useMemo(
    () => solveJourneySegments(segments, "kmph"),
    [segments],
  )

  const calcMap = useMemo(
    () => new Map(result.data?.segments.map((s) => [s.id, s]) ?? []),
    [result.data],
  )

  return (
    <div
      className="rabit-apt-frame rabit-apt-wide-embed"
      data-testid="apt-journey-segments"
    >
      <InsetPanel className="rabit-apt-panel">
        <Stack gap={12}>
          <div className="rabit-apt-panel-head">
            <Stack gap={4}>
              <span className="rabit-algo-kicker">
                Journey Segment Explorer
              </span>
              <Text
                variant="small"
                style={{ color: "var(--text-secondary)", margin: 0 }}
              >
                Distinguish moving average speed from overall elapsed average
                speed (with stops)
              </Text>
            </Stack>
            <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap" }}>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => addSegment("travel")}
              >
                <Icon name="plus" size={16} />
                <span>Add Segment</span>
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => addSegment("rest")}
              >
                <Icon name="clock" size={16} />
                <span>Add Rest</span>
              </Button>
            </div>
          </div>

          <div className="rabit-apt-mobile-only">
            <Stack gap={8}>
              {segments.map((seg, idx) => {
                const calc = calcMap.get(seg.id)
                return (
                  <InsetPanel key={seg.id} className="rabit-apt-panel">
                    <Stack gap={8}>
                      <div className="rabit-apt-panel-head">
                        <Badge tone={seg.kind === "rest" ? "warning" : "note"}>
                          {seg.kind === "rest"
                            ? `Rest #${idx + 1}`
                            : `Leg #${idx + 1}`}
                        </Badge>
                        <IconButton
                          label={`Remove segment ${idx + 1}`}
                          variant="ghost"
                          onClick={() => removeSegment(seg.id)}
                          disabled={segments.length <= 1}
                        >
                          <Icon name="trash" size={16} />
                        </IconButton>
                      </div>
                      {seg.kind === "rest" ? (
                        <div className="rabit-apt-controls-grid">
                          <Input
                            value={String(seg.restDuration ?? "")}
                            onChange={(e) =>
                              updateSegment(seg.id, {
                                restDuration: e.target.value,
                              })
                            }
                            aria-label={`Rest duration ${idx + 1}`}
                          />
                          <SelectField
                            label="Unit"
                            value={seg.restDurationUnit ?? "min"}
                            onValueChange={(v) =>
                              updateSegment(seg.id, {
                                restDurationUnit: v as TimeUnit,
                              })
                            }
                            options={TIME_UNITS.map((u) => ({
                              value: u,
                              label: getUnitDefinition(u).symbol,
                            }))}
                          />
                        </div>
                      ) : (
                        <div className="rabit-apt-controls-grid">
                          <Input
                            value={String(seg.distance ?? "")}
                            onChange={(e) =>
                              updateSegment(seg.id, {
                                distance: e.target.value,
                              })
                            }
                            aria-label={`Distance ${idx + 1}`}
                          />
                          <SelectField
                            label="Distance unit"
                            value={seg.distanceUnit ?? "km"}
                            onValueChange={(v) =>
                              updateSegment(seg.id, {
                                distanceUnit: v as DistanceUnit,
                              })
                            }
                            options={DISTANCE_UNITS.map((u) => ({
                              value: u,
                              label: getUnitDefinition(u).symbol,
                            }))}
                          />
                          <Input
                            value={String(seg.speed ?? "")}
                            onChange={(e) =>
                              updateSegment(seg.id, { speed: e.target.value })
                            }
                            aria-label={`Speed ${idx + 1}`}
                          />
                          <SelectField
                            label="Speed unit"
                            value={seg.speedUnit ?? "kmph"}
                            onValueChange={(v) =>
                              updateSegment(seg.id, {
                                speedUnit: v as SpeedUnit,
                              })
                            }
                            options={SPEED_UNITS.map((u) => ({
                              value: u,
                              label: getUnitDefinition(u).symbol,
                            }))}
                          />
                        </div>
                      )}
                      {calc && (
                        <Text
                          variant="small"
                          style={{ color: "var(--text-secondary)", margin: 0 }}
                        >
                          Duration: <strong>{calc.durationLabel}</strong>
                        </Text>
                      )}
                    </Stack>
                  </InsetPanel>
                )
              })}
            </Stack>
          </div>
          <div className="rabit-apt-desktop-only rabit-apt-scroll-x">
            <Table label="Journey Segments Breakdown">
              <TableHeader>
                <TableRow>
                  <TableCell header>Type</TableCell>
                  <TableCell header>Distance / Rest</TableCell>
                  <TableCell header>Unit</TableCell>
                  <TableCell header>Speed</TableCell>
                  <TableCell header>Speed Unit</TableCell>
                  <TableCell header>Duration</TableCell>
                  <TableCell header>Remove</TableCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {segments.map((seg, idx) => {
                  const calc = calcMap.get(seg.id)
                  return (
                    <TableRow key={seg.id}>
                      <TableCell>
                        <Badge tone={seg.kind === "rest" ? "warning" : "note"}>
                          {seg.kind === "rest" ? "Rest" : `Leg ${idx + 1}`}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {seg.kind === "rest" ? (
                          <Input
                            value={String(seg.restDuration ?? "")}
                            onChange={(e) =>
                              updateSegment(seg.id, {
                                restDuration: e.target.value,
                              })
                            }
                            aria-label={`Rest duration ${idx + 1}`}
                          />
                        ) : (
                          <Input
                            value={String(seg.distance ?? "")}
                            onChange={(e) =>
                              updateSegment(seg.id, {
                                distance: e.target.value,
                              })
                            }
                            aria-label={`Segment ${idx + 1} distance`}
                          />
                        )}
                      </TableCell>
                      <TableCell>
                        {seg.kind === "rest" ? (
                          <SelectField
                            label="Rest unit"
                            value={seg.restDurationUnit ?? "min"}
                            onValueChange={(v) =>
                              updateSegment(seg.id, {
                                restDurationUnit: v as TimeUnit,
                              })
                            }
                            options={TIME_UNITS.map((u) => ({
                              value: u,
                              label: getUnitDefinition(u).symbol,
                            }))}
                          />
                        ) : (
                          <SelectField
                            label="Dist unit"
                            value={seg.distanceUnit ?? "km"}
                            onValueChange={(v) =>
                              updateSegment(seg.id, {
                                distanceUnit: v as DistanceUnit,
                              })
                            }
                            options={DISTANCE_UNITS.map((u) => ({
                              value: u,
                              label: getUnitDefinition(u).symbol,
                            }))}
                          />
                        )}
                      </TableCell>
                      <TableCell>
                        {seg.kind === "rest" ? (
                          <span style={{ color: "var(--text-secondary)" }}>
                            0
                          </span>
                        ) : (
                          <Input
                            value={String(seg.speed ?? "")}
                            onChange={(e) =>
                              updateSegment(seg.id, { speed: e.target.value })
                            }
                            aria-label={`Segment ${idx + 1} speed`}
                          />
                        )}
                      </TableCell>
                      <TableCell>
                        {seg.kind === "rest" ? (
                          "—"
                        ) : (
                          <SelectField
                            label="Spd unit"
                            value={seg.speedUnit ?? "kmph"}
                            onValueChange={(v) =>
                              updateSegment(seg.id, {
                                speedUnit: v as SpeedUnit,
                              })
                            }
                            options={SPEED_UNITS.map((u) => ({
                              value: u,
                              label: getUnitDefinition(u).symbol,
                            }))}
                          />
                        )}
                      </TableCell>
                      <TableCell>{calc?.durationLabel ?? "—"}</TableCell>
                      <TableCell>
                        <IconButton
                          label={`Remove segment ${idx + 1}`}
                          variant="ghost"
                          onClick={() => removeSegment(seg.id)}
                          disabled={segments.length <= 1}
                        >
                          <Icon name="trash" size={16} />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>

          {result.status !== "valid" || !result.data ? (
            <Alert title="Invalid journey segment">{result.message}</Alert>
          ) : (
            <Stack gap={8}>
              <dl className="rabit-apt-metrics">
                <AptitudeMetric
                  label="Total distance"
                  value={`${result.data.totalDistanceKm} km`}
                />
                <AptitudeMetric
                  label="Moving time"
                  value={`${result.data.movingTimeHours} h`}
                />
                <AptitudeMetric
                  label="Stopped time"
                  value={`${result.data.stoppedTimeHours} h`}
                />
                <AptitudeMetric
                  label="Elapsed time"
                  value={`${result.data.totalElapsedTimeHours} h`}
                />
                <AptitudeMetric
                  label="Overall avg speed"
                  value={
                    <span data-testid="apt-jse-overall">
                      {result.solution?.answer.formatted}
                    </span>
                  }
                />
                <AptitudeMetric
                  label="Moving avg speed"
                  value={
                    result.data.movingAverageSpeedKmph !== null
                      ? `${Number(result.data.movingAverageSpeedKmph.toFixed(2))} km/h`
                      : "N/A"
                  }
                />
              </dl>
              {result.solution && (
                <div className="rabit-apt-math-box">
                  <KatexMath
                    latex={
                      result.solution.steps[result.solution.steps.length - 1]
                        ?.latex ?? ""
                    }
                  />
                </div>
              )}
            </Stack>
          )}
        </Stack>
      </InsetPanel>
    </div>
  )
}
