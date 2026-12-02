import { z } from "zod"
import {
  experienceLevels,
  interestCatalog,
  learningGoalsCatalog,
  onboardingStepOrder,
  reservedUsernameSet,
  verificationPurposes,
} from "./contracts"

const experienceValues = experienceLevels.map((item) => item.value) as [
  (typeof experienceLevels)[number]["value"],
  ...(typeof experienceLevels)[number]["value"][],
]
const interestValues = interestCatalog.map((item) => item.key) as [
  (typeof interestCatalog)[number]["key"],
  ...(typeof interestCatalog)[number]["key"][],
]
const goalValues = learningGoalsCatalog.map((item) => item.key) as [
  (typeof learningGoalsCatalog)[number]["key"],
  ...(typeof learningGoalsCatalog)[number]["key"][],
]

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "Username must be at least 3 characters.")
  .max(30, "Username must be at most 30 characters.")
  .regex(
    /^[a-z][a-z0-9_]{2,29}$/,
    "Start with a letter and use only lowercase letters, numbers, or underscores.",
  )
  .refine(
    (value) => !reservedUsernameSet.has(value),
    "This username is reserved.",
  )

export const displayNameSchema = z
  .string()
  .trim()
  .min(1, "Enter a display name.")
  .max(80, "Display name must be at most 80 characters.")

export const bioSchema = z
  .string()
  .trim()
  .max(280, "Biography must be at most 280 characters.")

export const profileStepSchema = z.object({
  displayName: displayNameSchema,
  username: usernameSchema,
  bio: bioSchema.default(""),
})

export const experienceSchema = z.enum(experienceValues)

export const experienceStepSchema = z.object({
  experience: experienceSchema.nullable(),
})

export const interestsStepSchema = z.object({
  interests: z.array(z.enum(interestValues)).max(interestValues.length),
})

export const goalsStepSchema = z.object({
  goals: z.array(z.enum(goalValues)).max(goalValues.length),
  dailyStudyMinutes: z
    .union([z.literal(0), z.literal(15), z.literal(30), z.literal(60)])
    .nullable(),
})

export const densitySchema = z.enum(["compact", "comfortable", "spacious"])
export const appearanceModeSchema = z.enum(["dark", "light", "system"])

export const onboardingStepSchema = z.enum(onboardingStepOrder)

export const onboardingCompletionSchema = z.object({
  displayName: displayNameSchema,
  username: usernameSchema,
  bio: bioSchema.default(""),
  experience: experienceSchema.nullable(),
  interests: z.array(z.enum(interestValues)).max(interestValues.length),
  goals: z.array(z.enum(goalValues)).max(goalValues.length),
  dailyStudyMinutes: z
    .union([z.literal(0), z.literal(15), z.literal(30), z.literal(60)])
    .nullable(),
  completedSteps: z.array(onboardingStepSchema),
  skippedSteps: z.array(
    z.enum(["experience", "interests", "goals", "appearance"]),
  ),
})

export const totpCodeSchema = z
  .string()
  .trim()
  .regex(/^\d{6}$/, "Enter the 6-digit verification code.")

export const enrollFactorSchema = z.object({
  friendlyName: z
    .string()
    .trim()
    .min(1, "Enter a label for this authenticator.")
    .max(48, "Label must be at most 48 characters."),
})

export const accountProfileUpdateSchema = z.object({
  displayName: displayNameSchema,
  username: usernameSchema,
  bio: bioSchema.default(""),
  experience: experienceSchema.nullable(),
})

export const accountPreferencesUpdateSchema = z.object({
  interests: z.array(z.enum(interestValues)).max(interestValues.length),
  goals: z.array(z.enum(goalValues)).max(goalValues.length),
  dailyStudyMinutes: z
    .union([z.literal(0), z.literal(15), z.literal(30), z.literal(60)])
    .nullable(),
})

export const appearanceSyncSchema = z.object({
  appearanceMode: appearanceModeSchema,
  activeCustomThemeId: z.uuid().nullable(),
  builtinThemeKey: z.string().trim().max(64).nullable(),
  systemLightThemeKey: z.string().trim().min(1).max(64),
  systemDarkThemeKey: z.string().trim().min(1).max(64),
  interfaceFontKey: z.string().trim().max(64).nullable(),
  readingFontKey: z.string().trim().max(64).nullable(),
  codeFontKey: z.string().trim().max(64).nullable(),
  density: densitySchema,
  expectedRevision: z.number().int().min(1),
})

export const deleteAccountSchema = z.object({
  confirmation: z.literal("DELETE", {
    error: "Type DELETE to confirm account deletion.",
  }),
})

export const verificationPurposeSchema = z.enum(verificationPurposes)

export const identityVerificationSubmitSchema = z.object({
  purpose: verificationPurposeSchema,
  factorId: z.uuid("Select an authenticator factor."),
  code: totpCodeSchema,
  resourceKey: z.string().trim().max(160).optional(),
})

export const removeFactorSchema = z.object({
  factorId: z.uuid("Invalid authenticator factor identifier."),
})

export const revokeSessionsSchema = z.object({
  scope: z.enum(["others", "global"]),
})
