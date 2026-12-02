import { z } from "zod"

export const distanceUnitSchema = z.enum(["mm", "cm", "m", "km", "mi"])
export const timeUnitSchema = z.enum(["s", "min", "h", "day"])
export const speedUnitSchema = z.enum(["mps", "kmph", "mph"])

export const finiteQuantityInputSchema = z.union([
  z.number().finite(),
  z.string().trim().min(1).max(64),
])

export const solveForUnknownSchema = z.object({
  solveFor: z.enum(["distance", "speed", "time"]),
  distance: finiteQuantityInputSchema.optional(),
  distanceUnit: distanceUnitSchema.default("km"),
  speed: finiteQuantityInputSchema.optional(),
  speedUnit: speedUnitSchema.default("kmph"),
  time: finiteQuantityInputSchema.optional(),
  timeUnit: timeUnitSchema.default("h"),
})

export const journeySegmentSchema = z.object({
  id: z.string().min(1),
  kind: z.enum(["travel", "rest"]).default("travel"),
  distance: finiteQuantityInputSchema.optional(),
  distanceUnit: distanceUnitSchema.default("km"),
  speed: finiteQuantityInputSchema.optional(),
  speedUnit: speedUnitSchema.default("kmph"),
  restDuration: finiteQuantityInputSchema.optional(),
  restDurationUnit: timeUnitSchema.default("min"),
})

export const relativeMotionInputSchema = z.object({
  scenario: z.enum([
    "toward",
    "away",
    "pursuit",
    "equal-speed",
    "delayed-start",
  ]),
  speedA: finiteQuantityInputSchema,
  speedB: finiteQuantityInputSchema,
  speedUnit: speedUnitSchema.default("kmph"),
  separation: finiteQuantityInputSchema,
  distanceUnit: distanceUnitSchema.default("km"),
  delayBHours: finiteQuantityInputSchema.default(0),
})

export const trainCrossingInputSchema = z.object({
  scenario: z.enum([
    "pole",
    "platform",
    "two-trains-opposite",
    "two-trains-same",
  ]),
  lengthA: finiteQuantityInputSchema,
  obstacleOrLengthB: finiteQuantityInputSchema.default(0),
  lengthUnit: distanceUnitSchema.default("m"),
  speedA: finiteQuantityInputSchema,
  speedB: finiteQuantityInputSchema.default(0),
  speedUnit: speedUnitSchema.default("kmph"),
  initialGapMeters: finiteQuantityInputSchema.default(0),
})

export const boatStreamInputSchema = z.object({
  boatSpeed: finiteQuantityInputSchema,
  streamSpeed: finiteQuantityInputSchema,
  speedUnit: speedUnitSchema.default("kmph"),
  distance: finiteQuantityInputSchema,
  distanceUnit: distanceUnitSchema.default("km"),
  direction: z.enum(["downstream", "upstream", "both"]).default("both"),
})

export const linearRaceInputSchema = z.object({
  raceLength: finiteQuantityInputSchema,
  distanceUnit: distanceUnitSchema.default("m"),
  speedA: finiteQuantityInputSchema,
  speedB: finiteQuantityInputSchema,
  speedUnit: speedUnitSchema.default("mps"),
  headStartA: finiteQuantityInputSchema.default(0),
  headStartB: finiteQuantityInputSchema.default(0),
})

export const circularTrackInputSchema = z.object({
  circumference: finiteQuantityInputSchema,
  distanceUnit: distanceUnitSchema.default("m"),
  speedA: finiteQuantityInputSchema,
  speedB: finiteQuantityInputSchema,
  speedUnit: speedUnitSchema.default("mps"),
  direction: z.enum(["same", "opposite"]),
  startA: finiteQuantityInputSchema.default(0),
  startB: finiteQuantityInputSchema.default(0),
})
