import { z } from "zod"
import { motionPreferences, recallRatings } from "./contracts"

export const roadmapActionSchema = z.object({
  roadmapId: z.string().trim().min(1).max(80),
  action: z.enum(["enroll", "pause", "resume", "archive", "restart", "set_target"]),
  targetDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
})

export const revisionCreateSchema = z.object({
  articleKey: z.string().trim().min(1).max(200),
  subjectKey: z.string().trim().max(80).nullable().optional().default(null),
})

export const revisionSubmitSchema = z.object({
  revisionItemId: z.string().uuid(),
  rating: z.enum(recallRatings),
  notes: z.string().trim().max(800).optional().default(""),
})

export const objectiveActionSchema = z.object({
  objectiveId: z.string().uuid(),
  action: z.enum(["dismiss"]),
})

export const streakPreferencesSchema = z.object({
  restDays: z
    .array(z.number().int().min(0).max(6))
    .max(2)
    .describe("Up to 2 planned weekly rest days (0=Sun..6=Sat)"),
})

export const achievementShowcaseSchema = z.object({
  showcasedKeys: z.array(z.string().trim().min(1).max(80)).max(6),
})

export const progressionPreferencesSchema = z.object({
  motionPreference: z.enum(motionPreferences).optional(),
  publicProfileEnabled: z.boolean().optional(),
  publicShowLevel: z.boolean().optional(),
  publicShowRank: z.boolean().optional(),
  publicShowStreaks: z.boolean().optional(),
  publicShowRoadmaps: z.boolean().optional(),
})
