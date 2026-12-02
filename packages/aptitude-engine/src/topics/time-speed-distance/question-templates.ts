import type {
  AnyUnit,
  AnswerSpecification,
  AptitudeQuestion,
  Difficulty,
  PublicAptitudeQuestion,
  QuestionOption,
  QuestionType,
  SolutionStep,
} from "../../core/contracts"
import {
  parseDecimalOrFraction,
  serializeRational,
} from "../../core/rational"
import { convertQuantityWithSteps } from "../../core/units"
import {
  solveBasicMotion,
  solveEarlyLateArrival,
  solveSpeedTimeRatioChange,
} from "./solvers/basic-motion"
import {
  solveEqualDistanceAverage,
  solveEqualTimeAverage,
  solveJourneySegments,
} from "./solvers/average-speed"
import { solveRelativeMotion } from "./solvers/relative-meeting"
import {
  solveBoatAndStream,
  solveTrainCrossing,
} from "./solvers/trains-boats"
import {
  solveCircularTrack,
  solveLinearRace,
} from "./solvers/races-circular"

export function createSeededRng(seed: number): () => number {
  let state = (seed >>> 0) || 1
  return () => {
    state = (1664525 * state + 1013904223) >>> 0
    return state / 4294967296
  }
}

function buildMcqOptions(
  qid: string,
  correctLabel: string,
  distractorCandidates: readonly string[],
  rng: () => number,
): { options: readonly QuestionOption[]; correctOptionId: string } {
  const uniqueLabels: string[] = [correctLabel]
  const seen = new Set<string>([correctLabel.trim().toLowerCase()])

  for (const cand of distractorCandidates) {
    const clean = cand.trim()
    const key = clean.toLowerCase()
    if (!clean || seen.has(key)) continue
    seen.add(key)
    uniqueLabels.push(clean)
    if (uniqueLabels.length >= 4) break
  }

  let pad = 1
  while (uniqueLabels.length < 4) {
    const fallback = `${correctLabel} (variant ${pad})`
    uniqueLabels.push(fallback)
    pad += 1
  }

  // Deterministic Fisher-Yates shuffle
  const indexed = uniqueLabels.map((label, idx) => ({
    label,
    isCorrect: idx === 0,
  }))
  for (let i = indexed.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1))
    const tmp = indexed[i]!
    indexed[i] = indexed[j]!
    indexed[j] = tmp
  }

  let correctOptionId = `${qid}-opt-0`
  const options: QuestionOption[] = indexed.map((entry, idx) => {
    const id = `${qid}-opt-${idx}`
    if (entry.isCorrect) correctOptionId = id
    return { id, label: entry.label }
  })

  return { options, correctOptionId }
}

function makeQuestion(params: {
  id: string
  lessonId: string
  difficulty: Difficulty
  type: QuestionType
  statement: string
  options?: readonly QuestionOption[]
  answer: AnswerSpecification
  solutionSteps: readonly SolutionStep[]
  solutionSummary: string
  formulaIds: readonly string[]
  tags: readonly string[]
  hints: readonly [string, string, string]
}): AptitudeQuestion {
  return {
    id: params.id,
    version: 1,
    topicId: "time-speed-distance",
    lessonId: params.lessonId,
    difficulty: params.difficulty,
    type: params.type,
    statement: params.statement,
    options: params.options,
    answer: params.answer,
    solutionId: `sol-${params.id}`,
    solutionSteps: params.solutionSteps,
    solutionSummary: params.solutionSummary,
    formulaIds: params.formulaIds,
    tags: params.tags,
    hints: params.hints,
  }
}

export function stripQuestionSecrets(
  q: AptitudeQuestion,
  includeHints: boolean,
): PublicAptitudeQuestion {
  return {
    id: q.id,
    version: q.version,
    topicId: q.topicId,
    lessonId: q.lessonId,
    difficulty: q.difficulty,
    type: q.type,
    statement: q.statement,
    options: q.options,
    solutionId: q.solutionId,
    formulaIds: q.formulaIds,
    tags: q.tags,
    hints: includeHints
      ? q.hints
      : [
          "Hints are disabled in timed assessment mode.",
          "Hints are disabled in timed assessment mode.",
          "Hints are disabled in timed assessment mode.",
        ],
  }
}

