import { z } from "zod"

const httpUrl = z.url({ protocol: /^https?$/ })
export const blankToUndefined = (value: unknown) =>
  typeof value === "string" ? value.trim() || undefined : value

const publicSchema = z.object({
  NEXT_PUBLIC_APP_URL: z.preprocess(
    blankToUndefined,
    httpUrl.default("http://localhost:3000"),
  ),
  NEXT_PUBLIC_SUPABASE_URL: z.preprocess(blankToUndefined, httpUrl.optional()),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.preprocess(
    blankToUndefined,
    z
      .string()
      .regex(/^sb_publishable_[\w-]+$/, "Expected a Supabase publishable key")
      .optional(),
  ),
  NEXT_PUBLIC_SENTRY_DSN: z.preprocess(blankToUndefined, httpUrl.optional()),
  NEXT_PUBLIC_MCP_URL: z.preprocess(blankToUndefined, httpUrl.optional()),
})

export function parseEnvironment<Schema extends z.ZodType>(
  schema: Schema,
  values: unknown,
) {
  const result = schema.safeParse(values)
  if (!result.success) {
    const issues = result.error.issues.map(
      ({ path, message }) => `${path.join(".")}: ${message}`,
    )
    throw new Error(
      `Invalid Rabit environment configuration\n${issues.join("\n")}`,
    )
  }
  return result.data
}

export function parsePublicEnv(values: unknown) {
  return parseEnvironment(publicSchema, values)
}

export function getSupabaseConfig(env: ReturnType<typeof parsePublicEnv>) {
  const url = env.NEXT_PUBLIC_SUPABASE_URL
  const publishableKey = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY

  return url && publishableKey ? { url, publishableKey } : undefined
}

export function requireSupabaseConfig(env: ReturnType<typeof parsePublicEnv>) {
  const config = getSupabaseConfig(env)
  if (!config) {
    throw new Error(
      "Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to use Supabase",
    )
  }
  return config
}
