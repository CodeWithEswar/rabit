import type {
  AnyUnit,
  Difficulty,
  SolutionStep,
  WorkedExampleDefinition,
} from "../../core/contracts"
import { parseDecimalOrFraction, serializeRational } from "../../core/rational"
import { buildQuantityAnswer } from "../../core/units"

function ex(params: {
  id: string
  lessonId: string
  title: string
  difficulty: Difficulty
  statement: string
  given: readonly string[]
  required: string
  formulaId: string
  steps: readonly {
    id: string
    title: string
    explanation: string
    latex?: string
  }[]
  answerVal: number | string
  answerUnit: AnyUnit
  verification: string
  alternativeMethod?: string
}): WorkedExampleDefinition {
  const ratVal = parseDecimalOrFraction(params.answerVal)
  return {
    id: params.id,
    topicId: "time-speed-distance",
    lessonId: params.lessonId,
    title: params.title,
    difficulty: params.difficulty,
    statement: params.statement,
    given: params.given,
    required: params.required,
    formulaId: params.formulaId,
    steps: params.steps.map(
      (s): SolutionStep => ({
        ...s,
        formulaId: params.formulaId,
      }),
    ),
    answer: buildQuantityAnswer(ratVal, params.answerUnit, 4),
    verification: params.verification,
    alternativeMethod: params.alternativeMethod,
  }
}