function buildFundamentalsQuestions(rng: () => number): AptitudeQuestion[] {
  const specs = [
    { v: 60, t: 2.5, target: "distance" as const, diff: "beginner" as const, type: "unit-numeric" as const },
    { v: 72, t: 3.5, target: "distance" as const, diff: "beginner" as const, type: "mcq" as const },
    { d: 240, t: 4, target: "speed" as const, diff: "beginner" as const, type: "unit-numeric" as const },
    { d: 180, v: 45, target: "time" as const, diff: "beginner" as const, type: "mcq" as const },
    { d: 315, t: 3.5, target: "speed" as const, diff: "intermediate" as const, type: "numeric" as const },
    { v: 64, t: 2.25, target: "distance" as const, diff: "intermediate" as const, type: "mcq" as const },
    { d: 275, v: 55, target: "time" as const, diff: "intermediate" as const, type: "unit-numeric" as const },
    { d: 135, v: 90, target: "time" as const, diff: "intermediate" as const, type: "fraction" as const },
    { v: 54, t: 1.5, target: "distance" as const, diff: "beginner" as const, type: "true-false" as const },
    { d: 150, t: 2.5, target: "speed" as const, diff: "beginner" as const, type: "formula-selection" as const },
  ]

  return specs.map((sp, i) => {
    const id = `q-tsd-fund-${String(i + 1).padStart(2, "0")}`
    const outcome = solveBasicMotion({
      solveFor: sp.target,
      distance: sp.d,
      speed: sp.v,
      time: sp.t,
      distanceUnit: "km",
      speedUnit: "kmph",
      timeUnit: "h",
    })
    const sol = outcome.solution!
    const ansText = sol.answer.formatted
    const ansNum = sol.answer.value.decimal

    if (sp.type === "true-false") {
      const claimWrong = i % 2 === 1
      const stated = claimWrong ? ansNum + 10 : ansNum
      return makeQuestion({
        id,
        lessonId: "tsd-fundamentals",
        difficulty: sp.diff,
        type: "true-false",
        statement: `True or False: A car travelling steadily at ${sp.v} km/h for ${sp.t} hours covers ${stated} km.`,
        options: [
          { id: `${id}-true`, label: "True" },
          { id: `${id}-false`, label: "False" },
        ],
        answer: { kind: "true-false", correctValue: !claimWrong },
        solutionSteps: sol.steps,
        solutionSummary: `d = ${sp.v} × ${sp.t} = ${ansText}.`,
        formulaIds: ["tsd-distance"],
        tags: ["fundamentals", "uniform-motion"],
        hints: [
          "Recall how constant speed, duration, and distance relate.",
          "Use d = v × t in matching km/h and hour units.",
          `Multiply ${sp.v} × ${sp.t}.`,
        ],
      })
    }

    if (sp.type === "formula-selection") {
      const mcq = buildMcqOptions(
        id,
        "v = d / t (Distance divided by positive time)",
        [
          "v = d × t (Product of distance and time)",
          "v = t / d (Time divided by distance)",
          "v = 2d / (t + 1)",
        ],
        rng,
      )
      return makeQuestion({
        id,
        lessonId: "tsd-fundamentals",
        difficulty: sp.diff,
        type: "formula-selection",
        statement: `Which formula solves for uniform speed when distance is ${sp.d} km and positive duration is ${sp.t} hours?`,
        options: mcq.options,
        answer: {
          kind: "formula-selection",
          correctOptionId: mcq.correctOptionId,
          formulaId: "tsd-speed",
        },
        solutionSteps: sol.steps,
        solutionSummary: `Select v = d / t, yielding ${ansText}.`,
        formulaIds: ["tsd-speed"],
        tags: ["fundamentals", "formula-selection"],
        hints: [
          "Identify which variable needs to be isolated on the left-hand side.",
          "Speed equals distance covered per unit of time.",
          `Divide ${sp.d} km by ${sp.t} h using v = d / t.`,
        ],
      })
    }

    if (sp.type === "mcq") {
      const unitSym = sp.target === "distance" ? "km" : sp.target === "time" ? "h" : "km/h"
      const mcq = buildMcqOptions(
        id,
        ansText,
        [
          `${Number((ansNum + 12).toFixed(2))} ${unitSym}`,
          `${Number(Math.max(1, ansNum - 8).toFixed(2))} ${unitSym}`,
          `${Number((ansNum * 1.5).toFixed(2))} ${unitSym}`,
        ],
        rng,
      )
      const stmt =
        sp.target === "distance"
          ? `A vehicle drives steadily at ${sp.v} km/h for ${sp.t} hours. What distance does it cover?`
          : `A train travels ${sp.d} km at a constant ${sp.v} km/h. How long does the journey take?`
      return makeQuestion({
        id,
        lessonId: "tsd-fundamentals",
        difficulty: sp.diff,
        type: "mcq",
        statement: stmt,
        options: mcq.options,
        answer: { kind: "mcq", correctOptionId: mcq.correctOptionId },
        solutionSteps: sol.steps,
        solutionSummary: outcome.message,
        formulaIds: [sp.target === "distance" ? "tsd-distance" : "tsd-time"],
        tags: ["fundamentals", sp.target],
        hints: [
          "Check that speed and time share compatible hour units.",
          sp.target === "distance" ? "Use d = v × t." : "Use t = d / v.",
          sp.target === "distance"
            ? `Compute ${sp.v} × ${sp.t}.`
            : `Compute ${sp.d} / ${sp.v}.`,
        ],
      })
    }

    if (sp.type === "fraction") {
      return makeQuestion({
        id,
        lessonId: "tsd-fundamentals",
        difficulty: sp.diff,
        type: "fraction",
        statement: `How many hours (as a simplified fraction a/b) does it take to drive ${sp.d} km at ${sp.v} km/h?`,
        answer: { kind: "fraction", expected: sol.answer.value },
        solutionSteps: sol.steps,
        solutionSummary: `Exact duration is ${sol.answer.value.exactString} hours.`,
        formulaIds: ["tsd-time"],
        tags: ["fundamentals", "fraction"],
        hints: [
          "Solve for travel duration as a ratio of distance to speed.",
          "Apply t = d / v and reduce the fraction.",
          `Simplify ${sp.d} / ${sp.v} by dividing top and bottom by 45.`,
        ],
      })
    }

    if (sp.type === "numeric") {
      return makeQuestion({
        id,
        lessonId: "tsd-fundamentals",
        difficulty: sp.diff,
        type: "numeric",
        statement: `A coach covers ${sp.d} km in ${sp.t} hours. Enter its constant speed in km/h (numeric value only).`,
        answer: { kind: "numeric", expected: sol.answer.value },
        solutionSteps: sol.steps,
        solutionSummary: outcome.message,
        formulaIds: ["tsd-speed"],
        tags: ["fundamentals", "numeric"],
        hints: [
          "Identify known distance and positive time.",
          "Apply v = d / t.",
          `Divide ${sp.d} by ${sp.t}.`,
        ],
      })
    }

    // unit-numeric
    const stmt =
      sp.target === "distance"
        ? `A car moves at ${sp.v} km/h for ${sp.t} hours. Enter the distance travelled (include unit, e.g. km or m).`
        : sp.target === "speed"
          ? `A truck covers ${sp.d} km in ${sp.t} hours. Enter its average speed (include unit, e.g. km/h).`
          : `How long does a car take to cover ${sp.d} km at ${sp.v} km/h? Enter with time unit.`
    return makeQuestion({
      id,
      lessonId: "tsd-fundamentals",
      difficulty: sp.diff,
      type: "unit-numeric",
      statement: stmt,
      answer: {
        kind: "unit-numeric",
        expected: sol.answer.value,
        unit: sol.answer.unit,
        dimension: sol.answer.dimension,
      },
      solutionSteps: sol.steps,
      solutionSummary: outcome.message,
      formulaIds: [`tsd-${sp.target}`],
      tags: ["fundamentals", "unit-aware"],
      hints: [
        "Express both known quantities cleanly in base hour/km dimensions.",
        `Use ${sp.target === "distance" ? "d = v × t" : sp.target === "speed" ? "v = d / t" : "t = d / v"}.`,
        `Evaluate with exact rational arithmetic to obtain ${ansText}.`,
      ],
    })
  })
}

function buildUnitConversionQuestions(rng: () => number): AptitudeQuestion[] {
  const cases: {
    val: number | string
    from: AnyUnit
    to: AnyUnit
    diff: Difficulty
    type: QuestionType
    stmt: string
  }[] = [
    { val: 72, from: "kmph", to: "mps", diff: "beginner", type: "unit-numeric", stmt: "Convert 72 km/h into m/s (or enter equivalent speed with unit)." },
    { val: 15, from: "mps", to: "kmph", diff: "beginner", type: "mcq", stmt: "What is 15 m/s expressed in km/h?" },
    { val: 90, from: "min", to: "h", diff: "beginner", type: "unit-numeric", stmt: "Express 90 minutes in hours." },
    { val: 2.5, from: "h", to: "s", diff: "intermediate", type: "numeric", stmt: "How many seconds are in 2 hours 30 minutes (enter number of seconds)?" },
    { val: 108, from: "kmph", to: "mps", diff: "beginner", type: "mcq", stmt: "Convert a train speed of 108 km/h into m/s." },
    { val: 25, from: "mps", to: "kmph", diff: "intermediate", type: "mcq", stmt: "A sprinter reaches 25 m/s momentarily. What is this speed in km/h?" },
    { val: 1, from: "mi", to: "m", diff: "intermediate", type: "unit-numeric", stmt: "Using the international definition, express 1 mile in metres." },
    { val: 45, from: "kmph", to: "mps", diff: "intermediate", type: "fraction", stmt: "Express 45 km/h in m/s as a reduced fraction a/b." },
    { val: 36, from: "kmph", to: "mps", diff: "beginner", type: "mcq", stmt: "Convert 36 km/h to m/s." },
    { val: 54, from: "kmph", to: "mps", diff: "intermediate", type: "unit-numeric", stmt: "Convert 54 km/h to an equivalent speed with units." },
  ]

  return cases.map((c, i) => {
    const id = `q-tsd-unit-${String(i + 1).padStart(2, "0")}`
    const conv = convertQuantityWithSteps(c.val, c.from, c.to)
    const formulaId =
      c.from === "kmph" && c.to === "mps"
        ? "tsd-kmph-to-mps"
        : c.from === "mps" && c.to === "kmph"
          ? "tsd-mps-to-kmph"
          : "tsd-time"

    if (c.type === "mcq") {
      const sym = conv.answer.unit === "mps" ? "m/s" : "km/h"
      const num = conv.answer.value.decimal
      const mcq = buildMcqOptions(
        id,
        conv.answer.formatted,
        [
          `${Number((num * 18 / 5 * 5 / 18 + 6).toFixed(2))} ${sym}`,
          c.from === "kmph"
            ? `${Number(((Number(c.val) * 18) / 5).toFixed(2))} ${sym}`
            : `${Number(((Number(c.val) * 5) / 18).toFixed(2))} ${sym}`,
          `${Number(Math.max(1, num - 5).toFixed(2))} ${sym}`,
        ],
        rng,
      )
      return makeQuestion({
        id,
        lessonId: "tsd-unit-conversion",
        difficulty: c.diff,
        type: "mcq",
        statement: c.stmt,
        options: mcq.options,
        answer: { kind: "mcq", correctOptionId: mcq.correctOptionId },
        solutionSteps: conv.steps,
        solutionSummary: `${c.val} ${c.from} = ${conv.answer.formatted}.`,
        formulaIds: [formulaId],
        tags: ["unit-conversion"],
        hints: [
          "Recall 1 km = 1000 m and 1 h = 3600 s.",
          c.from === "kmph" ? "Multiply km/h by 5/18." : "Multiply m/s by 18/5.",
          `Evaluate ${c.val} × ${serializeRational(conv.factor).exactString}.`,
        ],
      })
    }

    if (c.type === "numeric") {
      return makeQuestion({
        id,
        lessonId: "tsd-unit-conversion",
        difficulty: c.diff,
        type: "numeric",
        statement: c.stmt,
        answer: { kind: "numeric", expected: conv.answer.value },
        solutionSteps: conv.steps,
        solutionSummary: `Total = ${conv.answer.formatted}.`,
        formulaIds: [formulaId],
        tags: ["unit-conversion", "time"],
        hints: [
          "Convert hours and minutes separately into seconds before adding.",
          "1 hour = 3600 seconds and 1 minute = 60 seconds.",
          "Compute 2 × 3600 + 30 × 60.",
        ],
      })
    }

    if (c.type === "fraction") {
      return makeQuestion({
        id,
        lessonId: "tsd-unit-conversion",
        difficulty: c.diff,
        type: "fraction",
        statement: c.stmt,
        answer: { kind: "fraction", expected: conv.answer.value },
        solutionSteps: conv.steps,
        solutionSummary: `Exact fraction = ${conv.answer.value.exactString} m/s.`,
        formulaIds: [formulaId],
        tags: ["unit-conversion", "fraction"],
        hints: [
          "Use the exact 5/18 multiplier from km/h to m/s.",
          "Multiply 45 × (5 / 18) without rounding.",
          "Divide numerator and denominator by 9: (45 × 5)/18 = 25/2.",
        ],
      })
    }

    return makeQuestion({
      id,
      lessonId: "tsd-unit-conversion",
      difficulty: c.diff,
      type: "unit-numeric",
      statement: c.stmt,
      answer: {
        kind: "unit-numeric",
        expected: conv.answer.value,
        unit: conv.answer.unit,
        dimension: conv.answer.dimension,
      },
      solutionSteps: conv.steps,
      solutionSummary: `${c.val} ${c.from} = ${conv.answer.formatted}.`,
      formulaIds: [formulaId],
      tags: ["unit-conversion", "unit-aware"],
      hints: [
        "Match dimensions before scaling.",
        "Use exact conversion factor (5/18, 18/5, 60, or 1609.344 m/mi).",
        `Result equals ${conv.answer.formatted}.`,
      ],
    })
  })
}

