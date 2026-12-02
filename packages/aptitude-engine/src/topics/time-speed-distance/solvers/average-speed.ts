import type {
  DistanceUnit,
  SolverOutcome,
  SpeedUnit,
  TimeUnit,
} from "../../../core/contracts"
import {
  addRat,
  divRat,
  formatRationalExactString,
  mulRat,
  rat,
  RAT_ZERO,
  serializeRational,
} from "../../../core/rational"
import {
  buildQuantityAnswer,
  fromBaseUnit,
  getUnitDefinition,
  toBaseUnit,
} from "../../../core/units"
import {
  invalidOutcome,
  parseValidatedQuantity,
} from "../../../core/validation"

export interface JourneySegmentInput {
  id: string
  kind: "travel" | "rest"
  distance?: number | string
  distanceUnit?: DistanceUnit
  speed?: number | string
  speedUnit?: SpeedUnit
  restDuration?: number | string
  restDurationUnit?: TimeUnit
}

export interface JourneySegmentCalculated {
  id: string
  kind: "travel" | "rest"
  distanceMeters: number
  speedMps: number
  durationSeconds: number
  distanceLabel: string
  durationLabel: string
}

export interface JourneySegmentsSummary {
  segments: readonly JourneySegmentCalculated[]
  totalDistanceKm: number
  movingTimeHours: number
  stoppedTimeHours: number
  totalElapsedTimeHours: number
  overallAverageSpeedKmph: number
  movingAverageSpeedKmph: number | null
}

export function solveEqualDistanceAverage(input: {
  speedA: number | string
  speedB: number | string
  speedUnit?: SpeedUnit
}): SolverOutcome<{ averageSpeed: number }> {
  const unit: SpeedUnit = input.speedUnit ?? "kmph"
  const aCheck = parseValidatedQuantity(input.speedA, {
    label: "First speed",
    unit,
    expectedDimension: "speed",
    minPositive: true,
  })
  if (!aCheck.ok) return invalidOutcome(aCheck.error)
  const bCheck = parseValidatedQuantity(input.speedB, {
    label: "Second speed",
    unit,
    expectedDimension: "speed",
    minPositive: true,
  })
  if (!bCheck.ok) return invalidOutcome(bCheck.error)

  const a = aCheck.value
  const b = bCheck.value
  const avg = divRat(mulRat(rat(2n, 1n), mulRat(a, b)), addRat(a, b))
  const answer = buildQuantityAnswer(avg, unit, 4)

  return {
    status: "valid",
    message: `Equal-distance average speed = ${answer.formatted}`,
    data: { averageSpeed: answer.value.decimal },
    solution: {
      questionId: "equal-distance-avg",
      assumptions: [
        "Both segments cover equal positive distance with zero stop duration.",
      ],
      answer,
      steps: [
        {
          id: "step-hm",
          title: "Apply harmonic mean 2ab / (a + b)",
          explanation: `Substitute a = ${formatRationalExactString(a)} and b = ${formatRationalExactString(b)}.`,
          latex: `v_{\\text{avg}} = \\frac{2 \\times ${serializeRational(a).latex} \\times ${serializeRational(b).latex}}{${serializeRational(a).latex} + ${serializeRational(b).latex}} = ${serializeRational(avg).latex}\\text{ ${getUnitDefinition(unit).symbol}}`,
          formulaId: "tsd-equal-distance-avg",
        },
      ],
    },
  }
}

