import { describe, expect, it } from "vitest"
import {
  buildCanonicalTsdQuestionBank,
  buildConstantMotionScenario,
  buildRelativeMotionScenario,
  buildTrainCrossingScenario,
  cmpRat,
  convertQuantityRational,
  convertQuantityWithSteps,
  evaluateAptitudeAnswer,
  evaluateMotionAtTime,
  filterTsdQuestions,
  findAptitudeLesson,
  findAptitudeTopic,
  findWorkedExampleById,
  fromBaseUnit,
  getAptitudeCurriculumSummary,
  parseDecimalOrFraction,
  parseFlexibleQuantityInput,
  positiveModuloNumber,
  rat,
  serializeRational,
  solveBasicMotion,
  solveBoatAndStream,
  solveCircularTrack,
  solveEarlyLateArrival,
  solveEqualDistanceAverage,
  solveEqualTimeAverage,
  solveJourneySegments,
  solveLinearRace,
  solveRelativeMotion,
  solveSpeedTimeRatioChange,
  solveTrainCrossing,
  toBaseUnit,
  tsdFormulas,
  tsdLessons,
  tsdQuestionBank,
  tsdWorkedExamples,
  stripQuestionSecrets,
} from "../../index"

describe("Phase 24.0 + 24.2.01 — @rabit/aptitude-engine Mathematical Fixtures (A–P)", () => {
  it("Fixture A — Basic distance (60 km/h × 2.5 h = 150 km)", () => {
    const res = solveBasicMotion({
      solveFor: "distance",
      speed: 60,
      speedUnit: "kmph",
      time: 2.5,
      timeUnit: "h",
      distanceUnit: "km",
    })
    expect(res.status).toBe("valid")
    expect(res.solution?.answer.value.decimal).toBe(150)
    expect(res.solution?.answer.formatted).toBe("150 km")
  })

  it("Fixture B — Exact unit conversion (72 km/h = 20 m/s, 15 m/s = 54 km/h)", () => {
    const c1 = convertQuantityWithSteps(72, "kmph", "mps")
    expect(c1.answer.value.exactString).toBe("20")
    expect(c1.answer.formatted).toBe("20 m/s")

    const c2 = convertQuantityWithSteps(15, "mps", "kmph")
    expect(c2.answer.value.exactString).toBe("54")
    expect(c2.answer.formatted).toBe("54 km/h")
  })

  it("Fixture C & D — Equal-distance (40 km/h) vs Equal-time (45 km/h) average speed", () => {
    const c = solveEqualDistanceAverage({ speedA: 30, speedB: 60 })
    expect(c.status).toBe("valid")
    expect(c.data?.averageSpeed).toBe(40)

    const d = solveEqualTimeAverage({ speedA: 30, speedB: 60 })
    expect(d.status).toBe("valid")
    expect(d.data?.averageSpeed).toBe(45)
  })

  it("Fixture E, F, G — Meeting (2h), Pursuit (1.5h), Delayed Departure (2h at 120km)", () => {
    const e = solveRelativeMotion({
      scenario: "toward",
      speedA: 50,
      speedB: 40,
      separation: 180,
    })
    expect(e.status).toBe("valid")
    expect(e.data?.meetingTimeHours).toBe(2)
    expect(e.data?.distanceAKm).toBe(100)
    expect(e.data?.distanceBKm).toBe(80)

    const f = solveRelativeMotion({
      scenario: "pursuit",
      speedA: 80,
      speedB: 60,
      separation: 30,
    })
    expect(f.status).toBe("valid")
    expect(f.data?.meetingTimeHours).toBe(1.5)

    const g = solveRelativeMotion({
      scenario: "delayed-start",
      speedA: 40,
      speedB: 60,
      separation: 0,
      delayBHours: 1,
    })
    expect(g.status).toBe("valid")
    expect(g.data?.initialLeadKm).toBe(40)
    expect(g.data?.meetingTimeHours).toBe(2)
    expect(g.data?.meetingPositionKm).toBe(120)
  })

  it("Fixture H, I, J — Train pole (12s), platform (20s), opposite trains (10s)", () => {
    const h = solveTrainCrossing({
      scenario: "pole",
      lengthA: 180,
      speedA: 54,
    })
    expect(h.data?.crossingSeconds).toBe(12)

    const i = solveTrainCrossing({
      scenario: "platform",
      lengthA: 180,
      obstacleOrLengthB: 120,
      speedA: 54,
    })
    expect(i.data?.crossingSeconds).toBe(20)

    const j = solveTrainCrossing({
      scenario: "two-trains-opposite",
      lengthA: 150,
      obstacleOrLengthB: 250,
      speedA: 54,
      speedB: 90,
    })
    expect(j.data?.crossingSeconds).toBe(10)
  })

  it("Fixture K — Boats & Streams (Downstream 15 km/h 3h, Upstream 9 km/h 5h)", () => {
    const k = solveBoatAndStream({
      boatSpeed: 12,
      streamSpeed: 3,
      distance: 45,
      direction: "both",
    })
    expect(k.status).toBe("valid")
    expect(k.data?.downstreamSpeedKmph).toBe(15)
    expect(k.data?.upstreamSpeedKmph).toBe(9)
    expect(k.data?.downstreamTimeHours).toBe(3)
    expect(k.data?.upstreamTimeHours).toBe(5)
  })

  it("Fixture L & M — Linear race (10s, 20m margin) & Circular track (200s / 40s)", () => {
    const l = solveLinearRace({
      raceLength: 100,
      speedA: 10,
      speedB: 8,
    })
    expect(l.data?.winner).toBe("A")
    expect(l.data?.winningTimeSeconds).toBe(10)
    expect(l.data?.winningMarginMeters).toBe(20)

    const mSame = solveCircularTrack({
      circumference: 400,
      speedA: 6,
      speedB: 4,
      direction: "same",
    })
    expect(mSame.data?.firstMeetingSeconds).toBe(200)
    expect(mSame.data?.firstStartLineReturnSeconds).toBe(200)

    const mOpp = solveCircularTrack({
      circumference: 400,
      speedA: 6,
      speedB: 4,
      direction: "opposite",
    })
    expect(mOpp.data?.firstMeetingSeconds).toBe(40)
    expect(mOpp.data?.firstStartLineReturnSeconds).toBe(200)
  })

  it("Fixture N, O, P — Rest intervals (45 km/h), Speed increase (20%), Early/Late (120km, 2.5h)", () => {
    const n = solveJourneySegments([
      { id: "1", kind: "travel", distance: 120, distanceUnit: "km", speed: 60, speedUnit: "kmph" },
      { id: "2", kind: "rest", restDuration: 30, restDurationUnit: "min" },
      { id: "3", kind: "travel", distance: 60, distanceUnit: "km", speed: 40, speedUnit: "kmph" },
    ])
    expect(n.status).toBe("valid")
    expect(n.data?.totalDistanceKm).toBe(180)
    expect(n.data?.totalElapsedTimeHours).toBe(4)
    expect(n.data?.overallAverageSpeedKmph).toBe(45)

    const o = solveSpeedTimeRatioChange({
      originalSpeed: 40,
      newSpeed: 50,
    })
    expect(o.data?.speedChangePercent).toBe(25)
    expect(o.data?.timeChangePercent).toBe(20)
    expect(o.data?.direction).toBe("reduction")

    const p = solveEarlyLateArrival({
      slowSpeed: 40,
      fastSpeed: 60,
      lateDuration: 30,
      earlyDuration: 30,
      durationUnit: "min",
    })
    expect(p.data?.distanceKm).toBe(120)
    expect(p.data?.scheduledHours).toBe(2.5)
  })
})

