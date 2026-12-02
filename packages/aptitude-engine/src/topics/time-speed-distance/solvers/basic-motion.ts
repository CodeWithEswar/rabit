import type {
  DistanceUnit,
  SolverOutcome,
  SpeedUnit,
  TimeUnit,
} from "../../../core/contracts"
import {
  addRat,
  divRat,
  formatRationalDecimal,
  formatRationalExactString,
  mulRat,
  rat,
  serializeRational,
  subRat,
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

export interface BasicMotionResult {
  distanceMeters: number
  speedMps: number
  timeSeconds: number
}

export function solveBasicMotion(input: {
  solveFor: "distance" | "speed" | "time"
  distance?: number | string
  distanceUnit?: DistanceUnit
  speed?: number | string
  speedUnit?: SpeedUnit
  time?: number | string
  timeUnit?: TimeUnit
}): SolverOutcome<BasicMotionResult> {
  const distUnit: DistanceUnit = input.distanceUnit ?? "km"
  const spdUnit: SpeedUnit = input.speedUnit ?? "kmph"
  const tUnit: TimeUnit = input.timeUnit ?? "h"

  if (input.solveFor === "distance") {
    if (input.speed === undefined || input.time === undefined) {
      return invalidOutcome("Provide both speed and time to calculate distance.")
    }
    const vCheck = parseValidatedQuantity(input.speed, {
      label: "Speed",
      unit: spdUnit,
      expectedDimension: "speed",
      allowZero: true,
    })
    if (!vCheck.ok) return invalidOutcome(vCheck.error)
    const tCheck = parseValidatedQuantity(input.time, {
      label: "Time",
      unit: tUnit,
      expectedDimension: "time",
      allowZero: true,
    })
    if (!tCheck.ok) return invalidOutcome(tCheck.error)

    const vBase = toBaseUnit(vCheck.value, spdUnit)
    const tBase = toBaseUnit(tCheck.value, tUnit)
    const dBase = mulRat(vBase, tBase)
    const dOut = fromBaseUnit(dBase, distUnit)
    const answer = buildQuantityAnswer(dOut, distUnit, 4)

    return {
      status: "valid",
      message: `Distance = ${answer.formatted}`,
      data: {
        distanceMeters: serializeRational(dBase).decimal,
        speedMps: serializeRational(vBase).decimal,
        timeSeconds: serializeRational(tBase).decimal,
      },
      solution: {
        questionId: "calc-distance",
        assumptions: ["Speed remains constant across the elapsed duration."],
        answer,
        steps: [
          {
            id: "step-norm",
            title: "Normalize speed & time to SI base units",
            explanation: `Convert ${formatRationalExactString(vCheck.value)} ${getUnitDefinition(spdUnit).symbol} and ${formatRationalExactString(tCheck.value)} ${getUnitDefinition(tUnit).symbol} to m/s and s.`,
            latex: `v = ${serializeRational(vBase).latex}\\text{ m/s},\\quad t = ${serializeRational(tBase).latex}\\text{ s}`,
            formulaId: "tsd-distance",
          },
          {
            id: "step-mul",
            title: "Apply d = v × t",
            explanation: "Multiply base speed by base elapsed time, then convert into target unit.",
            latex: `d = ${serializeRational(vBase).latex} \\times ${serializeRational(tBase).latex} = ${serializeRational(dBase).latex}\\text{ m} = ${serializeRational(dOut).latex}\\text{ ${getUnitDefinition(distUnit).symbol}}`,
            formulaId: "tsd-distance",
          },
        ],
      },
    }
  }

  if (input.solveFor === "speed") {
    if (input.distance === undefined || input.time === undefined) {
      return invalidOutcome("Provide both distance and time to calculate speed.")
    }
    const dCheck = parseValidatedQuantity(input.distance, {
      label: "Distance",
      unit: distUnit,
      expectedDimension: "distance",
      allowZero: true,
    })
    if (!dCheck.ok) return invalidOutcome(dCheck.error)
    const tCheck = parseValidatedQuantity(input.time, {
      label: "Time",
      unit: tUnit,
      expectedDimension: "time",
      minPositive: true,
    })
    if (!tCheck.ok) return invalidOutcome(tCheck.error)

    const dBase = toBaseUnit(dCheck.value, distUnit)
    const tBase = toBaseUnit(tCheck.value, tUnit)
    const vBase = divRat(dBase, tBase)
    const vOut = fromBaseUnit(vBase, spdUnit)
    const answer = buildQuantityAnswer(vOut, spdUnit, 4)

    return {
      status: "valid",
      message: `Speed = ${answer.formatted}`,
      data: {
        distanceMeters: serializeRational(dBase).decimal,
        speedMps: serializeRational(vBase).decimal,
        timeSeconds: serializeRational(tBase).decimal,
      },
      solution: {
        questionId: "calc-speed",
        assumptions: ["Duration is strictly positive."],
        answer,
        steps: [
          {
            id: "step-norm",
            title: "Normalize distance & time",
            explanation: `Convert distance and duration to metres and seconds.`,
            latex: `d = ${serializeRational(dBase).latex}\\text{ m},\\quad t = ${serializeRational(tBase).latex}\\text{ s}`,
            formulaId: "tsd-speed",
          },
          {
            id: "step-div",
            title: "Apply v = d / t",
            explanation: `Divide distance by time and express in ${getUnitDefinition(spdUnit).symbol}.`,
            latex: `v = \\frac{${serializeRational(dBase).latex}}{${serializeRational(tBase).latex}} = ${serializeRational(vBase).latex}\\text{ m/s} = ${serializeRational(vOut).latex}\\text{ ${getUnitDefinition(spdUnit).symbol}}`,
            formulaId: "tsd-speed",
          },
        ],
      },
    }
  }

  // solveFor === "time"
  if (input.distance === undefined || input.speed === undefined) {
    return invalidOutcome("Provide both distance and speed to calculate time.")
  }
  const dCheck = parseValidatedQuantity(input.distance, {
    label: "Distance",
    unit: distUnit,
    expectedDimension: "distance",
    allowZero: true,
  })
  if (!dCheck.ok) return invalidOutcome(dCheck.error)
  const vCheck = parseValidatedQuantity(input.speed, {
    label: "Speed",
    unit: spdUnit,
    expectedDimension: "speed",
    minPositive: true,
  })
  if (!vCheck.ok) return invalidOutcome(vCheck.error)

  const dBase = toBaseUnit(dCheck.value, distUnit)
  const vBase = toBaseUnit(vCheck.value, spdUnit)
  const tBase = divRat(dBase, vBase)
  const tOut = fromBaseUnit(tBase, tUnit)
  const answer = buildQuantityAnswer(tOut, tUnit, 4)

  return {
    status: "valid",
    message: `Time = ${answer.formatted}`,
    data: {
      distanceMeters: serializeRational(dBase).decimal,
      speedMps: serializeRational(vBase).decimal,
      timeSeconds: serializeRational(tBase).decimal,
    },
    solution: {
      questionId: "calc-time",
      assumptions: ["Speed is strictly positive."],
      answer,
      steps: [
        {
          id: "step-norm",
          title: "Normalize distance & speed",
          explanation: "Convert distance to metres and speed to m/s.",
          latex: `d = ${serializeRational(dBase).latex}\\text{ m},\\quad v = ${serializeRational(vBase).latex}\\text{ m/s}`,
          formulaId: "tsd-time",
        },
        {
          id: "step-div",
          title: "Apply t = d / v",
          explanation: `Divide distance by speed and express in ${getUnitDefinition(tUnit).symbol}.`,
          latex: `t = \\frac{${serializeRational(dBase).latex}}{${serializeRational(vBase).latex}} = ${serializeRational(tBase).latex}\\text{ s} = ${serializeRational(tOut).latex}\\text{ ${getUnitDefinition(tUnit).symbol}}`,
          formulaId: "tsd-time",
        },
      ],
    },
  }
}

export interface SpeedChangeRatioResult {
  originalSpeed: number
  newSpeed: number
  speedChangePercent: number
  timeChangePercent: number
  direction: "reduction" | "increase" | "unchanged"
}

export function solveSpeedTimeRatioChange(input: {
  originalSpeed: number | string
  newSpeed: number | string
  speedUnit?: SpeedUnit
}): SolverOutcome<SpeedChangeRatioResult> {
  const unit: SpeedUnit = input.speedUnit ?? "kmph"
  const uCheck = parseValidatedQuantity(input.originalSpeed, {
    label: "Original speed",
    unit,
    expectedDimension: "speed",
    minPositive: true,
  })
  if (!uCheck.ok) return invalidOutcome(uCheck.error)
  const vCheck = parseValidatedQuantity(input.newSpeed, {
    label: "New speed",
    unit,
    expectedDimension: "speed",
    minPositive: true,
  })
  if (!vCheck.ok) return invalidOutcome(vCheck.error)

  const u = uCheck.value
  const v = vCheck.value
  const speedRatioDiff = divRat(subRat(v, u), u)
  const speedPct = mulRat(speedRatioDiff, rat(100n, 1n))
  // Fixed distance D: t_new / t_old = u / v, so change ratio = (u - v)/v
  const timeChangeRatio = divRat(subRat(u, v), v)
  const timeChangeAbsPct = mulRat(
    timeChangeRatio.n < 0n ? subRat(rat(0n, 1n), timeChangeRatio) : timeChangeRatio,
    rat(100n, 1n),
  )

  const direction: SpeedChangeRatioResult["direction"] =
    v.n * u.d > u.n * v.d
      ? "reduction"
      : v.n * u.d < u.n * v.d
        ? "increase"
        : "unchanged"

  const answer = buildQuantityAnswer(timeChangeAbsPct, "percent", 4)
  const spdPctNum = serializeRational(speedPct).decimal

  return {
    status: "valid",
    message:
      direction === "unchanged"
        ? "No change in speed or travel time."
        : `Time ${direction} is ${answer.formatted}.`,
    data: {
      originalSpeed: serializeRational(u).decimal,
      newSpeed: serializeRational(v).decimal,
      speedChangePercent: spdPctNum,
      timeChangePercent: answer.value.decimal,
      direction,
    },
    solution: {
      questionId: "ratio-change",
      assumptions: ["Distance remains fixed and strictly positive across both speeds."],
      answer,
      steps: [
        {
          id: "step-pct",
          title: "Percentage speed change",
          explanation: `Speed changes from ${formatRationalExactString(u)} to ${formatRationalExactString(v)} (${formatRationalDecimal(speedPct, 2).text}%).`,
          latex: `\\Delta v_{\\%} = \\frac{v - u}{u}\\times 100 = ${serializeRational(speedPct).latex}\\%`,
          formulaId: "tsd-ratio-inverse",
        },
        {
          id: "step-inv",
          title: "Invert ratio for fixed distance",
          explanation: `Over fixed distance, t_new / t_old = u / v = ${formatRationalExactString(divRat(u, v))}.`,
          latex: `\\left|\\frac{t_{\\text{new}} - t_{\\text{old}}}{t_{\\text{old}}}\\right| \\times 100 = ${serializeRational(timeChangeAbsPct).latex}\\%`,
          formulaId: "tsd-ratio-inverse",
        },
      ],
    },
  }
}

export interface EarlyLateArrivalResult {
  distanceKm: number
  scheduledHours: number
}

export function solveEarlyLateArrival(input: {
  slowSpeed: number | string
  fastSpeed: number | string
  speedUnit?: SpeedUnit
  lateDuration: number | string
  earlyDuration: number | string
  durationUnit?: TimeUnit
  outputDistanceUnit?: DistanceUnit
}): SolverOutcome<EarlyLateArrivalResult> {
  const spdUnit: SpeedUnit = input.speedUnit ?? "kmph"
  const durUnit: TimeUnit = input.durationUnit ?? "min"
  const distUnit: DistanceUnit = input.outputDistanceUnit ?? "km"

  const uCheck = parseValidatedQuantity(input.slowSpeed, {
    label: "Slower speed",
    unit: spdUnit,
    expectedDimension: "speed",
    minPositive: true,
  })
  if (!uCheck.ok) return invalidOutcome(uCheck.error)
  const vCheck = parseValidatedQuantity(input.fastSpeed, {
    label: "Faster speed",
    unit: spdUnit,
    expectedDimension: "speed",
    minPositive: true,
  })
  if (!vCheck.ok) return invalidOutcome(vCheck.error)

  const aCheck = parseValidatedQuantity(input.lateDuration, {
    label: "Late duration",
    unit: durUnit,
    expectedDimension: "time",
    allowZero: true,
  })
  if (!aCheck.ok) return invalidOutcome(aCheck.error)
  const bCheck = parseValidatedQuantity(input.earlyDuration, {
    label: "Early duration",
    unit: durUnit,
    expectedDimension: "time",
    allowZero: true,
  })
  if (!bCheck.ok) return invalidOutcome(bCheck.error)

  const uBase = toBaseUnit(uCheck.value, spdUnit)
  const vBase = toBaseUnit(vCheck.value, spdUnit)
  if (vBase.n * uBase.d <= uBase.n * vBase.d) {
    return invalidOutcome(
      "Faster speed must exceed slower speed to solve the early/late arrival difference.",
      "no_solution",
    )
  }

  const aBase = toBaseUnit(aCheck.value, durUnit)
  const bBase = toBaseUnit(bCheck.value, durUnit)
  const gapSec = addRat(aBase, bBase)
  if (gapSec.n === 0n) {
    return invalidOutcome("At least one arrival offset (late or early) must be positive.")
  }

  // D = (a + b) * u * v / (v - u) in metres
  const distMeters = divRat(mulRat(gapSec, mulRat(uBase, vBase)), subRat(vBase, uBase))
  const scheduledSec = subRat(divRat(distMeters, uBase), aBase)
  if (scheduledSec.n <= 0n) {
    return invalidOutcome(
      "Late duration exceeds actual slower travel time; scheduled time T would be non-positive.",
      "no_solution",
    )
  }

  const distOut = fromBaseUnit(distMeters, distUnit)
  const schedHrs = fromBaseUnit(scheduledSec, "h")
  const answer = buildQuantityAnswer(distOut, distUnit, 4)
  const schedAns = buildQuantityAnswer(schedHrs, "h", 4)
  answer.alternateDisplays = [
    ...(answer.alternateDisplays ?? []),
    { label: "Scheduled duration", unit: "h", text: schedAns.formatted },
  ]

  return {
    status: "valid",
    message: `Distance = ${answer.formatted}, Scheduled duration = ${schedAns.formatted}`,
    data: {
      distanceKm: serializeRational(fromBaseUnit(distMeters, "km")).decimal,
      scheduledHours: schedAns.value.decimal,
    },
    solution: {
      questionId: "early-late",
      assumptions: ["Route distance and target scheduled time T remain fixed across both trips."],
      answer,
      steps: [
        {
          id: "step-diff",
          title: "Convert arrival offsets & apply D = (a+b)uv/(v-u)",
          explanation: `Total time gap a + b = ${formatRationalExactString(fromBaseUnit(gapSec, "h"))} h.`,
          latex: `D = \\frac{(a + b) u v}{v - u} = ${serializeRational(distOut).latex}\\text{ ${getUnitDefinition(distUnit).symbol}}`,
          formulaId: "tsd-early-late-distance",
        },
        {
          id: "step-sched",
          title: "Recover scheduled duration T",
          explanation: `T = D/u - a = ${schedAns.formatted}.`,
          latex: `T = \\frac{D}{u} - a = ${serializeRational(schedHrs).latex}\\text{ h}`,
          formulaId: "tsd-early-late-distance",
        },
      ],
    },
  }
}