function buildAverageSpeedQuestions(rng: () => number): AptitudeQuestion[] {
  const questions: AptitudeQuestion[] = []

  // 6 equal-distance pairs (harmonic mean 2ab/(a+b))
  const eqDistPairs: [number, number, Difficulty, QuestionType][] = [
    [30, 60, "beginner", "mcq"],
    [20, 30, "beginner", "mcq"],
    [40, 60, "intermediate", "mcq"],
    [45, 90, "intermediate", "unit-numeric"],
    [50, 75, "intermediate", "mcq"],
    [24, 40, "intermediate", "mcq"],
  ]
  eqDistPairs.forEach(([a, b, diff, qType], i) => {
    const id = `q-tsd-avg-${String(i + 1).padStart(2, "0")}`
    const res = solveEqualDistanceAverage({ speedA: a, speedB: b, speedUnit: "kmph" })
    const sol = res.solution!
    const ansNum = sol.answer.value.decimal
    const wrongArith = (a + b) / 2

    if (qType === "unit-numeric") {
      questions.push(
        makeQuestion({
          id,
          lessonId: "tsd-average-speed",
          difficulty: diff,
          type: "unit-numeric",
          statement: `A motorist goes uphill 90 km at ${a} km/h and descends the same 90 km at ${b} km/h. Enter the average speed (with unit).`,
          answer: {
            kind: "unit-numeric",
            expected: sol.answer.value,
            unit: "kmph",
            dimension: "speed",
          },
          solutionSteps: sol.steps,
          solutionSummary: res.message,
          formulaIds: ["tsd-equal-distance-avg"],
          tags: ["average-speed", "harmonic-mean"],
          hints: [
            "Check whether the two legs share the same distance or the same time.",
            "Equal distances require harmonic mean 2ab / (a + b), not (a + b)/2.",
            `Compute (2 × ${a} × ${b}) / (${a} + ${b}).`,
          ],
        }),
      )
      return
    }

    const mcq = buildMcqOptions(
      id,
      sol.answer.formatted,
      [
        `${wrongArith} km/h`,
        `${Math.max(1, ansNum - 4)} km/h`,
        `${ansNum + 4} km/h`,
      ],
      rng,
    )
    questions.push(
      makeQuestion({
        id,
        lessonId: "tsd-average-speed",
        difficulty: diff,
        type: "mcq",
        statement: `A car covers 60 km at ${a} km/h and another equal 60 km at ${b} km/h. What is its average speed?`,
        options: mcq.options,
        answer: { kind: "mcq", correctOptionId: mcq.correctOptionId },
        solutionSteps: sol.steps,
        solutionSummary: res.message,
        formulaIds: ["tsd-equal-distance-avg"],
        tags: ["average-speed", "harmonic-mean"],
        hints: [
          "Notice both halves have the exact same distance, not the same duration.",
          "Apply v_avg = 2ab / (a + b) or sum(d) / sum(t).",
          `Calculate (2 × ${a} × ${b}) / (${a} + ${b}).`,
        ],
      }),
    )
  })

  // 4 equal-time pairs
  const eqTimePairs: [number, number, Difficulty][] = [
    [30, 60, "beginner"],
    [40, 80, "beginner"],
    [52, 68, "intermediate"],
    [35, 55, "beginner"],
  ]
  eqTimePairs.forEach(([a, b, diff], i) => {
    const id = `q-tsd-avg-${String(7 + i).padStart(2, "0")}`
    const res = solveEqualTimeAverage({ speedA: a, speedB: b, speedUnit: "kmph" })
    const sol = res.solution!
    const wrongHarmonic = Number(((2 * a * b) / (a + b)).toFixed(2))
    const mcq = buildMcqOptions(
      id,
      sol.answer.formatted,
      [
        `${wrongHarmonic} km/h`,
        `${sol.answer.value.decimal + 5} km/h`,
        `${Math.max(1, sol.answer.value.decimal - 5)} km/h`,
      ],
      rng,
    )
    questions.push(
      makeQuestion({
        id,
        lessonId: "tsd-average-speed",
        difficulty: diff,
        type: "mcq",
        statement: `A driver travels for 1.5 hours at ${a} km/h and then for 1.5 hours at ${b} km/h. Find the overall average speed.`,
        options: mcq.options,
        answer: { kind: "mcq", correctOptionId: mcq.correctOptionId },
        solutionSteps: sol.steps,
        solutionSummary: res.message,
        formulaIds: ["tsd-equal-time-avg"],
        tags: ["average-speed", "equal-time"],
        hints: [
          "Both intervals last identical elapsed duration.",
          "When elapsed durations match, average speed simplifies to (a + b)/2.",
          `Average ${a} and ${b}: (${a} + ${b}) / 2.`,
        ],
      }),
    )
  })

  // 5 multi-segment with unequal legs / rest stops (sum(d)/sum(t))
  const segCases: {
    d1: number
    v1: number
    restMin: number
    d2: number
    v2: number
    diff: Difficulty
  }[] = [
    { d1: 120, v1: 60, restMin: 30, d2: 60, v2: 40, diff: "advanced" },
    { d1: 90, v1: 45, restMin: 0, d2: 150, v2: 75, diff: "intermediate" },
    { d1: 100, v1: 50, restMin: 60, d2: 100, v2: 50, diff: "advanced" },
    { d1: 180, v1: 60, restMin: 0, d2: 120, v2: 60, diff: "beginner" },
    { d1: 80, v1: 40, restMin: 30, d2: 100, v2: 40, diff: "advanced" },
  ]
  segCases.forEach((sc, i) => {
    const id = `q-tsd-avg-${String(11 + i).padStart(2, "0")}`
    const outcome = solveJourneySegments([
      { id: "s1", kind: "travel", distance: sc.d1, distanceUnit: "km", speed: sc.v1, speedUnit: "kmph" },
      ...(sc.restMin > 0
        ? [{ id: "rest", kind: "rest" as const, restDuration: sc.restMin, restDurationUnit: "min" as const }]
        : []),
      { id: "s2", kind: "travel", distance: sc.d2, distanceUnit: "km", speed: sc.v2, speedUnit: "kmph" },
    ])
    const sol = outcome.solution!
    const ansNum = sol.answer.value.decimal
    const movingAvg = outcome.data!.movingAverageSpeedKmph ?? ansNum + 4
    const mcq = buildMcqOptions(
      id,
      sol.answer.formatted,
      [
        `${Number(movingAvg.toFixed(2))} km/h`,
        `${Number(((sc.v1 + sc.v2) / 2).toFixed(2))} km/h`,
        `${Number((ansNum + 7).toFixed(2))} km/h`,
      ],
      rng,
    )
    const restText = sc.restMin > 0 ? `, stops for ${sc.restMin} minutes,` : ""
    questions.push(
      makeQuestion({
        id,
        lessonId: "tsd-average-speed",
        difficulty: sc.diff,
        type: "mcq",
        statement: `A truck drives ${sc.d1} km at ${sc.v1} km/h${restText} and then covers ${sc.d2} km at ${sc.v2} km/h. What is the overall average speed?`,
        options: mcq.options,
        answer: { kind: "mcq", correctOptionId: mcq.correctOptionId },
        solutionSteps: sol.steps,
        solutionSummary: outcome.message,
        formulaIds: ["tsd-average-speed"],
        tags: ["average-speed", "multi-segment"],
        hints: [
          "Compute total distance and total elapsed time (including any rest).",
          "Divide sum of distances by sum of moving and stopped hours.",
          `Total distance = ${sc.d1 + sc.d2} km; total time = ${outcome.data!.totalElapsedTimeHours} h.`,
        ],
      }),
    )
  })

  return questions
}

