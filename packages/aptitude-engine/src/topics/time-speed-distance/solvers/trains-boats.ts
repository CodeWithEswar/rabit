import type {
  DistanceUnit,
  SolverOutcome,
  SpeedUnit,
  TimeUnit,
} from "../../../core/contracts"
import {
  absRat,
  addRat,
  divRat,
  rat,
  serializeRational,
  subRat,
  type Rational,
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

export type TrainScenarioKind =
  | "pole"
  | "platform"
  | "two-trains-opposite"
  | "two-trains-same"

export interface TrainCrossingResult {
  scenario: TrainScenarioKind
  requiredClearanceMeters: number
  relativeSpeedMps: number
  crossingSeconds: number
}

export function solveTrainCrossing(input: {
  scenario: TrainScenarioKind
  lengthA: number | string
  obstacleOrLengthB?: number | string
  lengthUnit?: DistanceUnit
  speedA: number | string
  speedB?: number | string
  speedUnit?: SpeedUnit
  initialGap?: number | string
  outputTimeUnit?: TimeUnit
}): SolverOutcome<TrainCrossingResult> {
  const lenUnit: DistanceUnit = input.lengthUnit ?? "m"
  const spdUnit: SpeedUnit = input.speedUnit ?? "kmph"
  const outTimeUnit: TimeUnit = input.outputTimeUnit ?? "s"

  const lenACheck = parseValidatedQuantity(input.lengthA, {
    label: "Train A length",
    unit: lenUnit,
    expectedDimension: "distance",
    minPositive: true,
  })
  if (!lenACheck.ok) return invalidOutcome(lenACheck.error)

  const spdACheck = parseValidatedQuantity(input.speedA, {
    label: "Train A speed",
    unit: spdUnit,
    expectedDimension: "speed",
    minPositive: input.scenario === "pole" || input.scenario === "platform",
    allowZero:
      input.scenario === "two-trains-opposite" ||
      input.scenario === "two-trains-same",
  })
  if (!spdACheck.ok) return invalidOutcome(spdACheck.error)

  const gapCheck = parseValidatedQuantity(input.initialGap ?? 0, {
    label: "Initial separation",
    unit: lenUnit,
    expectedDimension: "distance",
    allowZero: true,
  })
  if (!gapCheck.ok) return invalidOutcome(gapCheck.error)

  const lengthAM = toBaseUnit(lenACheck.value, lenUnit)
  const gapM = toBaseUnit(gapCheck.value, lenUnit)
  const vAMps = toBaseUnit(spdACheck.value, spdUnit)

  let lengthBM = rat(0n, 1n)
  if (input.scenario !== "pole") {
    const lenBCheck = parseValidatedQuantity(input.obstacleOrLengthB ?? 0, {
      label:
        input.scenario === "platform" ? "Platform length" : "Train B length",
      unit: lenUnit,
      expectedDimension: "distance",
      minPositive: true,
    })
    if (!lenBCheck.ok) return invalidOutcome(lenBCheck.error)
    lengthBM = toBaseUnit(lenBCheck.value, lenUnit)
  }

  let vBMps = rat(0n, 1n)
  if (
    input.scenario === "two-trains-opposite" ||
    input.scenario === "two-trains-same"
  ) {
    const spdBCheck = parseValidatedQuantity(input.speedB ?? 0, {
      label: "Train B speed",
      unit: spdUnit,
      expectedDimension: "speed",
      allowZero: true,
    })
    if (!spdBCheck.ok) return invalidOutcome(spdBCheck.error)
    vBMps = toBaseUnit(spdBCheck.value, spdUnit)
  }

  let relSpeedMps: Rational
  if (input.scenario === "two-trains-opposite") {
    relSpeedMps = addRat(vAMps, vBMps)
    if (relSpeedMps.n <= 0n) {
      return invalidOutcome("At least one train must have positive speed.", "no_solution")
    }
  } else if (input.scenario === "two-trains-same") {
    relSpeedMps = absRat(subRat(vAMps, vBMps))
    if (relSpeedMps.n === 0n) {
      return invalidOutcome(
        "Same-direction trains with equal speeds maintain constant separation and never overtake.",
        "no_future_meeting",
      )
    }
  } else {
    relSpeedMps = vAMps
  }

  const clearanceM = addRat(addRat(lengthAM, lengthBM), gapM)
  const timeSec = divRat(clearanceM, relSpeedMps)
  const timeOut = fromBaseUnit(timeSec, outTimeUnit)
  const answer = buildQuantityAnswer(timeOut, outTimeUnit, 4)

  const clearMNum = serializeRational(clearanceM).decimal
  const relMpsNum = serializeRational(relSpeedMps).decimal
  const secNum = serializeRational(timeSec).decimal

  return {
    status: "valid",
    message: `Complete rear-clearance crossing time = ${answer.formatted}.`,
    data: {
      scenario: input.scenario,
      requiredClearanceMeters: clearMNum,
      relativeSpeedMps: relMpsNum,
      crossingSeconds: secNum,
    },
    solution: {
      questionId: "train-crossing",
      assumptions: [
        "Completion occurs when the train's rear edge clears the obstacle/second train completely.",
      ],
      answer,
      steps: [
        {
          id: "tr-1",
          title: "Convert speeds to m/s and sum clearance length",
          explanation: `Required relative displacement for rear clearance is ${clearMNum} m at ${relMpsNum} m/s.`,
          latex: `D_{\\text{req}} = ${serializeRational(clearanceM).latex}\\text{ m},\\quad v_{\\text{rel}} = ${serializeRational(relSpeedMps).latex}\\text{ m/s}`,
          formulaId: "tsd-train-platform",
        },
        {
          id: "tr-2",
          title: "Divide total clearance distance by relative speed",
          explanation: `t = ${answer.formatted}.`,
          latex: `t = \\frac{${serializeRational(clearanceM).latex}}{${serializeRational(relSpeedMps).latex}} = ${serializeRational(timeOut).latex}\\text{ ${getUnitDefinition(outTimeUnit).symbol}}`,
          formulaId: "tsd-train-platform",
        },
      ],
    },
  }
}

export interface BoatStreamResult {
  boatSpeedKmph: number
  streamSpeedKmph: number
  downstreamSpeedKmph: number
  upstreamSpeedKmph: number | null
  downstreamTimeHours: number
  upstreamTimeHours: number | null
  roundTripHours: number | null
  upstreamPossible: boolean
}

export function solveBoatAndStream(input: {
  boatSpeed: number | string
  streamSpeed: number | string
  speedUnit?: SpeedUnit
  distance: number | string
  distanceUnit?: DistanceUnit
  direction?: "downstream" | "upstream" | "both"
  outputTimeUnit?: TimeUnit
}): SolverOutcome<BoatStreamResult> {
  const spdUnit: SpeedUnit = input.speedUnit ?? "kmph"
  const distUnit: DistanceUnit = input.distanceUnit ?? "km"
  const outTimeUnit: TimeUnit = input.outputTimeUnit ?? "h"
  const dir = input.direction ?? "both"

  const uCheck = parseValidatedQuantity(input.boatSpeed, {
    label: "Boat speed in still water",
    unit: spdUnit,
    expectedDimension: "speed",
    allowZero: true,
  })
  if (!uCheck.ok) return invalidOutcome(uCheck.error)

  const cCheck = parseValidatedQuantity(input.streamSpeed, {
    label: "Stream speed",
    unit: spdUnit,
    expectedDimension: "speed",
    allowZero: true,
  })
  if (!cCheck.ok) return invalidOutcome(cCheck.error)

  const dCheck = parseValidatedQuantity(input.distance, {
    label: "Journey distance",
    unit: distUnit,
    expectedDimension: "distance",
    allowZero: true,
  })
  if (!dCheck.ok) return invalidOutcome(dCheck.error)

  const uMps = toBaseUnit(uCheck.value, spdUnit)
  const cMps = toBaseUnit(cCheck.value, spdUnit)
  const dM = toBaseUnit(dCheck.value, distUnit)

  const downMps = addRat(uMps, cMps)
  const upMps = subRat(uMps, cMps)
  const upstreamPossible = upMps.n > 0n

  if ((dir === "upstream" || dir === "both") && !upstreamPossible) {
    const msg =
      upMps.n === 0n
        ? "Boat speed equals stream speed: net upstream ground speed is zero (cannot advance upstream)."
        : "Stream speed exceeds still-water boat speed: boat cannot travel upstream in this model."
    if (dir === "upstream") {
      return {
        status: "no_solution",
        message: msg,
        data: {
          boatSpeedKmph: serializeRational(fromBaseUnit(uMps, "kmph")).decimal,
          streamSpeedKmph: serializeRational(fromBaseUnit(cMps, "kmph")).decimal,
          downstreamSpeedKmph: serializeRational(fromBaseUnit(downMps, "kmph")).decimal,
          upstreamSpeedKmph: null,
          downstreamTimeHours:
            downMps.n > 0n
              ? serializeRational(fromBaseUnit(divRat(dM, downMps), "h")).decimal
              : 0,
          upstreamTimeHours: null,
          roundTripHours: null,
          upstreamPossible: false,
        },
      }
    }
  }

  if (dir === "downstream" && downMps.n <= 0n) {
    return invalidOutcome("Downstream speed must be greater than zero.", "no_solution")
  }

  const tDownSec = downMps.n > 0n ? divRat(dM, downMps) : rat(0n, 1n)
  const tUpSec = upstreamPossible ? divRat(dM, upMps) : null

  const primarySec =
    dir === "downstream"
      ? tDownSec
      : dir === "upstream"
        ? tUpSec!
        : tUpSec
          ? addRat(tDownSec, tUpSec)
          : tDownSec

  const primaryOut = fromBaseUnit(primarySec, outTimeUnit)
  const answer = buildQuantityAnswer(primaryOut, outTimeUnit, 4)

  const downSpdKmph = serializeRational(fromBaseUnit(downMps, "kmph")).decimal
  const upSpdKmph = upstreamPossible
    ? serializeRational(fromBaseUnit(upMps, "kmph")).decimal
    : null
  const downHrs = serializeRational(fromBaseUnit(tDownSec, "h")).decimal
  const upHrs = tUpSec
    ? serializeRational(fromBaseUnit(tUpSec, "h")).decimal
    : null

  answer.alternateDisplays = [
    ...(answer.alternateDisplays ?? []),
    { label: "Downstream speed", unit: "kmph", text: `${downSpdKmph} km/h` },
    ...(upSpdKmph !== null
      ? [{ label: "Upstream speed", unit: "kmph" as const, text: `${upSpdKmph} km/h` }]
      : []),
    { label: "Downstream time", unit: "h", text: `${downHrs} h` },
    ...(upHrs !== null
      ? [{ label: "Upstream time", unit: "h" as const, text: `${upHrs} h` }]
      : []),
  ]

  return {
    status: "valid",
    message:
      dir === "both" && !upstreamPossible
        ? `Downstream time = ${downHrs} h; upstream travel impossible because u <= c.`
        : `Result = ${answer.formatted}.`,
    data: {
      boatSpeedKmph: serializeRational(fromBaseUnit(uMps, "kmph")).decimal,
      streamSpeedKmph: serializeRational(fromBaseUnit(cMps, "kmph")).decimal,
      downstreamSpeedKmph: downSpdKmph,
      upstreamSpeedKmph: upSpdKmph,
      downstreamTimeHours: downHrs,
      upstreamTimeHours: upHrs,
      roundTripHours: upHrs !== null ? downHrs + upHrs : null,
      upstreamPossible,
    },
    solution: {
      questionId: "boat-stream",
      assumptions: [
        "Stream flows uniformly; downstream = u + c, upstream = u - c.",
      ],
      answer,
      steps: [
        {
          id: "bs-1",
          title: "Compute effective ground speeds",
          explanation: `Downstream speed = ${downSpdKmph} km/h; ${upstreamPossible ? `Upstream speed = ${upSpdKmph} km/h` : "Upstream speed <= 0 (blocked)"}.`,
          latex: `v_{\\text{down}} = u + c = ${downSpdKmph}\\text{ km/h}`,
          formulaId: "tsd-boat-stream",
        },
        {
          id: "bs-2",
          title: "Divide distance by directional ground speeds",
          explanation: `Downstream = ${downHrs} h${upHrs !== null ? `, Upstream = ${upHrs} h` : ""}.`,
          latex: `t = \\frac{d}{v_{\\text{eff}}} = ${serializeRational(primaryOut).latex}\\text{ ${getUnitDefinition(outTimeUnit).symbol}}`,
          formulaId: "tsd-boat-stream",
        },
      ],
    },
  }
}