export const tsdWorkedExamples: readonly WorkedExampleDefinition[] = [
  // Lesson 1: Introduction (3)
  ex({
    id: "ex-tsd-intro-1",
    lessonId: "tsd-introduction",
    title: "Highway cruise distance",
    difficulty: "beginner",
    statement: "A car travels at a constant speed of 60 km/h for 2 hours. Calculate the total distance covered.",
    given: ["Speed v = 60 km/h", "Time t = 2 h"],
    required: "Total distance covered d in km",
    formulaId: "tsd-distance",
    steps: [
      { id: "i1-1", title: "Confirm consistent units", explanation: "Speed is in km/h and time is in hours, so multiplication yields km directly." },
      { id: "i1-2", title: "Multiply speed by time", explanation: "d = 60 × 2 = 120 km.", latex: "d = 60 \\times 2 = 120\\text{ km}" },
    ],
    answerVal: 120,
    answerUnit: "km",
    verification: "Check: 120 km / 2 h = 60 km/h.",
  }),
  ex({
    id: "ex-tsd-intro-2",
    lessonId: "tsd-introduction",
    title: "Round-trip distance vs. displacement",
    difficulty: "intermediate",
    statement: "A courier rides 18 km east in 36 minutes, turns around, and returns 18 km west along the same straight road in 54 minutes. Find the courier's average scalar speed across the round trip.",
    given: ["Outbound distance = 18 km in 36 min", "Return distance = 18 km in 54 min"],
    required: "Average scalar speed v_avg in km/h",
    formulaId: "tsd-average-speed",
    steps: [
      { id: "i2-1", title: "Sum path lengths (not displacement)", explanation: "Displacement is zero, but scalar distance is 18 + 18 = 36 km.", latex: "d_{\\text{total}} = 18 + 18 = 36\\text{ km}" },
      { id: "i2-2", title: "Sum total time in hours", explanation: "Total minutes = 36 + 54 = 90 min = 1.5 h.", latex: "t_{\\text{total}} = \\frac{90}{60} = 1.5\\text{ h}" },
      { id: "i2-3", title: "Divide distance by elapsed time", explanation: "36 / 1.5 = 24 km/h.", latex: "v_{\\text{avg}} = \\frac{36}{1.5} = 24\\text{ km/h}" },
    ],
    answerVal: 24,
    answerUnit: "kmph",
    verification: "Outbound speed 30 km/h and return 20 km/h give 2(30)(20)/(30+20) = 24 km/h.",
  }),
  ex({
    id: "ex-tsd-intro-3",
    lessonId: "tsd-introduction",
    title: "Piecewise commuter schedule",
    difficulty: "advanced",
    statement: "A shuttle moves at 48 km/h for 25 minutes, pauses 10 minutes at a depot, then covers 26 km in 25 minutes. What is its overall average speed in km/h?",
    given: ["Leg 1: 48 km/h for 25 min", "Depot stop: 10 min", "Leg 2: 26 km in 25 min"],
    required: "Overall average speed in km/h",
    formulaId: "tsd-average-speed",
    steps: [
      { id: "i3-1", title: "Compute Leg 1 distance", explanation: "25 min = 5/12 h, so d1 = 48 × (5/12) = 20 km.", latex: "d_1 = 48 \\times \\frac{25}{60} = 20\\text{ km}" },
      { id: "i3-2", title: "Sum total distance & total elapsed time", explanation: "Total d = 20 + 26 = 46 km; total t = 25 + 10 + 25 = 60 min = 1 h.", latex: "v_{\\text{avg}} = \\frac{46\\text{ km}}{1\\text{ h}} = 46\\text{ km/h}" },
    ],
    answerVal: 46,
    answerUnit: "kmph",
    verification: "46 km covered in exactly 1 hour equals 46 km/h.",
  }),

  // Lesson 2: Fundamentals (3)
  ex({
    id: "ex-tsd-fund-1",
    lessonId: "tsd-fundamentals",
    title: "Constant speed from fractional hours",
    difficulty: "beginner",
    statement: "A cyclist covers 150 km over a duration of 2.5 hours at steady pace. Find the cyclist's speed.",
    given: ["Distance d = 150 km", "Time t = 2.5 h"],
    required: "Speed v in km/h",
    formulaId: "tsd-speed",
    steps: [
      { id: "f1-1", title: "Write time as exact fraction", explanation: "2.5 h = 5/2 h.", latex: "t = \\frac{5}{2}\\text{ h}" },
      { id: "f1-2", title: "Compute v = d / t", explanation: "150 / (5/2) = 60 km/h.", latex: "v = \\frac{150}{5/2} = 60\\text{ km/h}" },
    ],
    answerVal: 60,
    answerUnit: "kmph",
    verification: "60 km/h × 2.5 h = 150 km (Fixture A).",
  }),
  ex({
    id: "ex-tsd-fund-2",
    lessonId: "tsd-fundamentals",
    title: "Travel time for fractional distance",
    difficulty: "intermediate",
    statement: "A freight truck drives 210 km at 56 km/h. How long does the journey take?",
    given: ["Distance d = 210 km", "Speed v = 56 km/h"],
    required: "Elapsed time t in hours",
    formulaId: "tsd-time",
    steps: [
      { id: "f2-1", title: "Divide distance by speed", explanation: "t = 210 / 56 hours." },
      { id: "f2-2", title: "Simplify fraction", explanation: "Divide numerator and denominator by 14: 210/56 = 15/4 = 3.75 h (3 h 45 min).", latex: "t = \\frac{210}{56} = \\frac{15}{4} = 3.75\\text{ h}" },
    ],
    answerVal: "15/4",
    answerUnit: "h",
    verification: "56 × 3.75 = 210 km.",
  }),
  ex({
    id: "ex-tsd-fund-3",
    lessonId: "tsd-fundamentals",
    title: "Piecewise distance-time area calculation",
    difficulty: "advanced",
    statement: "An autonomous rover runs at 12 m/s for 40 s, slows to 8 m/s for 15 s, and accelerates to 18 m/s for 20 s. Find total distance travelled in metres.",
    given: ["Stage 1: 12 m/s for 40 s", "Stage 2: 8 m/s for 15 s", "Stage 3: 18 m/s for 20 s"],
    required: "Total area under v-t curve (distance) in m",
    formulaId: "tsd-distance",
    steps: [
      { id: "f3-1", title: "Compute each rectangular area v_i t_i", explanation: "d1 = 480 m, d2 = 120 m, d3 = 360 m.", latex: "d_1 = 480,\\quad d_2 = 120,\\quad d_3 = 360" },
      { id: "f3-2", title: "Sum displacements", explanation: "480 + 120 + 360 = 960 m.", latex: "d = 480 + 120 + 360 = 960\\text{ m}" },
    ],
    answerVal: 960,
    answerUnit: "m",
    verification: "Weighted mean speed = 960 / 75 = 12.8 m/s.",
  }),

  // Lesson 3: Unit Conversion (3)
  ex({
    id: "ex-tsd-unit-1",
    lessonId: "tsd-unit-conversion",
    title: "Express km/h in m/s",
    difficulty: "beginner",
    statement: "Convert 72 km/h into metres per second.",
    given: ["v = 72 km/h"],
    required: "Speed in m/s",
    formulaId: "tsd-kmph-to-mps",
    steps: [
      { id: "u1-1", title: "Multiply by 5/18", explanation: "72 × (5/18) = 4 × 5 = 20 m/s.", latex: "72 \\times \\frac{5}{18} = 20\\text{ m/s}" },
    ],
    answerVal: 20,
    answerUnit: "mps",
    verification: "20 × 3600 m / 1000 = 72 km/h (Fixture B).",
  }),
  ex({
    id: "ex-tsd-unit-2",
    lessonId: "tsd-unit-conversion",
    title: "Convert m/s and minutes coherently",
    difficulty: "intermediate",
    statement: "An athlete sprints at 15 m/s for 12 minutes. How many kilometres does the athlete cover?",
    given: ["v = 15 m/s", "t = 12 min"],
    required: "Distance in km",
    formulaId: "tsd-mps-to-kmph",
    steps: [
      { id: "u2-1", title: "Convert 15 m/s to km/h", explanation: "15 × 18/5 = 54 km/h.", latex: "15 \\times \\frac{18}{5} = 54\\text{ km/h}" },
      { id: "u2-2", title: "Convert 12 min to hours and multiply", explanation: "12 min = 0.2 h; d = 54 × 0.2 = 10.8 km.", latex: "d = 54 \\times \\frac{12}{60} = 10.8\\text{ km}" },
    ],
    answerVal: "54/5",
    answerUnit: "km",
    alternativeMethod: "Multiply 15 m/s × 720 s = 10,800 m = 10.8 km directly.",
    verification: "10,800 / 1000 = 10.8 km.",
  }),
  ex({
    id: "ex-tsd-unit-3",
    lessonId: "tsd-unit-conversion",
    title: "Exact seconds from hours, minutes, and miles comparison",
    difficulty: "advanced",
    statement: "Convert a journey of 2 hours 30 minutes into total seconds, and verify how many metres are in 1/4 mile.",
    given: ["Time = 2 h 30 min"],
    required: "Elapsed seconds",
    formulaId: "tsd-time",
    steps: [
      { id: "u3-1", title: "Convert hours and minutes to seconds", explanation: "2 × 3600 = 7200 s; 30 × 60 = 1800 s.", latex: "2\\times 3600 + 30\\times 60 = 9000\\text{ s}" },
    ],
    answerVal: 9000,
    answerUnit: "s",
    verification: "9000 / 3600 = 2.5 h; 1/4 mile = 1609.344 / 4 = 402.336 m.",
  }),

  // Lesson 4: Average Speed (3)
  ex({
    id: "ex-tsd-avg-1",
    lessonId: "tsd-average-speed",
    title: "Equal-distance harmonic average",
    difficulty: "beginner",
    statement: "A driver covers 60 km at 30 km/h and another 60 km at 60 km/h. Find the average speed for the entire 120 km trip.",
    given: ["Leg 1: 60 km at 30 km/h", "Leg 2: 60 km at 60 km/h"],
    required: "Average speed in km/h",
    formulaId: "tsd-equal-distance-avg",
    steps: [
      { id: "a1-1", title: "Find individual leg times", explanation: "t1 = 60/30 = 2 h; t2 = 60/60 = 1 h." },
      { id: "a1-2", title: "Divide total distance by total time", explanation: "120 / (2 + 1) = 40 km/h.", latex: "v_{\\text{avg}} = \\frac{120}{3} = 40\\text{ km/h}" },
    ],
    answerVal: 40,
    answerUnit: "kmph",
    alternativeMethod: "Harmonic formula: 2(30)(60)/(30+60) = 3600/90 = 40 km/h (Fixture C).",
    verification: "Matches both general sum(d)/sum(t) and 2ab/(a+b).",
  }),
  ex({
    id: "ex-tsd-avg-2",
    lessonId: "tsd-average-speed",
    title: "Equal-time linear average",
    difficulty: "intermediate",
    statement: "A bus drives for 1 hour at 30 km/h and then for 1 hour at 60 km/h. Calculate the average speed.",
    given: ["Interval 1: 1 h at 30 km/h", "Interval 2: 1 h at 60 km/h"],
    required: "Average speed in km/h",
    formulaId: "tsd-equal-time-avg",
    steps: [
      { id: "a2-1", title: "Compute distances covered", explanation: "d1 = 30 km, d2 = 60 km; total = 90 km." },
      { id: "a2-2", title: "Divide by total time 2 h", explanation: "90 / 2 = 45 km/h.", latex: "v_{\\text{avg}} = \\frac{30 + 60}{2} = 45\\text{ km/h}" },
    ],
    answerVal: 45,
    answerUnit: "kmph",
    verification: "Equal duration (1 h each) permits the arithmetic mean (Fixture D).",
  }),
  ex({
    id: "ex-tsd-avg-3",
    lessonId: "tsd-average-speed",
    title: "Unequal 3-leg trip with rest stop",
    difficulty: "advanced",
    statement: "A courier travels 120 km at 60 km/h, rests for 30 minutes, and drives 60 km at 40 km/h. Calculate overall average speed.",
    given: ["Leg 1: 120 km at 60 km/h", "Rest: 30 min", "Leg 2: 60 km at 40 km/h"],
    required: "Overall average speed in km/h",
    formulaId: "tsd-average-speed",
    steps: [
      { id: "a3-1", title: "Calculate moving & resting times", explanation: "t1 = 2 h, t_rest = 0.5 h, t2 = 1.5 h; total elapsed = 4 h.", latex: "t_{\\text{total}} = 2 + 0.5 + 1.5 = 4\\text{ h}" },
      { id: "a3-2", title: "Compute ratio sum(d) / sum(t)", explanation: "(120 + 60) / 4 = 45 km/h.", latex: "v_{\\text{avg}} = \\frac{180}{4} = 45\\text{ km/h}" },
    ],
    answerVal: 45,
    answerUnit: "kmph",
    verification: "Fixture N: Moving average is 180/3.5 = 51.43 km/h while overall average is 45 km/h.",
  }),

  // Lesson 5: Relative Speed (3)
  ex({
    id: "ex-tsd-rel-1",
    lessonId: "tsd-relative-speed",
    title: "Opposite-heading approach rate",
    difficulty: "beginner",
    statement: "Two cars start 180 km apart and travel directly toward each other at 50 km/h and 40 km/h. What is their closing relative speed?",
    given: ["v_A = +50 km/h", "v_B = -40 km/h"],
    required: "Relative speed in km/h",
    formulaId: "tsd-relative-velocity",
    steps: [
      { id: "r1-1", title: "Assign opposite signs and subtract", explanation: "|50 - (-40)| = 90 km/h.", latex: "|v_{\\text{rel}}| = |50 - (-40)| = 90\\text{ km/h}" },
    ],
    answerVal: 90,
    answerUnit: "kmph",
    verification: "Separation decreases by 90 km every hour.",
  }),
  ex({
    id: "ex-tsd-rel-2",
    lessonId: "tsd-relative-speed",
    title: "Same-direction separation check",
    difficulty: "intermediate",
    statement: "Train A at 80 km/h leaves a station 30 km ahead of Train B moving in the same direction at 60 km/h. What is their relative speed, and how far apart are they after 2 hours?",
    given: ["x_A0 = 30 km, v_A = 80 km/h", "x_B0 = 0 km, v_B = 60 km/h"],
    required: "Separation distance after 2 hours in km",
    formulaId: "tsd-relative-velocity",
    steps: [
      { id: "r2-1", title: "Determine whether separation grows or shrinks", explanation: "Faster train A is already ahead, so separation increases at 80 - 60 = 20 km/h." },
      { id: "r2-2", title: "Compute separation at t = 2 h", explanation: "30 + 20 × 2 = 70 km.", latex: "\\Delta x(2) = 30 + (80 - 60)\\times 2 = 70\\text{ km}" },
    ],
    answerVal: 70,
    answerUnit: "km",
    verification: "A at 190 km, B at 120 km; 190 - 120 = 70 km.",
  }),
  ex({
    id: "ex-tsd-rel-3",
    lessonId: "tsd-relative-speed",
    title: "Two-stage relative velocity reversal",
    difficulty: "advanced",
    statement: "Two drones start 150 km apart moving toward each other at 45 km/h and 30 km/h. At t = 1 h, Drone B reverses direction to 30 km/h away from A. How far apart are they at t = 3 h?",
    given: ["v_A = +45 km/h throughout", "v_B = -30 km/h for [0,1] h, then +30 km/h for [1,3] h", "x_A0 = 0, x_B0 = 150"],
    required: "Separation at t = 3 h in km",
    formulaId: "tsd-relative-velocity",
    steps: [
      { id: "r3-1", title: "Separation at reversal t = 1 h", explanation: "Gap shrinks by (45 + 30) × 1 = 75 km, leaving 75 km." },
      { id: "r3-2", title: "Closing during [1, 3] h in same direction", explanation: "During 2 h, A gains (45 - 30) × 2 = 30 km on B; remaining = 75 - 30 = 45 km.", latex: "\\Delta x(3) = 75 - (45 - 30)\\times 2 = 45\\text{ km}" },
    ],
    answerVal: 45,
    answerUnit: "km",
    verification: "x_A(3) = 135 km; x_B(3) = 150 - 30 + 60 = 180 km; 180 - 135 = 45 km.",
  }),

  // Lesson 6: Speed and Time Ratios (3)
  ex({
    id: "ex-tsd-ratio-1",
    lessonId: "tsd-speed-time-ratios",
    title: "Percentage time reduction on speed boost",
    difficulty: "beginner",
    statement: "A commuter increases highway speed from 40 km/h to 50 km/h (a 25% increase) over the same route. By what percentage does travel time decrease?",
    given: ["Original speed u = 40 km/h", "New speed v = 50 km/h (p = +25%)"],
    required: "Percentage reduction in travel time",
    formulaId: "tsd-ratio-inverse",
    steps: [
      { id: "sr1-1", title: "Apply inverse ratio u : v", explanation: "t_new / t_old = 40 / 50 = 4/5 = 80%, a 20% decrease.", latex: "\\Delta t_{\\%} = \\frac{100 \\times 25}{100 + 25} = 20\\%" },
    ],
    answerVal: 20,
    answerUnit: "percent",
    verification: "Matches Fixture O: for 200 km, 5 h drops to 4 h (-20%).",
  }),
  ex({
    id: "ex-tsd-ratio-2",
    lessonId: "tsd-speed-time-ratios",
    title: "Late & early scheduled arrival distance",
    difficulty: "intermediate",
    statement: "Traveling at 40 km/h, a courier arrives 30 minutes late; traveling at 60 km/h, the courier arrives 30 minutes early. Find the route distance.",
    given: ["u = 40 km/h, late a = 0.5 h", "v = 60 km/h, early b = 0.5 h"],
    required: "Distance D in km",
    formulaId: "tsd-early-late-distance",
    steps: [
      { id: "sr2-1", title: "Substitute a + b = 1 h into D = (a+b)uv/(v-u)", explanation: "D = (1 × 40 × 60) / (60 - 40) = 2400 / 20 = 120 km.", latex: "D = \\frac{1 \\times 40 \\times 60}{60 - 40} = 120\\text{ km}" },
    ],
    answerVal: 120,
    answerUnit: "km",
    verification: "Matches Fixture P: 120/40 = 3 h (0.5 h late) and 120/60 = 2 h (0.5 h early) around T = 2.5 h.",
  }),
  ex({
    id: "ex-tsd-ratio-3",
    lessonId: "tsd-speed-time-ratios",
    title: "Recovering normal travel time from fractional speed",
    difficulty: "advanced",
    statement: "Walking at 4/5 of her usual speed, a runner reaches her club 15 minutes later than usual. Find her usual walking duration in minutes.",
    given: ["New speed = (4/5) v_usual", "Extra time = 15 min"],
    required: "Usual time T in minutes",
    formulaId: "tsd-ratio-inverse",
    steps: [
      { id: "sr3-1", title: "Invert speed fraction 4/5 -> time fraction 5/4", explanation: "New time is (5/4) T, so excess time is (1/4) T = 15 min." },
      { id: "sr3-2", title: "Solve T", explanation: "T = 4 × 15 = 60 minutes.", latex: "\\frac{T}{4} = 15 \\implies T = 60\\text{ min}" },
    ],
    answerVal: 60,
    answerUnit: "min",
    verification: "At 4/5 speed, 60 × 5/4 = 75 min (+15 min).",
  }),

  // Lesson 7: Meeting and Overtaking (3)
  ex({
    id: "ex-tsd-meet-1",
    lessonId: "tsd-meeting-overtaking",
    title: "Head-on meeting time and position",
    difficulty: "beginner",
    statement: "Trains start 180 km apart moving toward each other at 50 km/h and 40 km/h. How long until they meet?",
    given: ["x_A0 = 0, v_A = +50 km/h", "x_B0 = 180, v_B = -40 km/h"],
    required: "Meeting time in hours",
    formulaId: "tsd-meeting-time",
    steps: [
      { id: "m1-1", title: "Solve x_A(t) = x_B(t)", explanation: "50 t = 180 - 40 t => 90 t = 180 => t = 2 h.", latex: "t = \\frac{180}{50 + 40} = 2\\text{ h}" },
    ],
    answerVal: 2,
    answerUnit: "h",
    verification: "Matches Fixture E: A travels 100 km, B travels 80 km.",
  }),
  ex({
    id: "ex-tsd-meet-2",
    lessonId: "tsd-meeting-overtaking",
    title: "Same-direction pursuit catch-up",
    difficulty: "intermediate",
    statement: "An express train moving at 80 km/h pursues a goods train 30 km ahead moving in the same direction at 60 km/h. Find the catch-up duration.",
    given: ["Lead = 30 km", "Pursuer = 80 km/h, Leader = 60 km/h"],
    required: "Catch-up time in hours",
    formulaId: "tsd-meeting-time",
    steps: [
      { id: "m2-1", title: "Divide initial lead by closing speed", explanation: "Relative speed = 80 - 60 = 20 km/h; t = 30 / 20 = 1.5 h.", latex: "t = \\frac{30}{80 - 60} = 1.5\\text{ h}" },
    ],
    answerVal: "3/2",
    answerUnit: "h",
    verification: "Matches Fixture F: Express covers 120 km while goods train covers 90 km ahead (+30 km lead = 120 km).",
  }),
  ex({
    id: "ex-tsd-meet-3",
    lessonId: "tsd-meeting-overtaking",
    title: "Delayed-departure catch-up distance",
    difficulty: "advanced",
    statement: "Traveler A departs at 40 km/h. Traveler B leaves the same origin 1 hour later along the same path at 60 km/h. At what distance from the origin does B overtake A?",
    given: ["v_A = 40 km/h at t = 0", "v_B = 60 km/h starting at t = 1 h"],
    required: "Overtake distance in km",
    formulaId: "tsd-meeting-time",
    steps: [
      { id: "m3-1", title: "Advance Traveler A during the 1 h head start", explanation: "Lead at B's departure = 40 × 1 = 40 km." },
      { id: "m3-2", title: "Solve catch-up after B starts", explanation: "t_catch = 40 / (60 - 40) = 2 h; meeting distance = 60 × 2 = 120 km.", latex: "d_{\\text{meet}} = 60 \\times \\frac{40}{60 - 40} = 120\\text{ km}" },
    ],
    answerVal: 120,
    answerUnit: "km",
    verification: "Matches Fixture G: A runs 3 h × 40 = 120 km; B runs 2 h × 60 = 120 km.",
  }),

  // Lesson 8: Problems on Trains (3)
  ex({
    id: "tsd-train-001",
    lessonId: "tsd-trains",
    title: "Train crossing a station platform",
    difficulty: "beginner",
    statement: "A 180 m long train runs at 54 km/h. How many seconds does it take to completely cross a 120 m long platform?",
    given: ["Train length = 180 m", "Platform length = 120 m", "Speed = 54 km/h"],
    required: "Complete rear-clearance time in seconds",
    formulaId: "tsd-train-platform",
    steps: [
      { id: "t1-1", title: "Convert 54 km/h to m/s", explanation: "54 × 5/18 = 15 m/s.", latex: "v = 54 \\times \\frac{5}{18} = 15\\text{ m/s}" },
      { id: "t1-2", title: "Sum train and platform lengths", explanation: "Total displacement for rear clearance = 180 + 120 = 300 m.", latex: "t = \\frac{180 + 120}{15} = 20\\text{ s}" },
    ],
    answerVal: 20,
    answerUnit: "s",
    verification: "Matches Fixture I.",
  }),
  ex({
    id: "ex-tsd-train-2",
    lessonId: "tsd-trains",
    title: "Two trains passing in opposite directions",
    difficulty: "intermediate",
    statement: "Train A (150 m long at 54 km/h) and Train B (250 m long at 90 km/h) travel on parallel tracks toward each other. Find total crossing time from first contact to tail clearance.",
    given: ["L_A = 150 m, v_A = 54 km/h", "L_B = 250 m, v_B = 90 km/h"],
    required: "Passing duration in seconds",
    formulaId: "tsd-train-platform",
    steps: [
      { id: "t2-1", title: "Convert speeds to m/s and sum", explanation: "54 km/h = 15 m/s; 90 km/h = 25 m/s; opposite v_rel = 40 m/s.", latex: "v_{\\text{rel}} = 15 + 25 = 40\\text{ m/s}" },
      { id: "t2-2", title: "Divide sum of lengths by relative speed", explanation: "(150 + 250) / 40 = 400 / 40 = 10 s.", latex: "t = \\frac{150 + 250}{40} = 10\\text{ s}" },
    ],
    answerVal: 10,
    answerUnit: "s",
    verification: "Matches Fixture J.",
  }),
  ex({
    id: "ex-tsd-train-3",
    lessonId: "tsd-trains",
    title: "Inferring train length and speed from two crossings",
    difficulty: "advanced",
    statement: "A train crosses a standing pole in 12 seconds and a 120 m platform in 20 seconds at steady speed. Find the train's length in metres.",
    given: ["Time to cross pole = 12 s", "Time to cross 120 m platform = 20 s"],
    required: "Train length L in metres",
    formulaId: "tsd-train-platform",
    steps: [
      { id: "t3-1", title: "Relate extra 8 seconds strictly to platform length", explanation: "Crossing platform covers L + 120 vs L alone; extra 8 s covers the 120 m platform." },
      { id: "t3-2", title: "Find speed then multiply by pole time", explanation: "Speed v = 120 / 8 = 15 m/s; L = 15 × 12 = 180 m.", latex: "v = \\frac{120}{20 - 12} = 15\\text{ m/s} \\implies L = 15 \\times 12 = 180\\text{ m}" },
    ],
    answerVal: 180,
    answerUnit: "m",
    verification: "Check: 180/15 = 12 s and (180+120)/15 = 20 s.",
  }),

  // Lesson 9: Boats and Streams (3)
  ex({
    id: "ex-tsd-boat-1",
    lessonId: "tsd-boats-streams",
    title: "Downstream & upstream trip duration",
    difficulty: "beginner",
    statement: "A motorboat travels at 12 km/h in still water on a river flowing at 3 km/h. How long does an upstream trip of 45 km take?",
    given: ["Boat speed u = 12 km/h", "Stream speed c = 3 km/h", "Distance d = 45 km"],
    required: "Upstream duration in hours",
    formulaId: "tsd-boat-stream",
    steps: [
      { id: "b1-1", title: "Verify u > c and find upstream ground speed", explanation: "u - c = 12 - 3 = 9 km/h > 0." },
      { id: "b1-2", title: "Divide distance by upstream speed", explanation: "45 / 9 = 5 h.", latex: "t_{\\text{up}} = \\frac{45}{12 - 3} = 5\\text{ h}" },
    ],
    answerVal: 5,
    answerUnit: "h",
    verification: "Matches Fixture K (downstream 45/15 = 3 h, upstream 45/9 = 5 h).",
  }),
  ex({
    id: "ex-tsd-boat-2",
    lessonId: "tsd-boats-streams",
    title: "Recovering boat & stream speeds from trip measurements",
    difficulty: "intermediate",
    statement: "A boat covers 36 km downstream in 2 hours and 24 km upstream in 3 hours. Calculate the stream speed in km/h.",
    given: ["Downstream: 36 km in 2 h", "Upstream: 24 km in 3 h"],
    required: "Stream speed c in km/h",
    formulaId: "tsd-boat-stream",
    steps: [
      { id: "b2-1", title: "Calculate D and U", explanation: "D = 36/2 = 18 km/h; U = 24/3 = 8 km/h." },
      { id: "b2-2", title: "Compute c = (D - U) / 2", explanation: "(18 - 8) / 2 = 5 km/h.", latex: "c = \\frac{18 - 8}{2} = 5\\text{ km/h}" },
    ],
    answerVal: 5,
    answerUnit: "kmph",
    verification: "u = 13 km/h; u+c = 18, u-c = 8.",
  }),
  ex({
    id: "ex-tsd-boat-3",
    lessonId: "tsd-boats-streams",
    title: "Round-trip river distance from total elapsed hours",
    difficulty: "advanced",
    statement: "A skiff moves at 10 km/h in still water on a 2 km/h stream. It travels to a landing and returns immediately, taking 5 hours in total. Find the one-way distance.",
    given: ["u = 10 km/h, c = 2 km/h", "Round-trip total time = 5 h"],
    required: "One-way distance d in km",
    formulaId: "tsd-boat-stream",
    steps: [
      { id: "b3-1", title: "Compute directional speeds", explanation: "D = 12 km/h, U = 8 km/h." },
      { id: "b3-2", title: "Solve d/12 + d/8 = 5", explanation: "(2d + 3d)/24 = 5 => 5d/24 = 5 => d = 24 km.", latex: "d\\left(\\frac{1}{12} + \\frac{1}{8}\\right) = 5 \\implies \\frac{5d}{24} = 5 \\implies d = 24\\text{ km}" },
    ],
    answerVal: 24,
    answerUnit: "km",
    verification: "24/12 + 24/8 = 2 + 3 = 5 h.",
  }),

  // Lesson 10: Races (3)
  ex({
    id: "ex-tsd-race-1",
    lessonId: "tsd-races",
    title: "Winning distance margin in a 100 m sprint",
    difficulty: "beginner",
    statement: "In a 100 m race starting evenly, Runner A runs at 10 m/s and Runner B at 8 m/s. By how many metres does A win?",
    given: ["Race length L = 100 m", "v_A = 10 m/s, v_B = 8 m/s"],
    required: "Winning margin in metres",
    formulaId: "tsd-speed",
    steps: [
      { id: "rc1-1", title: "Find A's finish time", explanation: "t_A = 100 / 10 = 10 s." },
      { id: "rc1-2", title: "Find B's distance at t = 10 s", explanation: "8 × 10 = 80 m covered, so margin = 100 - 80 = 20 m.", latex: "\\text{Margin} = 100 - 8 \\times 10 = 20\\text{ m}" },
    ],
    answerVal: 20,
    answerUnit: "m",
    verification: "Matches Fixture L.",
  }),
  ex({
    id: "ex-tsd-race-2",
    lessonId: "tsd-races",
    title: "Race outcome with a distance head start",
    difficulty: "intermediate",
    statement: "In a 200 m race, Runner A runs at 8 m/s and gives Runner B (7 m/s) a 32 m head start. By how many seconds does B or A win?",
    given: ["L = 200 m", "v_A = 8 m/s from 0 m", "v_B = 7 m/s from 32 m (168 m remaining)"],
    required: "Winning time gap in seconds",
    formulaId: "tsd-time",
    steps: [
      { id: "rc2-1", title: "Compute each runner's exact finish time", explanation: "t_A = 200/8 = 25 s; t_B = (200 - 32)/7 = 168/7 = 24 s." },
      { id: "rc2-2", title: "Subtract finish times", explanation: "Runner B finishes 25 - 24 = 1 s earlier.", latex: "\\Delta t = 25 - 24 = 1\\text{ s}" },
    ],
    answerVal: 1,
    answerUnit: "s",
    verification: "At t = 24 s, A is at 192 m (8 m behind B crossing finish line).",
  }),
  ex({
    id: "ex-tsd-race-3",
    lessonId: "tsd-races",
    title: "Three-runner transitive winning margin",
    difficulty: "advanced",
    statement: "In a 500 m race, A beats B by 50 m and B beats C by 50 m. By how many metres does A beat C?",
    given: ["When A reaches 500 m, B is at 450 m", "When B reaches 500 m, C is at 450 m"],
    required: "Margin between A and C in metres",
    formulaId: "tsd-ratio-inverse",
    steps: [
      { id: "rc3-1", title: "Multiply speed ratios", explanation: "v_A/v_B = 10/9 and v_B/v_C = 10/9, so v_A/v_C = 100/81." },
      { id: "rc3-2", title: "Find C's position when A reaches 500 m", explanation: "C = 500 × 81/100 = 405 m, so margin = 500 - 405 = 95 m (not 100 m).", latex: "500 - 500\\left(\\frac{9}{10}\\right)^2 = 500 - 405 = 95\\text{ m}" },
    ],
    answerVal: 95,
    answerUnit: "m",
    verification: "Because B beats C over 500 m, not over the first 450 m, margins do not simply add.",
  }),

  // Lesson 11: Circular Tracks (3)
  ex({
    id: "ex-tsd-circ-1",
    lessonId: "tsd-circular-tracks",
    title: "Opposite-direction circular meeting",
    difficulty: "beginner",
    statement: "On a 400 m circular track, Runner A (6 m/s) and Runner B (4 m/s) start from the same mark in opposite directions. When do they first meet?",
    given: ["Circumference C = 400 m", "v_A = +6 m/s, v_B = -4 m/s"],
    required: "First positive meeting time in seconds",
    formulaId: "tsd-circular-meeting",
    steps: [
      { id: "c1-1", title: "Sum opposite speeds and divide C", explanation: "400 / (6 + 4) = 40 s.", latex: "t = \\frac{400}{|6 - (-4)|} = 40\\text{ s}" },
    ],
    answerVal: 40,
    answerUnit: "s",
    verification: "Matches Fixture M: A covers 240 m, B covers 160 m opposite (sum 400 m).",
  }),
  ex({
    id: "ex-tsd-circ-2",
    lessonId: "tsd-circular-tracks",
    title: "Same-direction first meeting and start-line return",
    difficulty: "intermediate",
    statement: "On a 400 m circular track, A (6 m/s) and B (4 m/s) start together in the same direction. After how many seconds do they first meet?",
    given: ["C = 400 m", "v_A = +6 m/s, v_B = +4 m/s"],
    required: "First meeting time in seconds",
    formulaId: "tsd-circular-meeting",
    steps: [
      { id: "c2-1", title: "Divide C by |v_A - v_B|", explanation: "400 / |6 - 4| = 200 s.", latex: "t = \\frac{400}{|6 - 4|} = 200\\text{ s}" },
    ],
    answerVal: 200,
    answerUnit: "s",
    verification: "Matches Fixture M: A runs 1200 m (3 laps), B runs 800 m (2 laps) -> both return to start at 200 s.",
  }),
  ex({
    id: "ex-tsd-circ-3",
    lessonId: "tsd-circular-tracks",
    title: "Circular meeting with staggered initial start offset",
    difficulty: "advanced",
    statement: "On a 600 m circular track, Runner B starts 180 m ahead of Runner A. Both run clockwise at v_A = 9 m/s and v_B = 6 m/s. When does A first catch B?",
    given: ["C = 600 m, x_A0 = 0 m, x_B0 = 180 m", "v_A = 9 m/s, v_B = 6 m/s (same direction)"],
    required: "First catch-up time in seconds",
    formulaId: "tsd-circular-meeting",
    steps: [
      { id: "c3-1", title: "Use actual forward separation instead of C", explanation: "Because A gains on B from behind, the closing arc is 180 m (not 600 m)." },
      { id: "c3-2", title: "Divide closing gap by relative speed", explanation: "180 / (9 - 6) = 60 s.", latex: "t = \\frac{180}{9 - 6} = 60\\text{ s}" },
    ],
    answerVal: 60,
    answerUnit: "s",
    verification: "At t = 60 s: x_A = 540 m, x_B = 180 + 360 = 540 m.",
  }),

  // Lesson 12: Mixed Journey Problems (3)
  ex({
    id: "ex-tsd-mix-1",
    lessonId: "tsd-mixed-journeys",
    title: "Train overtaking a walking pedestrian",
    difficulty: "beginner",
    statement: "A 220 m train traveling at 45 km/h overtakes a pedestrian walking in the same direction at 5.4 km/h. How long does the train take to pass the pedestrian?",
    given: ["L = 220 m", "v_train = 45 km/h, v_person = 5.4 km/h (same direction)"],
    required: "Overtake duration in seconds",
    formulaId: "tsd-train-platform",
    steps: [
      { id: "mx1-1", title: "Compute relative speed in m/s", explanation: "45 - 5.4 = 39.6 km/h; 39.6 × 5/18 = 11 m/s." },
      { id: "mx1-2", title: "Divide train length by relative speed", explanation: "220 / 11 = 20 s.", latex: "t = \\frac{220}{11} = 20\\text{ s}" },
    ],
    answerVal: 20,
    answerUnit: "s",
    verification: "In 20 s, train covers 250 m while pedestrian walks 30 m; net gain = 220 m.",
  }),
  ex({
    id: "ex-tsd-mix-2",
    lessonId: "tsd-mixed-journeys",
    title: "Solving unknown split distance across two speed zones",
    difficulty: "intermediate",
    statement: "A motorist covers a total 240 km trip in 4 hours, driving part of the route at 50 km/h and the remainder at 80 km/h. What distance was driven at 80 km/h?",
    given: ["Total distance = 240 km", "Total time = 4 h", "Speeds: 50 km/h and 80 km/h"],
    required: "Distance covered at 80 km/h in km",
    formulaId: "tsd-average-speed",
    steps: [
      { id: "mx2-1", title: "Set t_2 as duration at 80 km/h", explanation: "50(4 - t_2) + 80 t_2 = 240 => 200 + 30 t_2 = 240." },
      { id: "mx2-2", title: "Solve t_2 and multiply by 80 km/h", explanation: "t_2 = 40/30 = 4/3 h; d_2 = 80 × 4/3 = 320/3 km (≈ 106.6667 km).", latex: "d_2 = 80 \\times \\frac{4}{3} = \\frac{320}{3}\\text{ km}" },
    ],
    answerVal: "320/3",
    answerUnit: "km",
    verification: "Check: (240 - 320/3)/50 = (400/3)/50 = 8/3 h; 8/3 + 4/3 = 4 h total.",
  }),
  ex({
    id: "ex-tsd-mix-3",
    lessonId: "tsd-mixed-journeys",
    title: "Multi-stage delivery with wait stop and return speed shift",
    difficulty: "advanced",
    statement: "A van drives 90 km outward at 45 km/h, pauses 30 minutes to unload, then returns the same 90 km at 60 km/h. What is the overall average speed for the entire elapsed mission?",
    given: ["Outward: 90 km at 45 km/h", "Unload stop: 30 min = 0.5 h", "Return: 90 km at 60 km/h"],
    required: "Overall mission average speed in km/h",
    formulaId: "tsd-average-speed",
    steps: [
      { id: "mx3-1", title: "Compute each duration", explanation: "t_out = 90/45 = 2 h; t_stop = 0.5 h; t_ret = 90/60 = 1.5 h." },
      { id: "mx3-2", title: "Divide total 180 km by total 4 h", explanation: "180 / 4 = 45 km/h.", latex: "v_{\\text{avg}} = \\frac{90 + 90}{2 + 0.5 + 1.5} = \\frac{180}{4} = 45\\text{ km/h}" },
    ],
    answerVal: 45,
    answerUnit: "kmph",
    verification: "Notice moving average without stop would be 180/3.5 = 51.43 km/h.",
  }),
]

const EXAMPLE_ALIAS_MAP: Readonly<Record<string, string>> = {
  "ex-tsd-train-1": "tsd-train-001",
}

export function findWorkedExampleById(
  id: string,
): WorkedExampleDefinition | undefined {
  const canonicalId = EXAMPLE_ALIAS_MAP[id] ?? id
  return tsdWorkedExamples.find((item) => item.id === canonicalId)
}

export function listWorkedExamplesForLesson(
  lessonId: string,
): WorkedExampleDefinition[] {
  return tsdWorkedExamples.filter((item) => item.lessonId === lessonId)
}

export function getSerializedExampleAnswerSummary(id: string) {
  const found = findWorkedExampleById(id)
  return found ? serializeRational({ n: BigInt(found.answer.value.numerator), d: BigInt(found.answer.value.denominator) }) : null
}