export function solveEqualTimeAverage(input: {
  speedA: number | string
  speedB: number | string
  speedUnit?: SpeedUnit
}): SolverOutcome<{ averageSpeed: number }> {
  const unit: SpeedUnit = input.speedUnit ?? "kmph"
  const aCheck = parseValidatedQuantity(input.speedA, {
    label: "First speed",
    unit,
    expectedDimension: "speed",
    allowZero: true,
  })
  if (!aCheck.ok) return invalidOutcome(aCheck.error)
  const bCheck = parseValidatedQuantity(input.speedB, {
    label: "Second speed",
    unit,
    expectedDimension: "speed",
    allowZero: true,
  })
  if (!bCheck.ok) return invalidOutcome(bCheck.error)

  const a = aCheck.value
  const b = bCheck.value
  const avg = divRat(addRat(a, b), rat(2n, 1n))
  const answer = buildQuantityAnswer(avg, unit, 4)

  return {
    status: "valid",
    message: `Equal-time average speed = ${answer.formatted}`,
    data: { averageSpeed: answer.value.decimal },
    solution: {
      questionId: "equal-time-avg",
      assumptions: ["Both segments last identical positive elapsed time."],
      answer,
      steps: [
        {
          id: "step-am",
          title: "Apply equal-time mean (a + b) / 2",
          explanation: `For identical durations t, time cancels and speed averages linearly.`,
          latex: `v_{\\text{avg}} = \\frac{${serializeRational(a).latex} + ${serializeRational(b).latex}}{2} = ${serializeRational(avg).latex}\\text{ ${getUnitDefinition(unit).symbol}}`,
          formulaId: "tsd-equal-time-avg",
        },
      ],
    },
  }
}

