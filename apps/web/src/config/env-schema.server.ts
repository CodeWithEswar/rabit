import { z } from "zod"

import { blankToUndefined, parseEnvironment } from "./env-schema.ts"

const optionalText = z.preprocess(blankToUndefined, z.string().optional())
const serverSchema = z.object({
  SUPABASE_SECRET_KEY: optionalText,
  RABIT_AVATAR_SECRET: optionalText,
  AVATAR_SECRET: optionalText,
  CLOUDFLARE_ACCOUNT_ID: optionalText,
  R2_ACCESS_KEY_ID: optionalText,
  R2_SECRET_ACCESS_KEY: optionalText,
  R2_BUCKET_NAME: optionalText,
  MCP_INTERNAL_URL: z.preprocess(
    blankToUndefined,
    z.url({ protocol: /^https?$/ }).optional(),
  ),
})

export function parseServerEnv(values: unknown) {
  return parseEnvironment(serverSchema, values)
}

const MIN_SECRET_LENGTH = 32

/**
 * Resolves and validates the server-only 256-bit HMAC key for avatar seed derivation.
 * Never silently falls back to a predictable key in production.
 */
export function resolveAvatarSecret(
  env: ReturnType<typeof parseServerEnv>,
): string {
  const candidate = env.RABIT_AVATAR_SECRET ?? env.AVATAR_SECRET
  if (!candidate || candidate.length < MIN_SECRET_LENGTH) {
    throw new Error(
      "RABIT_AVATAR_SECRET (or AVATAR_SECRET) must be configured with at least 256 bits of entropy.",
    )
  }
  return candidate
}