describe("Edge cases, input rejection & exact evaluation", () => {
  it("handles zero distance, zero time, zero speed, and rejects negative/non-finite inputs", () => {
    expect(
      solveBasicMotion({ solveFor: "distance", speed: 0, time: 5 }).data?.distanceMeters,
    ).toBe(0)
    expect(
      solveBasicMotion({ solveFor: "distance", speed: 50, time: 0 }).data?.distanceMeters,
    ).toBe(0)
    expect(
      solveBasicMotion({ solveFor: "speed", distance: 100, time: 0 }).status,
    ).toBe("invalid_input")
    expect(
      solveBasicMotion({ solveFor: "time", distance: 100, speed: 0 }).status,
    ).toBe("invalid_input")
    expect(
      solveBasicMotion({ solveFor: "distance", speed: -10, time: 2 }).status,
    ).toBe("invalid_input")
    expect(
      solveBasicMotion({ solveFor: "distance", speed: Number.NaN, time: 2 }).status,
    ).toBe("invalid_input")
    expect(
      solveBasicMotion({ solveFor: "distance", speed: Number.POSITIVE_INFINITY, time: 2 }).status,
    ).toBe("invalid_input")
    expect(
      solveBasicMotion({ solveFor: "distance", speed: "abc", time: 2 }).status,
    ).toBe("invalid_input")
  })

  it("handles equal velocities, diverging objects, coincident start, and impossible upstream/head-start cases", () => {
    expect(
      solveRelativeMotion({
        scenario: "equal-speed",
        speedA: 50,
        speedB: 50,
        separation: 20,
      }).status,
    ).toBe("no_future_meeting")

    expect(
      solveRelativeMotion({
        scenario: "away",
        speedA: 40,
        speedB: 50,
        separation: 20,
      }).status,
    ).toBe("no_future_meeting")

    expect(
      solveRelativeMotion({
        scenario: "toward",
        speedA: 40,
        speedB: 50,
        separation: 0,
      }).data?.meetingTimeHours,
    ).toBe(0)

    expect(
      solveBoatAndStream({
        boatSpeed: 5,
        streamSpeed: 5,
        distance: 20,
        direction: "upstream",
      }).status,
    ).toBe("no_solution")

    expect(
      solveBoatAndStream({
        boatSpeed: 4,
        streamSpeed: 6,
        distance: 20,
        direction: "upstream",
      }).status,
    ).toBe("no_solution")

    expect(
      solveLinearRace({
        raceLength: 100,
        speedA: 10,
        speedB: 8,
        headStartB: 100,
      }).status,
    ).toBe("invalid_input")

    expect(
      solveTrainCrossing({
        scenario: "platform",
        lengthA: 150,
        obstacleOrLengthB: 0,
        speedA: 54,
      }).status,
    ).toBe("invalid_input")
  })

  it("evaluates unit-equivalent answers and rejects incompatible dimensions", () => {
    const qHalfHour = tsdQuestionBank.find((q) => q.id === "q-tsd-unit-03")!
    expect(
      evaluateAptitudeAnswer(qHalfHour, {
        questionId: qHalfHour.id,
        response: "1/2 hour",
      }).correct,
    ).toBe(false) // q-tsd-unit-03 is 90 minutes = 1.5 hours!
    expect(
      evaluateAptitudeAnswer(qHalfHour, {
        questionId: qHalfHour.id,
        response: "90 min",
      }).correct,
    ).toBe(true)
    expect(
      evaluateAptitudeAnswer(qHalfHour, {
        questionId: qHalfHour.id,
        response: "3/2 hour",
      }).correct,
    ).toBe(true)

    const qSpeed = tsdQuestionBank.find((q) => q.id === "q-tsd-unit-01")!
    expect(
      evaluateAptitudeAnswer(qSpeed, {
        questionId: qSpeed.id,
        response: "72 km/h",
      }).correct,
    ).toBe(true)
    const dimMismatch = evaluateAptitudeAnswer(qSpeed, {
      questionId: qSpeed.id,
      response: "20 km",
    })
    expect(dimMismatch.correct).toBe(false)
    expect(dimMismatch.dimensionMismatch).toBe(true)

    // Flexible parser: 2 hours 30 minutes == 2.5 hours
    const parsedMixed = parseFlexibleQuantityInput("2 hours 30 minutes", "time")
    expect(parsedMixed).not.toBeNull()
    expect(
      serializeRational(convertQuantityRational(parsedMixed!.value, parsedMixed!.unit, "h"))
        .decimal,
    ).toBe(2.5)
  })
})

