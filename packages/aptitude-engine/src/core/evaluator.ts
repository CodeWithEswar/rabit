import type { AptitudeQuestion, EvaluationOutcome } from "./contracts"
import {
  absRat,
  eqRat,
  formatRationalDecimal,
  formatRationalExactString,
  fromSerializedRational,
  parseDecimalOrFraction,
  ratToNumber,
  subRat,
} from "./rational"
import {
  convertQuantityRational,
  getUnitDefinition,
  parseFlexibleQuantityInput,
} from "./units"

export interface SubmittedAnswerInput {
  questionId: string
  /** For MCQ / formula-selection: selected optionId; for boolean: "true"|"false"; for numeric/unit: string expression */
  response: string | boolean
  /** Optional explicit unit override chosen in UI */
  unitOverride?: string
  /** Optional sub-responses for multi-step guided problems */
  subResponses?: Record<string, string>
}

export function evaluateAptitudeAnswer(
  question: AptitudeQuestion,
  submission: SubmittedAnswerInput,
): EvaluationOutcome {
  const spec = question.answer

  if (spec.kind === "mcq" || spec.kind === "formula-selection") {
    const selectedId = String(submission.response).trim()
    const correct = selectedId === spec.correctOptionId
    const expectedLabel =
      question.options?.find((o) => o.id === spec.correctOptionId)?.label ??
      spec.correctOptionId
    return {
      questionId: question.id,
      correct,
      normalizedSubmitted: selectedId,
      canonicalExpected: expectedLabel,
      feedback: correct
        ? "Correct. Your selection matches the canonical solution."
        : `Incorrect. Expected option: ${expectedLabel}.`,
    }
  }

  if (spec.kind === "true-false") {
    const raw =
      typeof submission.response === "boolean"
        ? submission.response
        : String(submission.response).trim().toLowerCase() === "true"
    const correct = raw === spec.correctValue
    return {
      questionId: question.id,
      correct,
      normalizedSubmitted: String(raw),
      canonicalExpected: spec.correctValue ? "True" : "False",
      feedback: correct
        ? "Correct."
        : `Incorrect. The statement is ${spec.correctValue ? "True" : "False"}.`,
    }
  }

  if (spec.kind === "numeric" || spec.kind === "fraction") {
    const expected = fromSerializedRational(spec.expected)
    const canonicalExpected = formatRationalExactString(expected)
    const rawText = String(submission.response).trim()
    if (!rawText) {
      return {
        questionId: question.id,
        correct: false,
        canonicalExpected,
        feedback: "Enter a numeric or fraction answer.",
      }
    }

    try {
      const submitted = parseDecimalOrFraction(rawText)
      if (eqRat(submitted, expected)) {
        return {
          questionId: question.id,
          correct: true,
          normalizedSubmitted: formatRationalExactString(submitted),
          canonicalExpected,
          feedback: "Exact mathematical match.",
        }
      }
      if (
        spec.kind === "numeric" &&
        spec.allowApprox &&
        spec.tolerance !== undefined
      ) {
        const diff = Math.abs(ratToNumber(subRat(submitted, expected)))
        if (diff <= spec.tolerance) {
          return {
            questionId: question.id,
            correct: true,
            normalizedSubmitted: formatRationalExactString(submitted),
            canonicalExpected,
            usedApproximateTolerance: true,
            feedback: "Accepted within decimal rounding tolerance.",
          }
        }
      }
      return {
        questionId: question.id,
        correct: false,
        normalizedSubmitted: formatRationalExactString(submitted),
        canonicalExpected,
        feedback: `Expected ${canonicalExpected} (≈ ${formatRationalDecimal(expected, 4).text}).`,
      }
    } catch {
      return {
        questionId: question.id,
        correct: false,
        normalizedSubmitted: rawText,
        canonicalExpected,
        feedback: "Could not parse a valid finite number or fraction.",
      }
    }
  }

  if (spec.kind === "unit-numeric") {
    const expected = fromSerializedRational(spec.expected)
    const expectedDef = getUnitDefinition(spec.unit)
    const canonicalExpected = `${formatRationalDecimal(expected, 4).text} ${expectedDef.symbol}`.trim()
    const rawInput = submission.unitOverride
      ? `${String(submission.response).trim()} ${submission.unitOverride}`
      : String(submission.response).trim()

    const parsed = parseFlexibleQuantityInput(rawInput, spec.dimension)
    if (!parsed) {
      return {
        questionId: question.id,
        correct: false,
        normalizedSubmitted: rawInput,
        canonicalExpected,
        feedback: "Enter a valid quantity (for example, 30 minutes or 1/2 hour).",
      }
    }

    if (
      parsed.unit !== "unit" &&
      parsed.dimension !== spec.dimension
    ) {
      return {
        questionId: question.id,
        correct: false,
        normalizedSubmitted: rawInput,
        canonicalExpected,
        dimensionMismatch: true,
        feedback: `Unit dimension mismatch: expected ${spec.dimension} (${expectedDef.symbol}), got ${parsed.dimension}.`,
      }
    }

    const effectiveUnit = parsed.unit === "unit" ? spec.unit : parsed.unit
    const converted = convertQuantityRational(parsed.value, effectiveUnit, spec.unit)
    const normalizedDisplay = `${formatRationalDecimal(converted, 4).text} ${expectedDef.symbol}`.trim()

    if (eqRat(converted, expected)) {
      return {
        questionId: question.id,
        correct: true,
        normalizedSubmitted: normalizedDisplay,
        canonicalExpected,
        feedback: `Exact match (${normalizedDisplay}).`,
      }
    }

    if (spec.allowApprox && spec.tolerance !== undefined) {
      const diff = ratToNumber(absRat(subRat(converted, expected)))
      if (diff <= spec.tolerance) {
        return {
          questionId: question.id,
          correct: true,
          normalizedSubmitted: normalizedDisplay,
          canonicalExpected,
          usedApproximateTolerance: true,
          feedback: `Accepted within tolerance (exact: ${canonicalExpected}).`,
        }
      }
    }

    return {
      questionId: question.id,
      correct: false,
      normalizedSubmitted: normalizedDisplay,
      canonicalExpected,
      feedback: `Incorrect. Expected ${canonicalExpected} (exact: ${formatRationalExactString(expected)} ${expectedDef.symbol}).`,
    }
  }

  // multi-step-guided
  const expected = fromSerializedRational(spec.finalExpected)
  const expectedDef = getUnitDefinition(spec.unit)
  const canonicalExpected = `${formatRationalDecimal(expected, 4).text} ${expectedDef.symbol}`.trim()
  const rawFinal = String(submission.response).trim()
  const parsed = parseFlexibleQuantityInput(rawFinal, spec.dimension)
  if (!parsed || (parsed.unit !== "unit" && parsed.dimension !== spec.dimension)) {
    return {
      questionId: question.id,
      correct: false,
      canonicalExpected,
      dimensionMismatch: Boolean(parsed && parsed.dimension !== spec.dimension),
      feedback: "Provide a valid final quantity matching the requested unit dimension.",
    }
  }
  const effectiveUnit = parsed.unit === "unit" ? spec.unit : parsed.unit
  const converted = convertQuantityRational(parsed.value, effectiveUnit, spec.unit)
  const isFinalOk =
    eqRat(converted, expected) ||
    (spec.tolerance !== undefined &&
      ratToNumber(absRat(subRat(converted, expected))) <= spec.tolerance)

  const subsOk = spec.subQuestions.every((sub) => {
    const rawSub = submission.subResponses?.[sub.id]
    if (!rawSub) return true // optional intermediate step if only final evaluated
    const p = parseFlexibleQuantityInput(rawSub, sub.dimension ?? spec.dimension)
    if (!p) return false
    const u = p.unit === "unit" ? (sub.unit ?? spec.unit) : p.unit
    const targetU = sub.unit ?? spec.unit
    if (getUnitDefinition(u).dimension !== getUnitDefinition(targetU).dimension) return false
    const c = convertQuantityRational(p.value, u, targetU)
    const expSub = fromSerializedRational(sub.expected)
    return (
      eqRat(c, expSub) ||
      (sub.tolerance !== undefined &&
        ratToNumber(absRat(subRat(c, expSub))) <= sub.tolerance)
    )
  })

  return {
    questionId: question.id,
    correct: isFinalOk && subsOk,
    normalizedSubmitted: `${formatRationalDecimal(converted, 4).text} ${expectedDef.symbol}`.trim(),
    canonicalExpected,
    feedback:
      isFinalOk && subsOk
        ? "All guided steps and final answer are correct."
        : `Expected final answer ${canonicalExpected}.`,
  }
}
