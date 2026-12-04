import type { KadaneDecision } from "../../../structures/arrays/kadane-state"

export type KadaneObjective = "maximum" | "minimum"

export interface TransitionOutcome {
  nextCurrent: number
  nextStart: number
  extendCandidate: number
  restartCandidate: number
  decision: Exclude<KadaneDecision, "initialize">
  reason: string
}

/**
 * Evaluates Kadane's restart vs extension recurrence with strict inequalities
 * so tied sums deterministically retain the extension (earlier start index).
 */
export function evaluateObjectiveTransition(
  objective: KadaneObjective,
  value: number,
  previousCurrent: number,
  previousStart: number,
  index: number,
): TransitionOutcome {
  const extendCandidate = previousCurrent + value
  const restartCandidate = value
  const isRestartBetter =
    objective === "maximum"
      ? restartCandidate > extendCandidate
      : restartCandidate < extendCandidate

  if (isRestartBetter) {
    return {
      nextCurrent: restartCandidate,
      nextStart: index,
      extendCandidate,
      restartCandidate,
      decision: "restart",
      reason:
        objective === "maximum"
          ? `${restartCandidate} is greater than ${extendCandidate} (${previousCurrent} < 0), so restarting at index ${index} eliminates a harmful prefix.`
          : `${restartCandidate} is less than ${extendCandidate} (${previousCurrent} > 0), so restarting at index ${index} eliminates a positive prefix.`,
    }
  }

  const isTie = restartCandidate === extendCandidate
  return {
    nextCurrent: extendCandidate,
    nextStart: previousStart,
    extendCandidate,
    restartCandidate,
    decision: "extend",
    reason: isTie
      ? `Both candidates equal ${extendCandidate}; extending preserves the earlier start index ${previousStart}.`
      : objective === "maximum"
        ? `Extending (${extendCandidate}) is greater than restarting (${restartCandidate}), keeping start index ${previousStart}.`
        : `Extending (${extendCandidate}) is less than restarting (${restartCandidate}), keeping start index ${previousStart}.`,
  }
}

export function isObjectiveStrictlyBetter(
  objective: KadaneObjective,
  candidateSum: number,
  incumbentSum: number,
): boolean {
  return objective === "maximum"
    ? candidateSum > incumbentSum
    : candidateSum < incumbentSum
}