describe("Property tests, curriculum registry, 36 examples & 120 questions", () => {
  it("verifies unit conversion round trips & physical consistency across motion engine", () => {
    for (const val of [1, 12.5, 54, 72, 108]) {
      const r = parseDecimalOrFraction(val)
      const round = convertQuantityRational(
        convertQuantityRational(r, "kmph", "mps"),
        "mps",
        "kmph",
      )
      expect(cmpRat(r, round)).toBe(0)
    }

    const baseDist = convertQuantityRational(rat(1n, 1n), "mi", "m")
    expect(serializeRational(baseDist).decimal).toBe(1609.344)

    // Meeting positions match at meeting time
    const scenario = buildRelativeMotionScenario({
      scenario: "toward",
      speedAKmph: 50,
      speedBKmph: 40,
      separationKm: 180,
      meetingTimeHours: 2,
    })
    const snap = evaluateMotionAtTime(scenario, 7200)
    expect(Math.abs(snap.entities[0]!.positionMeters - snap.entities[1]!.positionMeters)).toBeLessThan(1e-6)

    // Train rear-clearance corresponds to rear >= obstacle end
    const trainSc = buildTrainCrossingScenario({
      scenario: "platform",
      lengthAM: 180,
      lengthBM: 120,
      speedAKmph: 54,
      speedBKmph: 0,
      crossingSeconds: 20,
    })
    const trainEnd = evaluateMotionAtTime(trainSc, 20)
    expect(Math.round(trainEnd.entities[0]!.rearMeters)).toBe(120)

    // Constant motion model d = v * t
    const constSc = buildConstantMotionScenario({ speedKmph: 60, durationHours: 2 })
    expect(Math.round(evaluateMotionAtTime(constSc, 3600).entities[0]!.positionMeters)).toBe(60_000)

    // Positive modulo keeps circular track positions in [0, C)
    expect(positiveModuloNumber(-50, 400)).toBe(350)
    expect(positiveModuloNumber(450, 400)).toBe(50)

    // Rational serialization contains no raw BigInt
    expect(() => JSON.stringify(serializeRational(fromBaseUnit(toBaseUnit(rat(3n, 2n), "h"), "s")))).not.toThrow()
  })

  it("verifies registry consistency, 15 formulas, 36 worked examples, and 120 deterministic questions", () => {
    const topic = findAptitudeTopic("time-speed-distance")
    expect(topic?.published).toBe(true)
    expect(tsdLessons).toHaveLength(12)
    expect(findAptitudeLesson("tsd-trains")?.href).toBe(
      "/aptitude/non-verbal/quantitative/time-speed-distance/trains",
    )
    expect(tsdFormulas).toHaveLength(15)
    expect(tsdWorkedExamples).toHaveLength(36)
    expect(findWorkedExampleById("tsd-train-001")?.answer.formatted).toBe("20 s")

    const summary = getAptitudeCurriculumSummary()
    expect(summary.publishedTopicsCount).toBe(1)
    expect(summary.publishedLessonsCount).toBe(12)

    expect(tsdQuestionBank).toHaveLength(120)
    const bankCopy = buildCanonicalTsdQuestionBank(20262401)
    expect(bankCopy.map((q) => q.id)).toEqual(tsdQuestionBank.map((q) => q.id))

    const ids = new Set<string>()
    for (const q of tsdQuestionBank) {
      expect(ids.has(q.id)).toBe(false)
      ids.add(q.id)

      if (q.options) {
        const optLabels = new Set(q.options.map((o) => o.label))
        expect(optLabels.size).toBe(q.options.length)
        if (q.answer.kind === "mcq" || q.answer.kind === "formula-selection") {
          const correctOptId = q.answer.correctOptionId
          const matches = q.options.filter((o) => o.id === correctOptId)
          expect(matches).toHaveLength(1)
          const evalOutcome = evaluateAptitudeAnswer(q, {
            questionId: q.id,
            response: correctOptId,
          })
          expect(evalOutcome.correct).toBe(true)
        }
      }

      const stripped = stripQuestionSecrets(q, false)
      expect("answer" in stripped).toBe(false)
      expect("solutionSteps" in stripped).toBe(false)
    }

    expect(filterTsdQuestions({ lessonId: "tsd-average-speed" })).toHaveLength(15)
    expect(filterTsdQuestions({ lessonId: "tsd-trains" })).toHaveLength(15)
  })
})
