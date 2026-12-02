import type { DeveloperRankDefinition } from "./contracts"

/**
 * Motivational developer learning rank registry.
 * Ranks are explicitly non-accredited learning progression labels.
 */
export const developerRanks: readonly DeveloperRankDefinition[] = [
  {
    key: "curious_learner",
    name: "Curious Learner",
    minLevel: 1,
    maxLevel: 4,
    description:
      "Building foundational CS fluency across core documentation and notes.",
    emblemVariant: "foundation",
  },
  {
    key: "code_explorer",
    name: "Code Explorer",
    minLevel: 5,
    maxLevel: 9,
    description:
      "Connecting fundamental algorithms, data structures, and structured study habits.",
    emblemVariant: "explorer",
  },
  {
    key: "logic_builder",
    name: "Logic Builder",
    minLevel: 10,
    maxLevel: 19,
    description:
      "Synthesizing computational tradeoffs, asymptotic reasoning, and disciplined review.",
    emblemVariant: "builder",
  },
  {
    key: "algorithmist",
    name: "Algorithmist",
    minLevel: 20,
    maxLevel: 29,
    description:
      "Sustained study discipline across searching, sorting, and dynamic programming.",
    emblemVariant: "algorithmist",
  },
  {
    key: "problem_solver",
    name: "Problem Solver",
    minLevel: 30,
    maxLevel: 39,
    description:
      "Decomposing complex concepts across interconnected roadmaps and revision cycles.",
    emblemVariant: "algorithmist",
  },
  {
    key: "systems_engineer",
    name: "Systems Engineer",
    minLevel: 40,
    maxLevel: 49,
    description:
      "Connecting data models, complexity bounds, and structural abstractions consistently.",
    emblemVariant: "architect",
  },
  {
    key: "knowledge_architect",
    name: "Knowledge Architect",
    minLevel: 50,
    maxLevel: 64,
    description:
      "Maintaining a deeply linked, actively reviewed personal CS knowledge graph.",
    emblemVariant: "architect",
  },
  {
    key: "technical_strategist",
    name: "Technical Strategist",
    minLevel: 65,
    maxLevel: 79,
    description:
      "Combining multi-roadmap mastery streaks with deliberate spaced revision.",
    emblemVariant: "architect",
  },
  {
    key: "code_virtuoso",
    name: "Code Virtuoso",
    minLevel: 80,
    maxLevel: 99,
    description:
      "Demonstrating exceptional long-horizon technical study consistency.",
    emblemVariant: "elite",
  },
  {
    key: "rabit_elite",
    name: "Rabit Elite",
    minLevel: 100,
    maxLevel: null,
    description:
      "Reaching the pinnacle of sustained personal computer science study on Rabit.",
    emblemVariant: "elite",
  },
] as const

export function resolveRankForLevel(level: number): DeveloperRankDefinition {
  const safeL = Math.max(1, Math.floor(level))
  for (let i = developerRanks.length - 1; i >= 0; i -= 1) {
    const r = developerRanks[i]!
    if (safeL >= r.minLevel) return r
  }
  return developerRanks[0]!
}

export function resolveNextRank(
  currentRankKey: string,
): DeveloperRankDefinition | null {
  const idx = developerRanks.findIndex((r) => r.key === currentRankKey)
  if (idx === -1 || idx >= developerRanks.length - 1) return null
  return developerRanks[idx + 1]!
}

export function findRankByKey(rankKey: string): DeveloperRankDefinition {
  return (
    developerRanks.find((r) => r.key === rankKey) ?? developerRanks[0]!
  )
}