function buildRelativeSpeedQuestions(rng: () => number): AptitudeQuestion[] {
  const cases: {
    scenario: "toward" | "away" | "pursuit" | "equal-speed"
    vA: number
    vB: number
    sep: number
    diff: Difficulty
    kind: "rel-speed" | "closing-distance"
  }[] = [
    { scenario: "toward", vA: 50, vB: 40, sep: 180, diff: "beginner", kind: "rel-speed" },
    { scenario: "pursuit", vA: 80, vB: 60, sep: 30, diff: "beginner", kind: "rel-speed" },
    { scenario: "toward", vA: 65, vB: 55, sep: 240, diff: "beginner", kind: "rel-speed" },
    { scenario: "away", vA: 35, vB: 45, sep: 20, diff: "intermediate", kind: "closing-distance" },
    { scenario: "pursuit", vA: 72, vB: 54, sep: 40, diff: "intermediate", kind: "rel-speed" },
    { scenario: "equal-speed", vA: 55, vB: 55, sep: 25, diff: "intermediate", kind: "closing-distance" },
    { scenario: "toward", vA: 48, vB: 32, sep: 200, diff: "beginner", kind: "closing-distance" },
    { scenario: "away", vA: 50, vB: 70, sep: 30, diff: "intermediate", kind: "rel-speed" },
    { scenario: "pursuit", vA: 90, vB: 65, sep: 50, diff: "intermediate", kind: "rel-speed" },
    { scenario: "toward", vA: 75, vB: 45, sep: 300, diff: "beginner", kind: "rel-speed" },
  ]

  return cases.map((c, i) => {
    const id = `q-tsd-rel-${String(i + 1).padStart(2, "0")}`
    const res = solveRelativeMotion({
      scenario: c.scenario,
      speedA: c.vA,
      speedB: c.vB,
      separation: c.sep,
      distanceUnit: "km",
      speedUnit: "kmph",
    })
    const rel = res.data!.relativeSpeedKmph

    if (c.kind === "closing-distance" && c.scenario === "equal-speed") {
      return makeQuestion({
        id,
        lessonId: "tsd-relative-speed",
        difficulty: c.diff,
        type: "true-false",
        statement: `True or False: If Car A and Car B start ${c.sep} km apart moving in the exact same direction at identical velocity ${c.vA} km/h, they will meet after 2 hours.`,
        options: [
          { id: `${id}-t`, label: "True" },
          { id: `${id}-f`, label: "False" },
        ],
        answer: { kind: "true-false", correctValue: false },
        solutionSteps: [
          {
            id: `${id}-s1`,
            title: "Check relative velocity",
            explanation: `Relative velocity vA - vB = ${c.vA} - ${c.vB} = 0 km/h, so the ${c.sep} km separation never closes.`,
          },
        ],
        solutionSummary: "False: equal velocities preserve constant nonzero separation.",
        formulaIds: ["tsd-relative-velocity"],
        tags: ["relative-speed", "equal-velocity"],
        hints: [
          "Compute signed relative velocity v_A - v_B.",
          "Zero relative speed means separation stays unchanged.",
          "With nonzero separation and zero closing rate, no meeting occurs.",
        ],
      })
    }

    if (c.kind === "closing-distance" && c.scenario === "away") {
      const gap2h = c.sep + rel * 2
      const mcq = buildMcqOptions(
        id,
        `${gap2h} km`,
        [`${Math.abs(c.sep - rel * 2)} km`, `${rel * 2} km`, `${gap2h + 20} km`],
        rng,
      )
      return makeQuestion({
        id,
        lessonId: "tsd-relative-speed",
        difficulty: c.diff,
        type: "mcq",
        statement: `Cars start ${c.sep} km apart and drive directly away from each other at ${c.vA} km/h and ${c.vB} km/h. How far apart are they after 2 hours?`,
        options: mcq.options,
        answer: { kind: "mcq", correctOptionId: mcq.correctOptionId },
        solutionSteps: [
          {
            id: `${id}-s1`,
            title: "Add opposing separation rate",
            explanation: `Diverging rate = ${c.vA} + ${c.vB} = ${rel} km/h; after 2 h, separation = ${c.sep} + 2×${rel} = ${gap2h} km.`,
            latex: `${c.sep} + 2(${c.vA} + ${c.vB}) = ${gap2h}\\text{ km}`,
          },
        ],
        solutionSummary: `${gap2h} km apart after 2 hours.`,
        formulaIds: ["tsd-relative-velocity"],
        tags: ["relative-speed", "diverging"],
        hints: [
          "Objects driving in opposite directions away from each other increase their separation.",
          "Add speeds to get the rate separation grows: v_rel = v_A + v_B.",
          `Calculate ${c.sep} + 2 × (${c.vA} + ${c.vB}).`,
        ],
      })
    }

    const oppWrong = c.scenario === "pursuit" ? c.vA + c.vB : Math.abs(c.vA - c.vB)
    const mcq = buildMcqOptions(
      id,
      `${rel} km/h`,
      [`${oppWrong} km/h`, `${rel + 10} km/h`, `${Math.max(5, rel - 10)} km/h`],
      rng,
    )
    const dirPhrase =
      c.scenario === "toward" || c.scenario === "away"
        ? "opposite directions"
        : "the same direction"
    return makeQuestion({
      id,
      lessonId: "tsd-relative-speed",
      difficulty: c.diff,
      type: "mcq",
      statement: `Two trains move along parallel tracks in ${dirPhrase} at ${c.vA} km/h and ${c.vB} km/h. What is their relative speed magnitude?`,
      options: mcq.options,
      answer: { kind: "mcq", correctOptionId: mcq.correctOptionId },
      solutionSteps: [
        {
          id: `${id}-s1`,
          title: "Subtract signed collinear velocities",
          explanation: `For ${dirPhrase}, |v_A - v_B| = ${rel} km/h.`,
        },
      ],
      solutionSummary: `Relative speed magnitude is ${rel} km/h.`,
      formulaIds: ["tsd-relative-velocity"],
      tags: ["relative-speed"],
      hints: [
        "Assign + to one direction and - to the opposite direction.",
        "Apply |v_A - v_B|: opposite signs add magnitudes, same signs subtract.",
        dirPhrase === "opposite directions"
          ? `Add ${c.vA} + ${c.vB}.`
          : `Subtract |${c.vA} - ${c.vB}|.`,
      ],
    })
  })
}

