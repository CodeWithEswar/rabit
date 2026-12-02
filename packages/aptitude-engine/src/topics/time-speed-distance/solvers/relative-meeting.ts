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
  mulRat,
  negRat,
  RAT_ZERO,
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

export type RelativeScenarioKind =
  | "toward"
  | "away"
  | "pursuit"
  | "equal-speed"
  | "delayed-start"

export interface RelativeMotionResult {
  scenario: RelativeScenarioKind
  signedVelocityAMps: number
  signedVelocityBMps: number
  relativeSpeedKmph: number
  meetingExists: boolean
  meetingTimeHours: number | null
  meetingPositionKm: number | null
  distanceAKm: number | null
  distanceBKm: number | null
  initialLeadKm: number
}

export function solveRelativeMotion(input: {
  scenario: RelativeScenarioKind
  speedA: number | string
  speedB: number | string
  speedUnit?: SpeedUnit
  separation: number | string
  distanceUnit?: DistanceUnit
  delayBHours?: number | string
  delayUnit?: TimeUnit
  outputTimeUnit?: TimeUnit
}): SolverOutcome<RelativeMotionResult> {
  const spdUnit: SpeedUnit = input.speedUnit ?? "kmph"
  const distUnit: DistanceUnit = input.distanceUnit ?? "km"
  const delayUnit: TimeUnit = input.delayUnit ?? "h"
  const outTimeUnit: TimeUnit = input.outputTimeUnit ?? "h"

  const sACheck = parseValidatedQuantity(input.speedA, {
    label: "Object A speed",
    unit: spdUnit,
    expectedDimension: "speed",
    allowZero: true,
  })
  if (!sACheck.ok) return invalidOutcome(sACheck.error)

  const sBCheck = parseValidatedQuantity(input.speedB, {
    label: "Object B speed",
    unit: spdUnit,
    expectedDimension: "speed",
    allowZero: true,
  })
  if (!sBCheck.ok) return invalidOutcome(sBCheck.error)

  const sepCheck = parseValidatedQuantity(input.separation, {
    label: "Initial separation",
    unit: distUnit,
    expectedDimension: "distance",
    allowZero: true,
  })
  if (!sepCheck.ok) return invalidOutcome(sepCheck.error)

  const delayCheck = parseValidatedQuantity(input.delayBHours ?? 0, {
    label: "Start delay",
    unit: delayUnit,
    expectedDimension: "time",
    allowZero: true,
  })
  if (!delayCheck.ok) return invalidOutcome(delayCheck.error)

  const magA = toBaseUnit(sACheck.value, spdUnit)
  const magB = toBaseUnit(sBCheck.value, spdUnit)
  const sepBase = toBaseUnit(sepCheck.value, distUnit)
  const delaySec = toBaseUnit(delayCheck.value, delayUnit)

  let vA: Rational = magA
  let vB: Rational = magB
  const xA0: Rational = RAT_ZERO
  let xB0: Rational = sepBase

  if (input.scenario === "toward") {
    vA = magA
    vB = negRat(magB)
  } else if (input.scenario === "away") {
    vA = negRat(magA)
    vB = magB
  } else if (input.scenario === "pursuit") {
    vA = magA
    vB = magB
  } else if (input.scenario === "equal-speed") {
    vA = magA
    vB = magA
  } else if (input.scenario === "delayed-start") {
    // Object A departs at t=0 from x=0; Object B pursues starting at t=delay from x=0 (or -sep)
    vA = magA
    vB = magB
    xB0 = RAT_ZERO
  }

  // Handle delayed start with piecewise position at t = delaySec
  if (input.scenario === "delayed-start") {
    const aPosAtDelay = addRat(sepBase, mulRat(vA, delaySec))
    const relV = subRat(vB, vA) // positive when pursuer B catches A
    const relSpeedKmph = serializeRational(fromBaseUnit(absRat(relV), "kmph")).decimal

    if (aPosAtDelay.n === 0n && delaySec.n === 0n) {
      const zeroAns = buildQuantityAnswer(RAT_ZERO, outTimeUnit, 4)
      return {
        status: "valid",
        message: "Both objects are already coincident at t = 0.",
        data: {
          scenario: input.scenario,
          signedVelocityAMps: serializeRational(vA).decimal,
          signedVelocityBMps: serializeRational(vB).decimal,
          relativeSpeedKmph: relSpeedKmph,
          meetingExists: true,
          meetingTimeHours: 0,
          meetingPositionKm: 0,
          distanceAKm: 0,
          distanceBKm: 0,
          initialLeadKm: 0,
        },
        solution: {
          questionId: "rel-delayed-coincident",
          assumptions: ["Delayed start modeled with piecewise trajectory."],
          answer: zeroAns,
          steps: [],
        },
      }
    }

    if (relV.n <= 0n) {
      return {
        status: "no_future_meeting",
        message:
          "Pursuer speed does not exceed earlier traveler's speed — no future catch-up occurs.",
        data: {
          scenario: input.scenario,
          signedVelocityAMps: serializeRational(vA).decimal,
          signedVelocityBMps: serializeRational(vB).decimal,
          relativeSpeedKmph: relSpeedKmph,
          meetingExists: false,
          meetingTimeHours: null,
          meetingPositionKm: null,
          distanceAKm: null,
          distanceBKm: null,
          initialLeadKm: serializeRational(fromBaseUnit(aPosAtDelay, "km")).decimal,
        },
      }
    }

    const catchUpAfterStartSec = divRat(aPosAtDelay, relV)
    const totalTimeSec = addRat(delaySec, catchUpAfterStartSec)
    const meetPosM = mulRat(vB, catchUpAfterStartSec)
    const afterStartOut = fromBaseUnit(catchUpAfterStartSec, outTimeUnit)
    const totalOut = fromBaseUnit(totalTimeSec, outTimeUnit)
    const meetPosKm = fromBaseUnit(meetPosM, "km")
    const leadKm = fromBaseUnit(aPosAtDelay, "km")
    const answer = buildQuantityAnswer(afterStartOut, outTimeUnit, 4)
    answer.alternateDisplays = [
      ...(answer.alternateDisplays ?? []),
      {
        label: "Meeting distance from start",
        unit: "km",
        text: buildQuantityAnswer(meetPosKm, "km", 4).formatted,
      },
      {
        label: "Total elapsed time since A departed",
        unit: outTimeUnit,
        text: buildQuantityAnswer(totalOut, outTimeUnit, 4).formatted,
      },
    ]

    return {
      status: "valid",
      message: `Catch-up occurs ${answer.formatted} after B starts (at ${buildQuantityAnswer(meetPosKm, "km", 2).formatted}).`,
      data: {
        scenario: input.scenario,
        signedVelocityAMps: serializeRational(vA).decimal,
        signedVelocityBMps: serializeRational(vB).decimal,
        relativeSpeedKmph: relSpeedKmph,
        meetingExists: true,
        meetingTimeHours: serializeRational(fromBaseUnit(catchUpAfterStartSec, "h")).decimal,
        meetingPositionKm: serializeRational(meetPosKm).decimal,
        distanceAKm: serializeRational(meetPosKm).decimal,
        distanceBKm: serializeRational(meetPosKm).decimal,
        initialLeadKm: serializeRational(leadKm).decimal,
      },
      solution: {
        questionId: "rel-delayed-catchup",
        assumptions: [
          "During the delay interval, only Object A moves; Object B stays stationary until its departure.",
        ],
        answer,
        steps: [
          {
            id: "del-1",
            title: "Compute Object A head start when Object B departs",
            explanation: `During the ${buildQuantityAnswer(fromBaseUnit(delaySec, "h"), "h", 3).formatted} delay, Object A builds a lead of ${buildQuantityAnswer(leadKm, "km", 3).formatted}.`,
            latex: `x_A(t_{\\text{delay}}) = ${serializeRational(leadKm).latex}\\text{ km}`,
            formulaId: "tsd-meeting-time",
          },
          {
            id: "del-2",
            title: "Divide head-start gap by catch-up relative speed",
            explanation: `B closes the gap at ${relSpeedKmph} km/h in ${answer.formatted}, meeting at ${buildQuantityAnswer(meetPosKm, "km", 3).formatted}.`,
            latex: `t_{\\text{catch}} = \\frac{${serializeRational(leadKm).latex}}{${relSpeedKmph}} = ${serializeRational(afterStartOut).latex}\\text{ ${getUnitDefinition(outTimeUnit).symbol}}`,
            formulaId: "tsd-meeting-time",
          },
        ],
      },
    }
  }

  // Standard simultaneous position equation: xA0 + vA*t = xB0 + vB*t
  const relVel = subRat(vA, vB)
  const relSpeedKmph = serializeRational(fromBaseUnit(absRat(relVel), "kmph")).decimal

  if (xA0.n * xB0.d === xB0.n * xA0.d) {
    if (relVel.n === 0n) {
      return {
        status: "non_unique",
        message: "Both objects start coincident with identical velocity and remain together.",
        data: {
          scenario: input.scenario,
          signedVelocityAMps: serializeRational(vA).decimal,
          signedVelocityBMps: serializeRational(vB).decimal,
          relativeSpeedKmph: 0,
          meetingExists: true,
          meetingTimeHours: 0,
          meetingPositionKm: 0,
          distanceAKm: 0,
          distanceBKm: 0,
          initialLeadKm: 0,
        },
      }
    }
    const zeroAns = buildQuantityAnswer(RAT_ZERO, outTimeUnit, 4)
    return {
      status: "valid",
      message: "Initial separation is 0, so the objects start together at t = 0.",
      data: {
        scenario: input.scenario,
        signedVelocityAMps: serializeRational(vA).decimal,
        signedVelocityBMps: serializeRational(vB).decimal,
        relativeSpeedKmph: relSpeedKmph,
        meetingExists: true,
        meetingTimeHours: 0,
        meetingPositionKm: 0,
        distanceAKm: 0,
        distanceBKm: 0,
        initialLeadKm: 0,
      },
      solution: {
        questionId: "rel-coincident",
        assumptions: ["Initial separation is zero."],
        answer: zeroAns,
        steps: [],
      },
    }
  }

  if (relVel.n === 0n) {
    return {
      status: "no_future_meeting",
      message:
        "Velocities are equal while separation is nonzero; the separation remains constant and they never meet.",
      data: {
        scenario: input.scenario,
        signedVelocityAMps: serializeRational(vA).decimal,
        signedVelocityBMps: serializeRational(vB).decimal,
        relativeSpeedKmph: 0,
        meetingExists: false,
        meetingTimeHours: null,
        meetingPositionKm: null,
        distanceAKm: null,
        distanceBKm: null,
        initialLeadKm: serializeRational(fromBaseUnit(sepBase, "km")).decimal,
      },
    }
  }

  // t = (xB0 - xA0) / (vA - vB)
  const tMeetSec = divRat(subRat(xB0, xA0), relVel)
  if (tMeetSec.n < 0n) {
    return {
      status: "no_future_meeting",
      message:
        "Objects are diverging or trailing object is not faster than leading object — no future meeting (t >= 0).",
      data: {
        scenario: input.scenario,
        signedVelocityAMps: serializeRational(vA).decimal,
        signedVelocityBMps: serializeRational(vB).decimal,
        relativeSpeedKmph: relSpeedKmph,
        meetingExists: false,
        meetingTimeHours: null,
        meetingPositionKm: null,
        distanceAKm: null,
        distanceBKm: null,
        initialLeadKm: serializeRational(fromBaseUnit(sepBase, "km")).decimal,
      },
    }
  }

  const distAM = mulRat(absRat(vA), tMeetSec)
  const distBM = mulRat(absRat(vB), tMeetSec)
  const posMeetM = addRat(xA0, mulRat(vA, tMeetSec))
  const tOut = fromBaseUnit(tMeetSec, outTimeUnit)
  const answer = buildQuantityAnswer(tOut, outTimeUnit, 4)
  const distAKm = fromBaseUnit(distAM, "km")
  const distBKm = fromBaseUnit(distBM, "km")
  const posMeetKm = fromBaseUnit(posMeetM, "km")

  answer.alternateDisplays = [
    ...(answer.alternateDisplays ?? []),
    { label: "Distance A", unit: "km", text: buildQuantityAnswer(distAKm, "km", 3).formatted },
    { label: "Distance B", unit: "km", text: buildQuantityAnswer(distBKm, "km", 3).formatted },
  ]

  return {
    status: "valid",
    message: `Meeting occurs at t = ${answer.formatted}.`,
    data: {
      scenario: input.scenario,
      signedVelocityAMps: serializeRational(vA).decimal,
      signedVelocityBMps: serializeRational(vB).decimal,
      relativeSpeedKmph: relSpeedKmph,
      meetingExists: true,
      meetingTimeHours: serializeRational(fromBaseUnit(tMeetSec, "h")).decimal,
      meetingPositionKm: serializeRational(posMeetKm).decimal,
      distanceAKm: serializeRational(distAKm).decimal,
      distanceBKm: serializeRational(distBKm).decimal,
      initialLeadKm: serializeRational(fromBaseUnit(sepBase, "km")).decimal,
    },
    solution: {
      questionId: "rel-meeting",
      assumptions: ["Both vehicles depart simultaneously at t = 0 along the same straight line."],
      answer,
      steps: [
        {
          id: "rel-step-1",
          title: "Compute relative speed",
          explanation: `Signed velocities yield relative speed ${relSpeedKmph} km/h.`,
          latex: `|v_{\\text{rel}}| = |v_A - v_B| = ${relSpeedKmph}\\text{ km/h}`,
          formulaId: "tsd-relative-velocity",
        },
        {
          id: "rel-step-2",
          title: "Solve position intersection xA(t) = xB(t)",
          explanation: `t = ${answer.formatted}; A covers ${buildQuantityAnswer(distAKm, "km", 2).formatted} and B covers ${buildQuantityAnswer(distBKm, "km", 2).formatted}.`,
          latex: `t = \\frac{x_{B0} - x_{A0}}{v_A - v_B} = ${serializeRational(tOut).latex}\\text{ ${getUnitDefinition(outTimeUnit).symbol}}`,
          formulaId: "tsd-meeting-time",
        },
      ],
    },
  }
}
