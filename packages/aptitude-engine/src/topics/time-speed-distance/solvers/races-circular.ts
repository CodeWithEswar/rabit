import type {
  DistanceUnit,
  SolverOutcome,
  SpeedUnit,
  TimeUnit,
} from "../../../core/contracts"
import {
  absRat,
  cmpRat,
  divRat,
  lcmPositiveRationals,
  mulRat,
  negRat,
  rat,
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

export function positiveModuloNumber(value: number, modulus: number): number {
  if (modulus <= 0 || !Number.isFinite(modulus) || !Number.isFinite(value)) {
    return 0
  }
  const rem = value % modulus
  return rem < 0 ? rem + modulus : rem
}

export function positiveModuloRational(value: Rational, modulus: Rational): Rational {
  if (modulus.n <= 0n) {
    throw new Error("Modulus must be positive.")
  }
  const q = divRat(value, modulus)
  // Floor q to integer
  let floorQ = q.n / q.d
  if (q.n < 0n && q.n % q.d !== 0n) {
    floorQ -= 1n
  }
  const rem = subRat(value, mulRat(rat(floorQ, 1n), modulus))
  return rem
}

export interface LinearRaceResult {
  raceLengthMeters: number
  winner: "A" | "B" | "tie"
  finishTimeASeconds: number
  finishTimeBSeconds: number
  winningTimeSeconds: number
  timeDifferenceSeconds: number
  winningMarginMeters: number
  remainingAMeters: number
  remainingBMeters: number
}

export function solveLinearRace(input: {
  raceLength: number | string
  distanceUnit?: DistanceUnit
  speedA: number | string
  speedB: number | string
  speedUnit?: SpeedUnit
  headStartA?: number | string
  headStartB?: number | string
}): SolverOutcome<LinearRaceResult> {
  const distUnit: DistanceUnit = input.distanceUnit ?? "m"
  const spdUnit: SpeedUnit = input.speedUnit ?? "mps"

  const lCheck = parseValidatedQuantity(input.raceLength, {
    label: "Race length",
    unit: distUnit,
    expectedDimension: "distance",
    minPositive: true,
  })
  if (!lCheck.ok) return invalidOutcome(lCheck.error)

  const vACheck = parseValidatedQuantity(input.speedA, {
    label: "Runner A speed",
    unit: spdUnit,
    expectedDimension: "speed",
    minPositive: true,
  })
  if (!vACheck.ok) return invalidOutcome(vACheck.error)

  const vBCheck = parseValidatedQuantity(input.speedB, {
    label: "Runner B speed",
    unit: spdUnit,
    expectedDimension: "speed",
    minPositive: true,
  })
  if (!vBCheck.ok) return invalidOutcome(vBCheck.error)

  const hACheck = parseValidatedQuantity(input.headStartA ?? 0, {
    label: "Runner A head start",
    unit: distUnit,
    expectedDimension: "distance",
    allowZero: true,
  })
  if (!hACheck.ok) return invalidOutcome(hACheck.error)

  const hBCheck = parseValidatedQuantity(input.headStartB ?? 0, {
    label: "Runner B head start",
    unit: distUnit,
    expectedDimension: "distance",
    allowZero: true,
  })
  if (!hBCheck.ok) return invalidOutcome(hBCheck.error)

  const lM = toBaseUnit(lCheck.value, distUnit)
  const hAM = toBaseUnit(hACheck.value, distUnit)
  const hBM = toBaseUnit(hBCheck.value, distUnit)

  if (cmpRat(hAM, lM) >= 0 || cmpRat(hBM, lM) >= 0) {
    return invalidOutcome(
      "Head start cannot equal or exceed total race length.",
    )
  }

  const vAMps = toBaseUnit(vACheck.value, spdUnit)
  const vBMps = toBaseUnit(vBCheck.value, spdUnit)

  const remAM = subRat(lM, hAM)
  const remBM = subRat(lM, hBM)
  const tASec = divRat(remAM, vAMps)
  const tBSec = divRat(remBM, vBMps)

  const timeCmp = cmpRat(tASec, tBSec)
  const winner: "A" | "B" | "tie" =
    timeCmp < 0 ? "A" : timeCmp > 0 ? "B" : "tie"
  const winningSec = timeCmp <= 0 ? tASec : tBSec
  const timeDiffSec = absRat(subRat(tASec, tBSec))

  // At winning instant, compute trailing runner's remaining gap to finish line
  const marginM =
    winner === "tie"
      ? RAT_ZERO
      : winner === "A"
        ? subRat(lM, mulRat(vBMps, winningSec).n === 0n ? hBM : subRat(lM, subRat(lM, subRat(remBM, mulRat(vBMps, winningSec)))))
        : subRat(remAM, mulRat(vAMps, winningSec))

  // Simplify clean direct remaining calculation
  const exactMarginM =
    winner === "tie"
      ? RAT_ZERO
      : winner === "A"
        ? subRat(remBM, mulRat(vBMps, winningSec))
        : subRat(remAM, mulRat(vAMps, winningSec))

  void marginM

  const marginOut = fromBaseUnit(exactMarginM, distUnit)
  const answer = buildQuantityAnswer(marginOut, distUnit, 4)
  const winAns = buildQuantityAnswer(winningSec, "s", 4)
  answer.alternateDisplays = [
    ...(answer.alternateDisplays ?? []),
    { label: "Winning time", unit: "s", text: winAns.formatted },
  ]

  return {
    status: "valid",
    message:
      winner === "tie"
        ? `Exact dead heat (tie) at ${winAns.formatted}.`
        : `Runner ${winner} wins by ${answer.formatted} (winning time ${winAns.formatted}).`,
    data: {
      raceLengthMeters: serializeRational(lM).decimal,
      winner,
      finishTimeASeconds: serializeRational(tASec).decimal,
      finishTimeBSeconds: serializeRational(tBSec).decimal,
      winningTimeSeconds: serializeRational(winningSec).decimal,
      timeDifferenceSeconds: serializeRational(timeDiffSec).decimal,
      winningMarginMeters: serializeRational(exactMarginM).decimal,
      remainingAMeters: serializeRational(remAM).decimal,
      remainingBMeters: serializeRational(remBM).decimal,
    },
    solution: {
      questionId: "linear-race",
      assumptions: ["Both runners maintain constant speeds from start until crossing the finish line."],
      answer,
      steps: [
        {
          id: "race-1",
          title: "Compute actual finish time using remaining distances",
          explanation: `A needs ${serializeRational(remAM).decimal} m (${serializeRational(tASec).decimal} s); B needs ${serializeRational(remBM).decimal} m (${serializeRational(tBSec).decimal} s).`,
          latex: `t_A = \\frac{${serializeRational(remAM).latex}}{${serializeRational(vAMps).latex}},\\quad t_B = \\frac{${serializeRational(remBM).latex}}{${serializeRational(vBMps).latex}}`,
        },
        {
          id: "race-2",
          title: "Evaluate winning margin at finish",
          explanation:
            winner === "tie"
              ? "Both finish simultaneously."
              : `At t = ${winAns.formatted}, the winner beats the opponent by ${answer.formatted}.`,
          latex: `\\text{Margin} = ${serializeRational(marginOut).latex}\\text{ ${getUnitDefinition(distUnit).symbol}}`,
        },
      ],
    },
  }
}

export interface CircularTrackResult {
  circumferenceMeters: number
  direction: "same" | "opposite"
  relativeSpeedMps: number
  firstMeetingSeconds: number | null
  firstStartLineReturnSeconds: number | null
  lapTimeASeconds: number
  lapTimeBSeconds: number
  sameStart: boolean
}

export function solveCircularTrack(input: {
  circumference: number | string
  distanceUnit?: DistanceUnit
  speedA: number | string
  speedB: number | string
  speedUnit?: SpeedUnit
  direction: "same" | "opposite"
  startA?: number | string
  startB?: number | string
  outputTimeUnit?: TimeUnit
}): SolverOutcome<CircularTrackResult> {
  const distUnit: DistanceUnit = input.distanceUnit ?? "m"
  const spdUnit: SpeedUnit = input.speedUnit ?? "mps"
  const outTimeUnit: TimeUnit = input.outputTimeUnit ?? "s"

  const cCheck = parseValidatedQuantity(input.circumference, {
    label: "Track circumference",
    unit: distUnit,
    expectedDimension: "distance",
    minPositive: true,
  })
  if (!cCheck.ok) return invalidOutcome(cCheck.error)

  const vACheck = parseValidatedQuantity(input.speedA, {
    label: "Runner A speed",
    unit: spdUnit,
    expectedDimension: "speed",
    minPositive: true,
  })
  if (!vACheck.ok) return invalidOutcome(vACheck.error)

  const vBCheck = parseValidatedQuantity(input.speedB, {
    label: "Runner B speed",
    unit: spdUnit,
    expectedDimension: "speed",
    minPositive: true,
  })
  if (!vBCheck.ok) return invalidOutcome(vBCheck.error)

  const sACheck = parseValidatedQuantity(input.startA ?? 0, {
    label: "Runner A start offset",
    unit: distUnit,
    expectedDimension: "distance",
    allowZero: true,
  })
  if (!sACheck.ok) return invalidOutcome(sACheck.error)

  const sBCheck = parseValidatedQuantity(input.startB ?? 0, {
    label: "Runner B start offset",
    unit: distUnit,
    expectedDimension: "distance",
    allowZero: true,
  })
  if (!sBCheck.ok) return invalidOutcome(sBCheck.error)

  const C = toBaseUnit(cCheck.value, distUnit)
  const vAMag = toBaseUnit(vACheck.value, spdUnit)
  const vBMag = toBaseUnit(vBCheck.value, spdUnit)
  const vA = vAMag
  const vB = input.direction === "same" ? vBMag : negRat(vBMag)

  const xA0 = positiveModuloRational(toBaseUnit(sACheck.value, distUnit), C)
  const xB0 = positiveModuloRational(toBaseUnit(sBCheck.value, distUnit), C)
  const sameStart = cmpRat(xA0, xB0) === 0

  const lapA = divRat(C, vAMag)
  const lapB = divRat(C, vBMag)
  const relVel = subRat(vA, vB)
  const relSpeed = absRat(relVel)

  const startReturnSec = sameStart && xA0.n === 0n ? lcmPositiveRationals(lapA, lapB) : null

  if (relVel.n === 0n) {
    if (sameStart) {
      return {
        status: "non_unique",
        message: "Both runners start at the same position and move with identical signed velocities — they remain together permanently.",
        data: {
          circumferenceMeters: serializeRational(C).decimal,
          direction: input.direction,
          relativeSpeedMps: 0,
          firstMeetingSeconds: 0,
          firstStartLineReturnSeconds: serializeRational(lapA).decimal,
          lapTimeASeconds: serializeRational(lapA).decimal,
          lapTimeBSeconds: serializeRational(lapB).decimal,
          sameStart,
        },
      }
    }
    return {
      status: "no_future_meeting",
      message: "Runners move at identical velocity with nonzero fixed separation — they never meet.",
      data: {
        circumferenceMeters: serializeRational(C).decimal,
        direction: input.direction,
        relativeSpeedMps: 0,
        firstMeetingSeconds: null,
        firstStartLineReturnSeconds: null,
        lapTimeASeconds: serializeRational(lapA).decimal,
        lapTimeBSeconds: serializeRational(lapB).decimal,
        sameStart,
      },
    }
  }

  // Solve positiveModulo(xA0 + vA*t, C) == positiveModulo(xB0 + vB*t, C)
  // Let s = xB0 - xA0; when relVel > 0 (A gains forward on B), gap to close is posMod(xB0 - xA0, C) (or C if 0).
  const initialGap =
    relVel.n > 0n
      ? positiveModuloRational(subRat(xB0, xA0), C)
      : positiveModuloRational(subRat(xA0, xB0), C)
  const gapToClose = initialGap.n === 0n ? C : initialGap
  const tFirstMeetSec = divRat(gapToClose, relSpeed)

  const tOut = fromBaseUnit(tFirstMeetSec, outTimeUnit)
  const answer = buildQuantityAnswer(tOut, outTimeUnit, 4)
  if (startReturnSec) {
    const srOut = fromBaseUnit(startReturnSec, outTimeUnit)
    answer.alternateDisplays = [
      ...(answer.alternateDisplays ?? []),
      {
        label: "Simultaneous return to start",
        unit: outTimeUnit,
        text: buildQuantityAnswer(srOut, outTimeUnit, 4).formatted,
      },
    ]
  }

  return {
    status: "valid",
    message: `First positive meeting at ${answer.formatted}.`,
    data: {
      circumferenceMeters: serializeRational(C).decimal,
      direction: input.direction,
      relativeSpeedMps: serializeRational(relSpeed).decimal,
      firstMeetingSeconds: serializeRational(tFirstMeetSec).decimal,
      firstStartLineReturnSeconds: startReturnSec
        ? serializeRational(startReturnSec).decimal
        : null,
      lapTimeASeconds: serializeRational(lapA).decimal,
      lapTimeBSeconds: serializeRational(lapB).decimal,
      sameStart,
    },
    solution: {
      questionId: "circular-track",
      assumptions: [
        "Positions wrap around circumference C via positiveModulo(initial + velocity × time, C).",
      ],
      answer,
      steps: [
        {
          id: "circ-1",
          title: "Find initial modular gap & relative speed",
          explanation: `Relative closing speed is ${serializeRational(relSpeed).decimal} m/s across gap ${serializeRational(gapToClose).decimal} m.`,
          latex: `\\Delta_{\\text{gap}} = ${serializeRational(gapToClose).latex}\\text{ m},\\quad |v_{\\text{rel}}| = ${serializeRational(relSpeed).latex}\\text{ m/s}`,
          formulaId: "tsd-circular-meeting",
        },
        {
          id: "circ-2",
          title: "Divide modular gap by relative speed",
          explanation: `First positive meeting at ${answer.formatted}${startReturnSec ? `; simultaneous return to start at ${serializeRational(startReturnSec).decimal} s` : ""}.`,
          latex: `t_{\\text{meet}} = \\frac{${serializeRational(gapToClose).latex}}{${serializeRational(relSpeed).latex}} = ${serializeRational(tOut).latex}\\text{ ${getUnitDefinition(outTimeUnit).symbol}}`,
          formulaId: "tsd-circular-meeting",
        },
      ],
    },
  }
}
