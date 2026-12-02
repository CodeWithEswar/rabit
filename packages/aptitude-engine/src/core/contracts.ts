export type AptitudeCategory = "verbal" | "non-verbal" | "reasoning"

export type Difficulty = "beginner" | "intermediate" | "advanced"

export type QuantityDimension = "distance" | "time" | "speed" | "percent" | "ratio" | "scalar"

export type DistanceUnit = "mm" | "cm" | "m" | "km" | "mi"
export type TimeUnit = "s" | "min" | "h" | "day"
export type SpeedUnit = "mps" | "kmph" | "mph"
export type ScalarUnit = "percent" | "ratio" | "unit"

export type AnyUnit = DistanceUnit | TimeUnit | SpeedUnit | ScalarUnit

export interface SerializedRational {
  /** Exact normalized signed numerator serialized safely as base-10 string. */
  numerator: string
  /** Exact normalized positive denominator serialized safely as base-10 string. */
  denominator: string
  /** Finite floating-point approximation for chart/visualization axes. */
  decimal: number
  /** Exact simplified fraction or integer representation (e.g. "3/2", "45"). */
  exactString: string
  /** LaTeX representation (e.g. "\\frac{3}{2}", "45"). */
  latex: string
  /** True when denominator !== 1 and display rounding drops trailing digits. */
  isFraction: boolean
}

export interface QuantityValue {
  value: SerializedRational
  unit: AnyUnit
  dimension: QuantityDimension
}

export interface QuantityAnswer {
  value: SerializedRational
  unit: AnyUnit
  dimension: QuantityDimension
  /** Rounded human-friendly numeric string (always consistent with value). */
  formatted: string
  /** True if `formatted` rounded a non-terminating or truncated decimal. */
  isApproximate: boolean
  /** Alternative equivalent representation (e.g. "2 h 30 min" or "20 m/s"). */
  alternateDisplays?: readonly {
    label: string
    unit?: AnyUnit
    text: string
  }[]
}

export interface SolutionStep {
  id: string
  title: string
  explanation: string
  latex?: string
  formulaId?: string
  visualizationEventId?: string
}

export interface MathematicalSolution {
  questionId: string
  steps: readonly SolutionStep[]
  answer: QuantityAnswer
  assumptions: readonly string[]
}

export type SolverStatus =
  | "valid"
  | "no_solution"
  | "non_unique"
  | "no_future_meeting"
  | "invalid_input"

export interface SolverOutcome<TData = unknown> {
  status: SolverStatus
  message: string
  solution?: MathematicalSolution
  data?: TData
}

export interface AptitudeSubcategory {
  id: string
  slug: string
  title: string
  description: string
  category: AptitudeCategory
}

export interface AptitudeCategoryDefinition {
  id: AptitudeCategory
  slug: AptitudeCategory
  title: string
  description: string
  subcategories?: readonly AptitudeSubcategory[]
}

export interface AptitudeTopic {
  id: string
  slug: string
  title: string
  description: string
  category: AptitudeCategory
  subcategory?: string
  href: string
  difficulty: readonly Difficulty[]
  prerequisites: readonly string[]
  lessonIds: readonly string[]
  formulaIds: readonly string[]
  visualizationIds: readonly string[]
  questionBankIds: readonly string[]
  published: boolean
  version: number
}

export interface AptitudeLesson {
  id: string
  articleKey: string
  topicId: string
  slug: string
  title: string
  order: number
  difficulty: Difficulty
  objectives: readonly string[]
  estimatedMinutes: number
  contentPath: string
  href: string
  published: boolean
}

export interface FormulaVariable {
  symbol: string
  description: string
  dimension: QuantityDimension
}

export interface FormulaDefinition {
  id: string
  topicId: string
  title: string
  latex: string
  conditionSummary: string
  difficulty: Difficulty
  variables: readonly FormulaVariable[]
  assumptions: readonly string[]
  derivation: readonly SolutionStep[]
  exampleIds: readonly string[]
  relatedLessonIds: readonly string[]
}

export interface ShortcutTechniqueDefinition {
  id: string
  topicId: string
  title: string
  summary: string
  latex: string
  derivation: readonly string[]
  conditions: readonly string[]
  example: {
    prompt: string
    calculation: string
    result: string
  }
  counterexample: {
    prompt: string
    wrongAttempt: string
    whyWrong: string
    correctResult: string
  }
  relatedLessonIds: readonly string[]
}