export function solveJourneySegments(
  segments: readonly JourneySegmentInput[],
  outputSpeedUnit: SpeedUnit = "kmph",
): SolverOutcome<JourneySegmentsSummary> {
  if (segments.length === 0) {
    return invalidOutcome("Add at least one travel or rest segment.")
  }

  let totalDistanceMeters = RAT_ZERO
  let movingTimeSeconds = RAT_ZERO
  let stoppedTimeSeconds = RAT_ZERO
  const computed: JourneySegmentCalculated[] = []

  for (let i = 0; i < segments.length; i += 1) {
    const seg = segments[i]!
    const labelIdx = i + 1

    if (seg.kind === "rest") {
      const restUnit: TimeUnit = seg.restDurationUnit ?? "min"
      const restCheck = parseValidatedQuantity(seg.restDuration ?? 0, {
        label: `Segment ${labelIdx} rest duration`,
        unit: restUnit,
        expectedDimension: "time",
        allowZero: true,
      })
      if (!restCheck.ok) return invalidOutcome(restCheck.error)
      const sec = toBaseUnit(restCheck.value, restUnit)
      stoppedTimeSeconds = addRat(stoppedTimeSeconds, sec)
      computed.push({
        id: seg.id,
        kind: "rest",
        distanceMeters: 0,
        speedMps: 0,
        durationSeconds: serializeRational(sec).decimal,
        distanceLabel: "0 km",
        durationLabel: buildQuantityAnswer(restCheck.value, restUnit, 2).formatted,
      })
      continue
    }

    const dUnit: DistanceUnit = seg.distanceUnit ?? "km"
    const sUnit: SpeedUnit = seg.speedUnit ?? "kmph"
    const dCheck = parseValidatedQuantity(seg.distance ?? "", {
      label: `Segment ${labelIdx} distance`,
      unit: dUnit,
      expectedDimension: "distance",
      allowZero: true,
    })
    if (!dCheck.ok) return invalidOutcome(dCheck.error)

    const sCheck = parseValidatedQuantity(seg.speed ?? "", {
      label: `Segment ${labelIdx} speed`,
      unit: sUnit,
      expectedDimension: "speed",
      minPositive: true,
    })
    if (!sCheck.ok) return invalidOutcome(sCheck.error)

    const dMeters = toBaseUnit(dCheck.value, dUnit)
    const vMps = toBaseUnit(sCheck.value, sUnit)
    const durationSec = divRat(dMeters, vMps)

    totalDistanceMeters = addRat(totalDistanceMeters, dMeters)
    movingTimeSeconds = addRat(movingTimeSeconds, durationSec)

    const durInHours = fromBaseUnit(durationSec, "h")
    computed.push({
      id: seg.id,
      kind: "travel",
      distanceMeters: serializeRational(dMeters).decimal,
      speedMps: serializeRational(vMps).decimal,
      durationSeconds: serializeRational(durationSec).decimal,
      distanceLabel: buildQuantityAnswer(dCheck.value, dUnit, 2).formatted,
      durationLabel: buildQuantityAnswer(durInHours, "h", 3).formatted,
    })
  }

  const totalElapsedSec = addRat(movingTimeSeconds, stoppedTimeSeconds)
  if (totalElapsedSec.n <= 0n) {
    return invalidOutcome(
      "Total elapsed time across segments must be greater than zero.",
    )
  }

  const overallBaseMps = divRat(totalDistanceMeters, totalElapsedSec)
  const overallOut = fromBaseUnit(overallBaseMps, outputSpeedUnit)
  const answer = buildQuantityAnswer(overallOut, outputSpeedUnit, 4)

  const movingOut =
    movingTimeSeconds.n > 0n
      ? fromBaseUnit(divRat(totalDistanceMeters, movingTimeSeconds), outputSpeedUnit)
      : null

  if (movingOut) {
    const mvAns = buildQuantityAnswer(movingOut, outputSpeedUnit, 4)
    answer.alternateDisplays = [
      ...(answer.alternateDisplays ?? []),
      {
        label: "Moving average speed",
        unit: outputSpeedUnit,
        text: mvAns.formatted,
      },
    ]
  }

  const totalDistKm = serializeRational(fromBaseUnit(totalDistanceMeters, "km")).decimal
  const movingH = serializeRational(fromBaseUnit(movingTimeSeconds, "h")).decimal
  const stoppedH = serializeRational(fromBaseUnit(stoppedTimeSeconds, "h")).decimal
  const totalH = serializeRational(fromBaseUnit(totalElapsedSec, "h")).decimal

  return {
    status: "valid",
    message: `Overall average speed = ${answer.formatted}`,
    data: {
      segments: computed,
      totalDistanceKm: totalDistKm,
      movingTimeHours: movingH,
      stoppedTimeHours: stoppedH,
      totalElapsedTimeHours: totalH,
      overallAverageSpeedKmph: serializeRational(
        fromBaseUnit(overallBaseMps, "kmph"),
      ).decimal,
      movingAverageSpeedKmph:
        movingTimeSeconds.n > 0n
          ? serializeRational(
              fromBaseUnit(divRat(totalDistanceMeters, movingTimeSeconds), "kmph"),
            ).decimal
          : null,
    },
    solution: {
      questionId: "journey-segments",
      assumptions: ["Overall average speed divides total distance by moving + stopped time."],
      answer,
      steps: [
        {
          id: "seg-sum-d",
          title: "Sum distances across segments",
          explanation: `Total distance = ${totalDistKm} km.`,
          latex: `\\sum d_i = ${serializeRational(fromBaseUnit(totalDistanceMeters, "km")).latex}\\text{ km}`,
          formulaId: "tsd-average-speed",
        },
        {
          id: "seg-sum-t",
          title: "Sum moving and rest durations",
          explanation: `Moving time = ${movingH} h, Stopped time = ${stoppedH} h, Total elapsed = ${totalH} h.`,
          latex: `\\sum t_i = ${serializeRational(fromBaseUnit(totalElapsedSec, "h")).latex}\\text{ h}`,
          formulaId: "tsd-average-speed",
        },
        {
          id: "seg-avg",
          title: "Divide total distance by total elapsed time",
          explanation: `Overall average speed = ${answer.formatted}.`,
          latex: `v_{\\text{avg}} = \\frac{\\sum d_i}{\\sum t_i} = ${serializeRational(overallOut).latex}\\text{ ${getUnitDefinition(outputSpeedUnit).symbol}}`,
          formulaId: "tsd-average-speed",
        },
      ],
    },
  }
}