function buildSpeedTimeRatioQuestions(rng: () => number): AptitudeQuestion[] {
  const questions: AptitudeQuestion[] = []
  const pctCases: [number, number, Difficulty][] = [
    [40, 50, "beginner"],
    [50, 40, "intermediate"],
    [60, 75, "intermediate"],
    [80, 60, "intermediate"],
    [30, 36, "beginner"],
  ]
  pctCases.forEach(([u, v, diff], i) => {
    const id = `q-tsd-ratio-${String(i + 1).padStart(2, "0")}`
    const res = solveSpeedTimeRatioChange({
      originalSpeed: u,
      newSpeed: v,
      speedUnit: "kmph",
    })
    const sol = res.solution!
    const ansPct = sol.answer.value.decimal
    const naivePct = Math.abs(Number((((v - u) / u) * 100).toFixed(2)))
    const mcq = buildMcqOptions(
      id,
      sol.answer.formatted,
      [
        `${naivePct} %`,
        `${Number((ansPct + 5).toFixed(2))} %`,
        `${Number(Math.max(2, ansPct - 4).toFixed(2))} %`,
      ],
      rng,
    )
    questions.push(
      makeQuestion({
        id,
        lessonId: "tsd-speed-time-ratios",
        difficulty: diff,
        type: "mcq",
        statement: `Over a fixed distance, a car changes its speed from ${u} km/h to ${v} km/h. By what percentage does its travel time ${res.data!.direction === "reduction" ? "decrease" : "increase"}?`,
        options: mcq.options,
        answer: { kind: "mcq", correctOptionId: mcq.correctOptionId },
        solutionSteps: sol.steps,
        solutionSummary: res.message,
        formulaIds: ["tsd-ratio-inverse"],
        tags: ["speed-time-ratios", "percentage"],
        hints: [
          "Travel time is inversely proportional to speed for a constant distance.",
          "Find t_new / t_old = u / v before converting to percent change.",
          `Evaluate |${u} - ${v}| / ${v} × 100%.`,
        ],
      }),
    )
  })

  // 5 Early/Late arrival cases
  const elCases: [number, number, number, number, Difficulty][] = [
    [40, 60, 30, 30, "intermediate"],
    [30, 40, 15, 15, "intermediate"],
    [24, 30, 10, 14, "advanced"],
    [45, 60, 20, 10, "advanced"],
    [12, 15, 20, 10, "intermediate"],
  ]
  elCases.forEach(([u, v, lateMin, earlyMin, diff], i) => {
    const id = `q-tsd-ratio-${String(6 + i).padStart(2, "0")}`
    const res = solveEarlyLateArrival({
      slowSpeed: u,
      fastSpeed: v,
      speedUnit: "kmph",
      lateDuration: lateMin,
      earlyDuration: earlyMin,
      durationUnit: "min",
      outputDistanceUnit: "km",
    })
    const sol = res.solution!
    const dist = sol.answer.value.decimal
    if (i === 0) {
      questions.push(
        makeQuestion({
          id,
          lessonId: "tsd-speed-time-ratios",
          difficulty: diff,
          type: "unit-numeric",
          statement: `Traveling at ${u} km/h makes a commuter ${lateMin} min late; at ${v} km/h they arrive ${earlyMin} min early. Enter the route distance (with unit).`,
          answer: {
            kind: "unit-numeric",
            expected: sol.answer.value,
            unit: "km",
            dimension: "distance",
          },
          solutionSteps: sol.steps,
          solutionSummary: res.message,
          formulaIds: ["tsd-early-late-distance"],
          tags: ["speed-time-ratios", "early-late"],
          hints: [
            "Convert late and early offsets into hours and add them for the total time gap.",
            "Apply D = (a + b) u v / (v - u).",
            `Compute (${(lateMin + earlyMin) / 60} × ${u} × ${v}) / (${v} - ${u}).`,
          ],
        }),
      )
      return
    }

    const mcq = buildMcqOptions(
      id,
      sol.answer.formatted,
      [
        `${Number((dist + 15).toFixed(2))} km`,
        `${Number(Math.max(5, dist - 15).toFixed(2))} km`,
        `${Number((dist / 2).toFixed(2))} km`,
      ],
      rng,
    )
    questions.push(
      makeQuestion({
        id,
        lessonId: "tsd-speed-time-ratios",
        difficulty: diff,
        type: "mcq",
        statement: `Riding at ${u} km/h arrives ${lateMin} minutes late, while ${v} km/h arrives ${earlyMin} minutes early. What is the route distance?`,
        options: mcq.options,
        answer: { kind: "mcq", correctOptionId: mcq.correctOptionId },
        solutionSteps: sol.steps,
        solutionSummary: res.message,
        formulaIds: ["tsd-early-late-distance"],
        tags: ["speed-time-ratios", "early-late"],
        hints: [
          "The arrival difference between slow and fast trips is (late + early) minutes.",
          "Convert time gap to hours and apply D = (Δt × u × v) / (v - u).",
          `Δt = ${lateMin + earlyMin} min = ${(lateMin + earlyMin) / 60} h.`,
        ],
      }),
    )
  })

  return questions
}

function buildMeetingQuestions(rng: () => number): AptitudeQuestion[] {
  const cases: {
    scenario: "toward" | "pursuit" | "delayed-start"
    vA: number
    vB: number
    sep: number
    delay?: number
    diff: Difficulty
    type: QuestionType
  }[] = [
    { scenario: "toward", vA: 50, vB: 40, sep: 180, diff: "beginner", type: "unit-numeric" },
    { scenario: "pursuit", vA: 80, vB: 60, sep: 30, diff: "intermediate", type: "mcq" },
    { scenario: "delayed-start", vA: 40, vB: 60, sep: 0, delay: 1, diff: "advanced", type: "mcq" },
    { scenario: "toward", vA: 45, vB: 55, sep: 300, diff: "beginner", type: "mcq" },
    { scenario: "pursuit", vA: 90, vB: 75, sep: 60, diff: "intermediate", type: "mcq" },
    { scenario: "delayed-start", vA: 30, vB: 45, sep: 0, delay: 2, diff: "advanced", type: "mcq" },
    { scenario: "toward", vA: 64, vB: 56, sep: 360, diff: "beginner", type: "mcq" },
    { scenario: "pursuit", vA: 100, vB: 80, sep: 50, diff: "intermediate", type: "numeric" },
    { scenario: "delayed-start", vA: 48, vB: 72, sep: 0, delay: 1.5, diff: "advanced", type: "mcq" },
    { scenario: "toward", vA: 36, vB: 54, sep: 225, diff: "intermediate", type: "mcq" },
  ]

  return cases.map((c, i) => {
    const id = `q-tsd-meet-${String(i + 1).padStart(2, "0")}`
    const res = solveRelativeMotion({
      scenario: c.scenario,
      speedA: c.vA,
      speedB: c.vB,
      separation: c.sep,
      delayBHours: c.delay ?? 0,
      distanceUnit: "km",
      speedUnit: "kmph",
    })
    const sol = res.solution!
    const tAns = sol.answer.value.decimal

    const stmt =
      c.scenario === "toward"
        ? `Two vehicles ${c.sep} km apart depart simultaneously toward each other at ${c.vA} km/h and ${c.vB} km/h. After how long do they meet?`
        : c.scenario === "pursuit"
          ? `A pursuer at ${c.vA} km/h chases an object ${c.sep} km ahead moving in the same direction at ${c.vB} km/h. How long until catch-up?`
          : `Courier A departs at ${c.vA} km/h. Courier B starts from the same point ${c.delay} h later along the same road at ${c.vB} km/h. How many hours after B departs does B overtake A?`

    if (c.type === "unit-numeric") {
      return makeQuestion({
        id,
        lessonId: "tsd-meeting-overtaking",
        difficulty: c.diff,
        type: "unit-numeric",
        statement: `${stmt} Enter answer with time unit.`,
        answer: {
          kind: "unit-numeric",
          expected: sol.answer.value,
          unit: "h",
          dimension: "time",
        },
        solutionSteps: sol.steps,
        solutionSummary: res.message,
        formulaIds: ["tsd-meeting-time"],
        tags: ["meeting-overtaking"],
        hints: [
          "Equate the two position functions x_A(t) and x_B(t).",
          "Apply t = separation / relative_speed.",
          `Divide ${c.sep} by (${c.vA} + ${c.vB}).`,
        ],
      })
    }

    if (c.type === "numeric") {
      return makeQuestion({
        id,
        lessonId: "tsd-meeting-overtaking",
        difficulty: c.diff,
        type: "numeric",
        statement: `${stmt} Enter numeric value in hours.`,
        answer: { kind: "numeric", expected: sol.answer.value },
        solutionSteps: sol.steps,
        solutionSummary: res.message,
        formulaIds: ["tsd-meeting-time"],
        tags: ["meeting-overtaking"],
        hints: [
          "Compute closing speed along the same direction.",
          "Divide initial lead by (v_pursuer - v_leader).",
          `Divide ${c.sep} by (${c.vA} - ${c.vB}).`,
        ],
      })
    }

    const mcq = buildMcqOptions(
      id,
      sol.answer.formatted,
      [
        `${Number((tAns + 1).toFixed(2))} h`,
        `${Number(Math.max(0.25, tAns - 0.5).toFixed(2))} h`,
        `${Number((tAns * 2).toFixed(2))} h`,
      ],
      rng,
    )
    return makeQuestion({
      id,
      lessonId: "tsd-meeting-overtaking",
      difficulty: c.diff,
      type: "mcq",
      statement: stmt,
      options: mcq.options,
      answer: { kind: "mcq", correctOptionId: mcq.correctOptionId },
      solutionSteps: sol.steps,
      solutionSummary: res.message,
      formulaIds: ["tsd-meeting-time"],
      tags: ["meeting-overtaking", c.scenario],
      hints: [
        c.scenario === "delayed-start"
          ? "First find how far A travels during B's wait period."
          : "Identify relative closing speed.",
        "Divide effective initial gap by closing speed.",
        `Solve for nonnegative intersection time t = ${sol.answer.formatted}.`,
      ],
    })
  })
}