export interface CommonMistakeDefinition {
  id: string
  topicId: string
  title: string
  misconception: string
  correction: string
  incorrectExample: string
  correctExample: string
  relatedLessonIds: readonly string[]
}

export interface WorkedExampleDefinition {
  id: string
  topicId: string
  lessonId: string
  title: string
  difficulty: Difficulty
  statement: string
  given: readonly string[]
  required: string
  formulaId: string
  steps: readonly SolutionStep[]
  answer: QuantityAnswer
  verification: string
  alternativeMethod?: string
}

export type QuestionType =
  | "mcq"
  | "numeric"
  | "fraction"
  | "unit-numeric"
  | "true-false"
  | "formula-selection"
  | "multi-step-guided"

export interface QuestionOption {
  id: string
  label: string
}

export type AnswerSpecification =
  | {
      kind: "mcq"
      correctOptionId: string
    }
  | {
      kind: "true-false"
      correctValue: boolean
    }
  | {
      kind: "formula-selection"
      correctOptionId: string
      formulaId: string
    }
  | {
      kind: "numeric"
      expected: SerializedRational
      tolerance?: number
      allowApprox?: boolean
    }
  | {
      kind: "fraction"
      expected: SerializedRational
    }
  | {
      kind: "unit-numeric"
      expected: SerializedRational
      unit: AnyUnit
      dimension: QuantityDimension
      tolerance?: number
      allowApprox?: boolean
    }
  | {
      kind: "multi-step-guided"
      subQuestions: readonly {
        id: string
        prompt: string
        expected: SerializedRational
        unit?: AnyUnit
        dimension?: QuantityDimension
        tolerance?: number
      }[]
      finalExpected: SerializedRational
      unit: AnyUnit
      dimension: QuantityDimension
      tolerance?: number
    }

export interface AptitudeQuestion {
  id: string
  version: number
  topicId: string
  lessonId: string
  difficulty: Difficulty
  type: QuestionType
  statement: string
  options?: readonly QuestionOption[]
  answer: AnswerSpecification
  solutionId: string
  solutionSteps: readonly SolutionStep[]
  solutionSummary: string
  formulaIds: readonly string[]
  tags: readonly string[]
  hints: readonly [string, string, string]
}

export type PublicAptitudeQuestion = Omit<
  AptitudeQuestion,
  "answer" | "solutionSteps" | "solutionSummary"
>

export interface EvaluationOutcome {
  questionId: string
  correct: boolean
  normalizedSubmitted?: string
  canonicalExpected: string
  feedback: string
  dimensionMismatch?: boolean
  usedApproximateTolerance?: boolean
}

export interface MotionSegment {
  startTime: number
  endTime: number
  startPosition: number
  velocity: number
  label?: string
}

export interface MotionEntity {
  id: string
  label: string
  role: "primary" | "secondary" | "obstacle" | "track"
  length: number
  direction: 1 | -1
  segments: readonly MotionSegment[]
}

export interface MotionEvent {
  id: string
  time: number
  kind:
    | "start"
    | "rest_start"
    | "rest_end"
    | "first_contact"
    | "rear_clear"
    | "meeting"
    | "overtake"
    | "finish"
  title: string
  description: string
  position?: number
}

export interface MotionScenario {
  id: string
  kind:
    | "constant-speed"
    | "relative"
    | "train"
    | "boat-stream"
    | "race"
    | "circular"
    | "mixed"
  title: string
  subtitle: string
  duration: number
  distanceUnit: DistanceUnit
  timeUnit: TimeUnit
  speedUnit: SpeedUnit
  /** Domain width (track length, race distance, etc.) in metres. */
  domainLengthMeters: number
  circumferenceMeters?: number
  entities: readonly MotionEntity[]
  events: readonly MotionEvent[]
  formulaLatex?: string
  metadata?: Readonly<Record<string, string | number | boolean>>
}

export type MotionChartMode =
  | "distance-time"
  | "position-time"
  | "speed-time"
  | "speed-vs-duration"
  | "separation-time"
  | "average-comparison"
