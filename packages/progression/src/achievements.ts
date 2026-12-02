import type { AchievementCategory, AchievementRarity } from "./contracts"

export type AchievementMetricKind =
  | "completed_topics_count"
  | "notes_count"
  | "completed_study_sessions_900s"
  | "longest_streak_days"
  | "completed_roadmaps_count"
  | "completed_revisions_count"
  | "current_level"
  | "algorithm_topics_completed"
  | "data_structure_topics_completed"
  | "completed_objectives_count"

export interface AchievementDefinition {
  key: string
  version: number
  name: string
  description: string
  category: AchievementCategory
  rarity: AchievementRarity
  iconKey: string
  emblemKey: string
  metricKind: AchievementMetricKind
  targetValue: number
  xpBonus: number
  isSecret: boolean
  isActive: boolean
}

export interface AchievementProgressSnapshot {
  completedTopicsCount: number
  notesCount: number
  completedStudySessions900s: number
  longestStreakDays: number
  completedRoadmapsCount: number
  completedRevisionsCount: number
  currentLevel: number
  algorithmTopicsCompleted: number
  dataStructureTopicsCompleted: number
  completedObjectivesCount: number
}

export const achievementDefinitions: readonly AchievementDefinition[] = [
  {
    key: "first_steps",
    version: 1,
    name: "First Steps",
    description: "Complete your first eligible Knowledge Library topic.",
    category: "foundations",
    rarity: "common",
    iconKey: "book",
    emblemKey: "hex_foundation",
    metricKind: "completed_topics_count",
    targetValue: 1,
    xpBonus: 25,
    isSecret: false,
    isActive: true,
  },
  {
    key: "documentation_scholar",
    version: 1,
    name: "Documentation Scholar",
    description: "Complete 5 distinct eligible Knowledge Library topics.",
    category: "documentation",
    rarity: "uncommon",
    iconKey: "book",
    emblemKey: "circle_engraved",
    metricKind: "completed_topics_count",
    targetValue: 5,
    xpBonus: 60,
    isSecret: false,
    isActive: true,
  },
  {
    key: "code_explorer_badge",
    version: 1,
    name: "Curriculum Explorer",
    description: "Complete 10 distinct eligible Knowledge Library topics.",
    category: "foundations",
    rarity: "rare",
    iconKey: "roadmap",
    emblemKey: "hex_double",
    metricKind: "completed_topics_count",
    targetValue: 10,
    xpBonus: 120,
    isSecret: false,
    isActive: true,
  },
  {
    key: "algorithmist_badge",
    version: 1,
    name: "Algorithmist",
    description: "Complete 3 core Algorithms topics (complexity, searching, sorting, DP).",
    category: "algorithms",
    rarity: "uncommon",
    iconKey: "code",
    emblemKey: "lattice_nodes",
    metricKind: "algorithm_topics_completed",
    targetValue: 3,
    xpBonus: 80,
    isSecret: false,
    isActive: true,
  },
  {
    key: "structure_architect",
    version: 1,
    name: "Structure Architect",
    description: "Complete all 4 Data Structures foundational guides.",
    category: "data-structures",
    rarity: "rare",
    iconKey: "graph",
    emblemKey: "lattice_nodes",
    metricKind: "data_structure_topics_completed",
    targetValue: 4,
    xpBonus: 100,
    isSecret: false,
    isActive: true,
  },
  {
    key: "knowledge_keeper",
    version: 1,
    name: "Knowledge Keeper",
    description: "Maintain 10 saved technical Markdown notes in your workspace.",
    category: "knowledge-management",
    rarity: "uncommon",
    iconKey: "note",
    emblemKey: "shield_precision",
    metricKind: "notes_count",
    targetValue: 10,
    xpBonus: 60,
    isSecret: false,
    isActive: true,
  },
  {
    key: "deep_focus",
    version: 1,
    name: "Deep Focus",
    description: "Complete an authoritative study session of at least 15 minutes.",
    category: "study-discipline",
    rarity: "common",
    iconKey: "clock",
    emblemKey: "circle_engraved",
    metricKind: "completed_study_sessions_900s",
    targetValue: 1,
    xpBonus: 35,
    isSecret: false,
    isActive: true,
  },
  {
    key: "consistent_7",
    version: 1,
    name: "Consistent",
    description: "Record 7 consecutive qualifying learning days.",
    category: "consistency",
    rarity: "rare",
    iconKey: "flame",
    emblemKey: "hex_double",
    metricKind: "longest_streak_days",
    targetValue: 7,
    xpBonus: 120,
    isSecret: false,
    isActive: true,
  },
  {
    key: "roadmap_pioneer",
    version: 1,
    name: "Roadmap Pioneer",
    description: "Complete all required topics in a Rabit learning roadmap.",
    category: "milestones",
    rarity: "epic",
    iconKey: "roadmap",
    emblemKey: "shield_precision",
    metricKind: "completed_roadmaps_count",
    targetValue: 1,
    xpBonus: 150,
    isSecret: false,
    isActive: true,
  },
  {
    key: "revision_specialist",
    version: 1,
    name: "Revision Specialist",
    description: "Complete 10 spaced revision reviews.",
    category: "study-discipline",
    rarity: "rare",
    iconKey: "refresh",
    emblemKey: "circle_engraved",
    metricKind: "completed_revisions_count",
    targetValue: 10,
    xpBonus: 100,
    isSecret: false,
    isActive: true,
  },
  {
    key: "objective_finisher",
    version: 1,
    name: "Momentum Builder",
    description: "Complete 5 daily or weekly learning objectives.",
    category: "milestones",
    rarity: "uncommon",
    iconKey: "target",
    emblemKey: "hex_foundation",
    metricKind: "completed_objectives_count",
    targetValue: 5,
    xpBonus: 75,
    isSecret: false,
    isActive: true,
  },
  {
    key: "rabit_elite_badge",
    version: 1,
    name: "Rabit Elite",
    description: "Reach Level 25 through verified CS progression on Rabit.",
    category: "milestones",
    rarity: "legendary",
    iconKey: "award",
    emblemKey: "elite_cut",
    metricKind: "current_level",
    targetValue: 25,
    xpBonus: 250,
    isSecret: true,
    isActive: true,
  },
] as const

export function getMetricValueFromSnapshot(
  metricKind: AchievementMetricKind,
  snapshot: AchievementProgressSnapshot,
): number {
  switch (metricKind) {
    case "completed_topics_count":
      return snapshot.completedTopicsCount
    case "notes_count":
      return snapshot.notesCount
    case "completed_study_sessions_900s":
      return snapshot.completedStudySessions900s
    case "longest_streak_days":
      return snapshot.longestStreakDays
    case "completed_roadmaps_count":
      return snapshot.completedRoadmapsCount
    case "completed_revisions_count":
      return snapshot.completedRevisionsCount
    case "current_level":
      return snapshot.currentLevel
    case "algorithm_topics_completed":
      return snapshot.algorithmTopicsCompleted
    case "data_structure_topics_completed":
      return snapshot.dataStructureTopicsCompleted
    case "completed_objectives_count":
      return snapshot.completedObjectivesCount
  }
}

export function evaluateAchievements(snapshot: AchievementProgressSnapshot) {
  return achievementDefinitions
    .filter((a) => a.isActive)
    .map((def) => {
      const current = getMetricValueFromSnapshot(def.metricKind, snapshot)
      const qualified = current >= def.targetValue
      return {
        definition: def,
        currentValue: current,
        targetValue: def.targetValue,
        qualified,
      }
    })
}