function buildTrainQuestions(rng: () => number): AptitudeQuestion[] {
  const cases: {
    scenario: "pole" | "platform" | "two-trains-opposite" | "two-trains-same"
    lA: number
    lB: number
    vA: number
    vB: number
    diff: Difficulty
    type?: QuestionType
  }[] = [
    { scenario: "pole", lA: 180, lB: 0, vA: 54, vB: 0, diff: "beginner", type: "unit-numeric" },
    { scenario: "platform", lA: 180, lB: 120, vA: 54, vB: 0, diff: "beginner", type: "mcq" },
    { scenario: "two-trains-opposite", lA: 150, lB: 250, vA: 54, vB: 90, diff: "intermediate", type: "mcq" },
    { scenario: "pole", lA: 250, lB: 0, vA: 90, vB: 0, diff: "beginner" },
    { scenario: "platform", lA: 240, lB: 260, vA: 72, vB: 0, diff: "intermediate" },
    { scenario: "two-trains-opposite", lA: 200, lB: 300, vA: 36, vB: 54, diff: "intermediate" },
    { scenario: "two-trains-same", lA: 200, lB: 160, vA: 72, vB: 36, diff: "intermediate" },
    { scenario: "platform", lA: 150, lB: 350, vA: 90, vB: 0, diff: "beginner" },
    { scenario: "pole", lA: 120, lB: 0, vA: 72, vB: 0, diff: "beginner" },
    { scenario: "two-trains-same", lA: 180, lB: 120, vA: 90, vB: 54, diff: "advanced" },
    { scenario: "platform", lA: 300, lB: 150, vA: 54, vB: 0, diff: "intermediate" },
    { scenario: "two-trains-opposite", lA: 120, lB: 180, vA: 63, vB: 45, diff: "intermediate" },
    { scenario: "two-trains-same", lA: 220, lB: 180, vA: 72, vB: 54, diff: "advanced" },
    { scenario: "platform", lA: 210, lB: 140, vA: 63, vB: 0, diff: "intermediate" },
    { scenario: "two-trains-opposite", lA: 160, lB: 200, vA: 54, vB: 54, diff: "intermediate" },
  ]

  return cases.map((c, i) => {
    const id = `q-tsd-train-${String(i + 1).padStart(2, "0")}`
    const res = solveTrainCrossing({
      scenario: c.scenario,
      lengthA: c.lA,
      obstacleOrLengthB: c.lB,
      lengthUnit: "m",
      speedA: c.vA,
      speedB: c.vB,
      speedUnit: "kmph",
    })
    const sol = res.solution!
    const sec = sol.answer.value.decimal

    const stmt =
      c.scenario === "pole"
        ? `A ${c.lA} m long train moves at ${c.vA} km/h. How long does it take to cross a stationary signal pole?`
        : c.scenario === "platform"
          ? `A ${c.lA} m long train travels at ${c.vA} km/h. How many seconds does it take to completely cross a ${c.lB} m platform?`
          : c.scenario === "two-trains-opposite"
            ? `Two trains (${c.lA} m at ${c.vA} km/h and ${c.lB} m at ${c.vB} km/h) run on parallel tracks in opposite directions. Find total crossing time.`
            : `Train A (${c.lA} m at ${c.vA} km/h) overtakes Train B (${c.lB} m at ${c.vB} km/h) moving in the same direction. Find total overtake time.`

    if (c.type === "unit-numeric") {
      return makeQuestion({
        id,
        lessonId: "tsd-trains",
        difficulty: c.diff,
        type: "unit-numeric",
        statement: `${stmt} Include seconds unit (s).`,
        answer: {
          kind: "unit-numeric",
          expected: sol.answer.value,
          unit: "s",
          dimension: "time",
        },
        solutionSteps: sol.steps,
        solutionSummary: res.message,
        formulaIds: ["tsd-train-platform", "tsd-kmph-to-mps"],
        tags: ["trains"],
        hints: [
          "Convert km/h to m/s first by multiplying by 5/18.",
          "Point crossing clears strictly L_train metres.",
          `Divide ${c.lA} m by ${(c.vA * 5) / 18} m/s.`,
        ],
      })
    }

    const mcq = buildMcqOptions(
      id,
      sol.answer.formatted,
      [
        `${Number(Math.max(1, sec - 4).toFixed(2))} s`,
        `${Number((sec + 5).toFixed(2))} s`,
        `${Number((c.lB > 0 ? Math.max(1, (c.lB / ((c.vA * 5) / 18))) : sec * 1.5).toFixed(2))} s`,
      ],
      rng,
    )
    return makeQuestion({
      id,
      lessonId: "tsd-trains",
      difficulty: c.diff,
      type: "mcq",
      statement: stmt,
      options: mcq.options,
      answer: { kind: "mcq", correctOptionId: mcq.correctOptionId },
      solutionSteps: sol.steps,
      solutionSummary: res.message,
      formulaIds: ["tsd-train-platform"],
      tags: ["trains", c.scenario],
      hints: [
        "Sum train length and obstacle/second-train length for full rear clearance.",
        "Convert relative speed from km/h into m/s via 5/18.",
        `Divide ${res.data!.requiredClearanceMeters} m by ${res.data!.relativeSpeedMps} m/s.`,
      ],
    })
  })
}

