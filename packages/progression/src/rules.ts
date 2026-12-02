export interface XpRewardRuleDefinition {
  key: string
  version: number
  name: string
  description: string
  sourceEventType: string
  xpAmount: number
  deduplicationPolicy: string
  conditionsSummary: string
  isActive: boolean
  effectiveDate: string
}

/**
 * Authoritative versioned XP source registry.
 * Inactive rules (Phase 21 Practice/Assessments) are never exposed to UI or granted by server.
 */
export const xpRewardRules: readonly XpRewardRuleDefinition[] = [
  {
    key: "topic.first_completion",
    version: 1,
    name: "Topic completed",
    description: "First-time completion of an eligible Knowledge Library topic.",
    sourceEventType: "article.completed",
    xpAmount: 50,
    deduplicationPolicy: "Once ever per (user, article_key)",
    conditionsSummary: "Published eligible docs topic marked completed",
    isActive: true,
    effectiveDate: "2026-12-01",
  },
  {
    key: "roadmap.milestone_completed",
    version: 1,
    name: "Roadmap milestone",
    description: "Completing all required topics in a roadmap milestone.",
    sourceEventType: "roadmap.milestone_completed",
    xpAmount: 150,
    deduplicationPolicy: "Once ever per (user, roadmap_id, milestone_key)",
    conditionsSummary: "All milestone required nodes completed",
    isActive: true,
    effectiveDate: "2026-12-01",
  },
  {
    key: "roadmap.completed",
    version: 1,
    name: "Roadmap completed",
    description: "Completing all required nodes in an enrolled learning roadmap.",
    sourceEventType: "roadmap.completed",
    xpAmount: 500,
    deduplicationPolicy: "Once ever per (user, roadmap_id)",
    conditionsSummary: "100% of required nodes completed while enrolled",
    isActive: true,
    effectiveDate: "2026-12-01",
  },
  {
    key: "revision.completed",
    version: 1,
    name: "Spaced revision review",
    description: "Submitting honest recall feedback on an eligible due revision.",
    sourceEventType: "revision.reviewed",
    xpAmount: 25,
    deduplicationPolicy: "Once per scheduled (user, revision_item, occurrence_key)",
    conditionsSummary: "Item is currently due at or before submission timestamp",
    isActive: true,
    effectiveDate: "2026-12-01",
  },
  {
    key: "study_session.milestone",
    version: 1,
    name: "Sustained focus session",
    description:
      "Completing a server-verified study session of at least 15 active minutes.",
    sourceEventType: "study_session.completed",
    xpAmount: 30,
    deduplicationPolicy: "Once per (user, study_session_id) with activeDurationSeconds >= 900",
    conditionsSummary:
      "Server-tracked active duration >= 15 minutes (manual edits excluded)",
    isActive: true,
    effectiveDate: "2026-12-01",
  },
  {
    key: "objective.daily_completed",
    version: 1,
    name: "Daily learning objective",
    description: "Completing an active daily learning objective before expiration.",
    sourceEventType: "objective.completed",
    xpAmount: 40,
    deduplicationPolicy: "Once per (user, objective_key, period_key)",
    conditionsSummary: "Triggered by real qualifying activity within user day",
    isActive: true,
    effectiveDate: "2026-12-01",
  },
  {
    key: "objective.weekly_completed",
    version: 1,
    name: "Weekly learning objective",
    description: "Completing an active weekly learning objective.",
    sourceEventType: "objective.completed",
    xpAmount: 150,
    deduplicationPolicy: "Once per (user, objective_key, iso_week_key)",
    conditionsSummary: "Triggered by qualifying weekly study milestones",
    isActive: true,
    effectiveDate: "2026-12-01",
  },
  {
    key: "streak.milestone_reached",
    version: 1,
    name: "Study streak milestone",
    description: "Reaching configured qualifying study streak thresholds.",
    sourceEventType: "streak.milestone_reached",
    xpAmount: 75,
    deduplicationPolicy: "Once ever per (user, streak_threshold)",
    conditionsSummary: "Threshold reached via timezone-safe qualifying learning days",
    isActive: true,
    effectiveDate: "2026-12-01",
  },
  {
    key: "practice.first_completion",
    version: 1,
    name: "First eligible challenge completion",
    description: "Reserved for Phase 21 practice engine.",
    sourceEventType: "practice.challenge.completed",
    xpAmount: 100,
    deduplicationPolicy: "Once per (user, challenge_id)",
    conditionsSummary: "Inactive until Phase 21 practice service launches",
    isActive: false,
    effectiveDate: "2026-12-01",
  },
  {
    key: "assessment.completed",
    version: 1,
    name: "Eligible assessment completion",
    description: "Reserved for Phase 21 assessment engine.",
    sourceEventType: "practice.assessment.completed",
    xpAmount: 75,
    deduplicationPolicy: "Once per (user, assessment_attempt_id)",
    conditionsSummary: "Inactive until Phase 21 assessment service launches",
    isActive: false,
    effectiveDate: "2026-12-01",
  },
] as const

export function getActiveRewardRules(): XpRewardRuleDefinition[] {
  return xpRewardRules.filter((r) => r.isActive)
}

export function findRewardRule(key: string): XpRewardRuleDefinition | null {
  return xpRewardRules.find((r) => r.key === key && r.isActive) ?? null
}