function buildBoatStreamQuestions(rng: () => number): AptitudeQuestion[] {
  const cases: {
    u: number
    c: number
    d: number
    dir: "downstream" | "upstream"
    diff: Difficulty
  }[] = [
    { u: 12, c: 3, d: 45, dir: "downstream", diff: "beginner" },
    { u: 12, c: 3, d: 45, dir: "upstream", diff: "beginner" },
    { u: 15, c: 5, d: 60, dir: "upstream", diff: "beginner" },
    { u: 14, c: 4, d: 54, dir: "downstream", diff: "beginner" },
    { u: 18, c: 6, d: 72, dir: "upstream", diff: "intermediate" },
    { u: 10, c: 2, d: 36, dir: "downstream", diff: "beginner" },
    { u: 16, c: 4, d: 48, dir: "upstream", diff: "intermediate" },
    { u: 20, c: 5, d: 75, dir: "downstream", diff: "beginner" },
    { u: 11, c: 3, d: 32, dir: "upstream", diff: "intermediate" },
    { u: 13, c: 2, d: 44, dir: "upstream", diff: "intermediate" },
  ]

  return cases.map((b, i) => {
    const id = `q-tsd-boat-${String(i + 1).padStart(2, "0")}`
    const res = solveBoatAndStream({
      boatSpeed: b.u,
      streamSpeed: b.c,
      speedUnit: "kmph",
      distance: b.d,
      distanceUnit: "km",
      direction: b.dir,
    })
    const sol = res.solution!
    const tVal = sol.answer.value.decimal
    const wrongOpp = Number((b.d / (b.dir === "downstream" ? b.u - b.c : b.u + b.c)).toFixed(2))
    const mcq = buildMcqOptions(
      id,
      sol.answer.formatted,
      [
        `${wrongOpp} h`,
        `${Number((b.d / b.u).toFixed(2))} h`,
        `${Number((tVal + 1.5).toFixed(2))} h`,
      ],
      rng,
    )
    return makeQuestion({
      id,
      lessonId: "tsd-boats-streams",
      difficulty: b.diff,
      type: "mcq",
      statement: `A boat travels at ${b.u} km/h in still water on a river with a ${b.c} km/h current. How long does a ${b.d} km ${b.dir} journey take?`,
      options: mcq.options,
      answer: { kind: "mcq", correctOptionId: mcq.correctOptionId },
      solutionSteps: sol.steps,
      solutionSummary: res.message,
      formulaIds: ["tsd-boat-stream"],
      tags: ["boats-streams", b.dir],
      hints: [
        b.dir === "downstream"
          ? "Downstream speed adds current velocity (u + c)."
          : "Upstream speed subtracts current velocity (u - c).",
        "Divide distance by effective ground speed.",
        `Divide ${b.d} km by ${b.dir === "downstream" ? b.u + b.c : b.u - b.c} km/h.`,
      ],
    })
  })
}

function buildRaceQuestions(rng: () => number): AptitudeQuestion[] {
  const cases: {
    len: number
    vA: number
    vB: number
    headB: number
    diff: Difficulty
  }[] = [
    { len: 100, vA: 10, vB: 8, headB: 0, diff: "beginner" },
    { len: 200, vA: 10, vB: 9, headB: 0, diff: "beginner" },
    { len: 400, vA: 8, vB: 6, headB: 0, diff: "intermediate" },
    { len: 200, vA: 8, vB: 7, headB: 32, diff: "advanced" },
    { len: 500, vA: 10, vB: 8, headB: 50, diff: "advanced" },
    { len: 150, vA: 15, vB: 12, headB: 0, diff: "beginner" },
    { len: 300, vA: 12, vB: 10, headB: 0, diff: "intermediate" },
    { len: 100, vA: 5, vB: 4, headB: 10, diff: "advanced" },
    { len: 600, vA: 12, vB: 10, headB: 0, diff: "intermediate" },
    { len: 250, vA: 10, vB: 9, headB: 0, diff: "intermediate" },
  ]

  return cases.map((r, i) => {
    const id = `q-tsd-race-${String(i + 1).padStart(2, "0")}`
    const res = solveLinearRace({
      raceLength: r.len,
      distanceUnit: "m",
      speedA: r.vA,
      speedB: r.vB,
      speedUnit: "mps",
      headStartB: r.headB,
    })
    const sol = res.solution!
    const m = sol.answer.value.decimal
    const mcq = buildMcqOptions(
      id,
      sol.answer.formatted,
      [
        `${Number((m + 10).toFixed(2))} m`,
        `${Number(Math.max(1, m - 5).toFixed(2))} m`,
        `${Number((r.len * 0.25).toFixed(2))} m`,
      ],
      rng,
    )
    const headTxt =
      r.headB > 0 ? ` Runner B is given a ${r.headB} m head start.` : ""
    return makeQuestion({
      id,
      lessonId: "tsd-races",
      difficulty: r.diff,
      type: "mcq",
      statement: `In a ${r.len} m race, Runner A runs at ${r.vA} m/s and Runner B at ${r.vB} m/s.${headTxt} By what distance does Runner ${res.data!.winner} win?`,
      options: mcq.options,
      answer: { kind: "mcq", correctOptionId: mcq.correctOptionId },
      solutionSteps: sol.steps,
      solutionSummary: res.message,
      formulaIds: ["tsd-time"],
      tags: ["races"],
      hints: [
        "Calculate the finish time from each runner's actual remaining distance.",
        "Evaluate the trailing runner's distance covered at the winner's finish instant.",
        `Winner ${res.data!.winner} finishes in ${res.data!.winningTimeSeconds} s with margin ${sol.answer.formatted}.`,
      ],
    })
  })
}

function buildCircularTrackQuestions(rng: () => number): AptitudeQuestion[] {
  const cases: {
    c: number
    vA: number
    vB: number
    dir: "same" | "opposite"
    startB: number
    diff: Difficulty
  }[] = [
    { c: 400, vA: 6, vB: 4, dir: "same", startB: 0, diff: "intermediate" },
    { c: 400, vA: 6, vB: 4, dir: "opposite", startB: 0, diff: "beginner" },
    { c: 600, vA: 8, vB: 5, dir: "same", startB: 0, diff: "intermediate" },
    { c: 600, vA: 7, vB: 5, dir: "opposite", startB: 0, diff: "beginner" },
    { c: 600, vA: 9, vB: 6, dir: "same", startB: 180, diff: "advanced" },
    { c: 800, vA: 10, vB: 6, dir: "same", startB: 0, diff: "intermediate" },
    { c: 500, vA: 12, vB: 8, dir: "opposite", startB: 0, diff: "beginner" },
    { c: 1200, vA: 15, vB: 9, dir: "same", startB: 0, diff: "intermediate" },
    { c: 900, vA: 11, vB: 7, dir: "opposite", startB: 0, diff: "beginner" },
    { c: 400, vA: 10, vB: 5, dir: "same", startB: 150, diff: "advanced" },
  ]

  return cases.map((c, i) => {
    const id = `q-tsd-circ-${String(i + 1).padStart(2, "0")}`
    const res = solveCircularTrack({
      circumference: c.c,
      distanceUnit: "m",
      speedA: c.vA,
      speedB: c.vB,
      speedUnit: "mps",
      direction: c.dir,
      startB: c.startB,
    })
    const sol = res.solution!
    const tVal = sol.answer.value.decimal
    const mcq = buildMcqOptions(
      id,
      sol.answer.formatted,
      [
        `${Number((c.c / (c.dir === "same" ? c.vA + c.vB : Math.abs(c.vA - c.vB))).toFixed(2))} s`,
        `${Number((tVal + 20).toFixed(2))} s`,
        `${Number(Math.max(5, tVal - 15).toFixed(2))} s`,
      ],
      rng,
    )
    const startNote =
      c.startB > 0
        ? ` Runner B starts ${c.startB} m ahead of A.`
        : " Both start together at the starting line."
    return makeQuestion({
      id,
      lessonId: "tsd-circular-tracks",
      difficulty: c.diff,
      type: "mcq",
      statement: `On a ${c.c} m circular track, Runner A (${c.vA} m/s) and Runner B (${c.vB} m/s) run in ${c.dir === "same" ? "the same direction" : "opposite directions"}.${startNote} When do they first meet?`,
      options: mcq.options,
      answer: { kind: "mcq", correctOptionId: mcq.correctOptionId },
      solutionSteps: sol.steps,
      solutionSummary: res.message,
      formulaIds: ["tsd-circular-meeting"],
      tags: ["circular-tracks", c.dir],
      hints: [
        "Determine the modular closing arc between the runners.",
        c.dir === "same"
          ? "Same-direction relative speed is |v_A - v_B|."
          : "Opposite-direction relative speed is v_A + v_B.",
        `Divide the closing gap by ${res.data!.relativeSpeedMps} m/s.`,
      ],
    })
  })
}

function buildMixedJourneyQuestions(rng: () => number): AptitudeQuestion[] {
  const qs: AptitudeQuestion[] = []
  const multiLegs = [
    { d1: 60, v1: 30, rest: 30, d2: 90, v2: 45, diff: "intermediate" as const },
    { d1: 120, v1: 60, rest: 60, d2: 120, v2: 40, diff: "advanced" as const },
    { d1: 150, v1: 50, rest: 30, d2: 100, v2: 40, diff: "advanced" as const },
    { d1: 80, v1: 40, rest: 0, d2: 120, v2: 60, diff: "intermediate" as const },
    { d1: 100, v1: 50, rest: 45, d2: 90, v2: 60, diff: "advanced" as const },
  ]
  multiLegs.forEach((m, i) => {
    const id = `q-tsd-mix-${String(i + 1).padStart(2, "0")}`
    const outcome = solveJourneySegments([
      { id: "m1", kind: "travel", distance: m.d1, distanceUnit: "km", speed: m.v1, speedUnit: "kmph" },
      ...(m.rest > 0 ? [{ id: "r", kind: "rest" as const, restDuration: m.rest, restDurationUnit: "min" as const }] : []),
      { id: "m2", kind: "travel", distance: m.d2, distanceUnit: "km", speed: m.v2, speedUnit: "kmph" },
    ])
    const sol = outcome.solution!
    const ansNum = sol.answer.value.decimal

    if (i === 0) {
      qs.push(
        makeQuestion({
          id,
          lessonId: "tsd-mixed-journeys",
          difficulty: m.diff,
          type: "multi-step-guided",
          statement: `A coach covers ${m.d1} km at ${m.v1} km/h, pauses ${m.rest} minutes, and covers ${m.d2} km at ${m.v2} km/h. Compute (1) total distance, (2) total elapsed hours, and enter the final overall average speed (with unit km/h).`,
          answer: {
            kind: "multi-step-guided",
            subQuestions: [
              {
                id: "total-dist",
                prompt: "Total distance (km)",
                expected: serializeRational(parseDecimalOrFraction(m.d1 + m.d2)),
                unit: "km",
                dimension: "distance",
              },
              {
                id: "total-hours",
                prompt: "Total elapsed duration (h)",
                expected: serializeRational(parseDecimalOrFraction(outcome.data!.totalElapsedTimeHours)),
                unit: "h",
                dimension: "time",
              },
            ],
            finalExpected: sol.answer.value,
            unit: "kmph",
            dimension: "speed",
          },
          solutionSteps: sol.steps,
          solutionSummary: outcome.message,
          formulaIds: ["tsd-average-speed"],
          tags: ["mixed-journeys", "multi-step"],
          hints: [
            "Compute each leg's duration and add resting time.",
            "Include rest time in total elapsed hours.",
            `Divide ${m.d1 + m.d2} km by ${outcome.data!.totalElapsedTimeHours} h.`,
          ],
        }),
      )
      return
    }

    const mcq = buildMcqOptions(
      id,
      sol.answer.formatted,
      [
        `${Number((outcome.data!.movingAverageSpeedKmph ?? ansNum + 5).toFixed(2))} km/h`,
        `${Number(((m.v1 + m.v2) / 2).toFixed(2))} km/h`,
        `${Number((ansNum + 6).toFixed(2))} km/h`,
      ],
      rng,
    )
    qs.push(
      makeQuestion({
        id,
        lessonId: "tsd-mixed-journeys",
        difficulty: m.diff,
        type: "mcq",
        statement: `A van drives ${m.d1} km at ${m.v1} km/h${m.rest > 0 ? `, rests ${m.rest} min,` : ""} and drives ${m.d2} km at ${m.v2} km/h. Find the overall average speed.`,
        options: mcq.options,
        answer: { kind: "mcq", correctOptionId: mcq.correctOptionId },
        solutionSteps: sol.steps,
        solutionSummary: outcome.message,
        formulaIds: ["tsd-average-speed"],
        tags: ["mixed-journeys"],
        hints: [
          "Track both moving durations and rest periods.",
          "Average speed = Total distance / Total elapsed time.",
          `Total distance = ${m.d1 + m.d2} km, Total time = ${outcome.data!.totalElapsedTimeHours} h.`,
        ],
      }),
    )
  })

  // 5 more mixed delayed-start / return / train+person algebraic problems
  const extraMix = [
    { d: 180, v1: 45, v2: 60, diff: "advanced" as const },
    { d: 240, v1: 60, v2: 80, diff: "intermediate" as const },
    { d: 120, v1: 40, v2: 60, diff: "intermediate" as const },
    { d: 300, v1: 75, v2: 50, diff: "advanced" as const },
    { d: 150, v1: 50, v2: 75, diff: "intermediate" as const },
  ]
  extraMix.forEach((em, idx) => {
    const id = `q-tsd-mix-${String(6 + idx).padStart(2, "0")}`
    const res = solveEqualDistanceAverage({ speedA: em.v1, speedB: em.v2, speedUnit: "kmph" })
    const sol = res.solution!
    const ansNum = sol.answer.value.decimal
    const mcq = buildMcqOptions(
      id,
      sol.answer.formatted,
      [
        `${Number(((em.v1 + em.v2) / 2).toFixed(2))} km/h`,
        `${Number((ansNum + 4).toFixed(2))} km/h`,
        `${Number(Math.max(5, ansNum - 6).toFixed(2))} km/h`,
      ],
      rng,
    )
    qs.push(
      makeQuestion({
        id,
        lessonId: "tsd-mixed-journeys",
        difficulty: em.diff,
        type: "mcq",
        statement: `A delivery truck completes an outbound ${em.d} km trip at ${em.v1} km/h and immediately returns along the same ${em.d} km route at ${em.v2} km/h. What is the overall average speed?`,
        options: mcq.options,
        answer: { kind: "mcq", correctOptionId: mcq.correctOptionId },
        solutionSteps: sol.steps,
        solutionSummary: res.message,
        formulaIds: ["tsd-equal-distance-avg", "tsd-average-speed"],
        tags: ["mixed-journeys", "return-trip"],
        hints: [
          "Sum total round-trip distance 2D and total round-trip time.",
          "Outbound and return distances are identical, so 2ab/(a+b) matches sum(d)/sum(t).",
          `Evaluate (2 × ${em.v1} × ${em.v2}) / (${em.v1} + ${em.v2}).`,
        ],
      }),
    )
  })

  return qs
}

export function buildCanonicalTsdQuestionBank(seed = 20262401): AptitudeQuestion[] {
  const rng = createSeededRng(seed)
  return [
    ...buildFundamentalsQuestions(rng), // 10
    ...buildUnitConversionQuestions(rng), // 10
    ...buildAverageSpeedQuestions(rng), // 15
    ...buildRelativeSpeedQuestions(rng), // 10
    ...buildSpeedTimeRatioQuestions(rng), // 10
    ...buildMeetingQuestions(rng), // 10
    ...buildTrainQuestions(rng), // 15
    ...buildBoatStreamQuestions(rng), // 10
    ...buildRaceQuestions(rng), // 10
    ...buildCircularTrackQuestions(rng), // 10
    ...buildMixedJourneyQuestions(rng), // 10
  ]
}

export const tsdQuestionBank: readonly AptitudeQuestion[] =
  buildCanonicalTsdQuestionBank(20262401)

export function filterTsdQuestions(options: {
  lessonId?: string
  difficulty?: Difficulty
  count?: number
  seed?: number
}): AptitudeQuestion[] {
  let pool = [...tsdQuestionBank]
  if (options.lessonId && options.lessonId !== "all") {
    pool = pool.filter((q) => q.lessonId === options.lessonId)
  }
  if (options.difficulty && (options.difficulty as string) !== "all") {
    pool = pool.filter((q) => q.difficulty === options.difficulty)
  }
  if (options.seed !== undefined && pool.length > 1) {
    const rng = createSeededRng(options.seed)
    for (let i = pool.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1))
      const tmp = pool[i]!
      pool[i] = pool[j]!
      pool[j] = tmp
    }
  }
  if (options.count !== undefined && options.count > 0) {
    return pool.slice(0, Math.min(options.count, pool.length))
  }
  return pool
}

export function findTsdQuestionById(id: string): AptitudeQuestion | undefined {
  return tsdQuestionBank.find((q) => q.id === id)
}
