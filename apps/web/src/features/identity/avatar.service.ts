import "server-only"

import { createHmac } from "node:crypto"
import {
  AVATAR_GENERATOR_VERSION,
  isSupportedAvatarVersion,
  isValidAvatarSeed,
} from "@rabit/avatar"
import { serverEnv } from "@/config/env.server"
import { resolveAvatarSecret } from "@/config/env-schema.server"
import {
  createSupabaseAdminClient,
  hasSupabaseAdminConfig,
} from "@/lib/supabase/admin"
import { recordSecurityEvent } from "./identity.server"

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export type UserAvatarMetadata = {
  seed: string
  version: number
  publicId: string
  createdAt: string
}

/**
 * Derives a deterministic 256-bit geometric avatar seed from the immutable
 * Supabase user UUID using domain-separated server HMAC-SHA-256.
 */
export function deriveAvatarSeed(
  userId: string,
  version: number = AVATAR_GENERATOR_VERSION,
): string {
  if (!UUID_PATTERN.test(userId)) {
    throw new Error("Expected a valid UUID user identifier")
  }
  if (!isSupportedAvatarVersion(version)) {
    throw new Error(`Unsupported avatar generator version: ${version}`)
  }

  const secret = resolveAvatarSecret(serverEnv)
  return createHmac("sha256", secret)
    .update(`rabit:avatar:v${version}:${userId.toLowerCase()}`)
    .digest("hex")
}

/**
 * Idempotently and concurrently safely initializes avatar identity metadata for
 * a profile that does not yet have one. Never overwrites existing valid seeds.
 */
export async function ensureUserAvatarInitialized(
  userId: string,
  requestId?: string,
): Promise<UserAvatarMetadata | null> {
  if (!hasSupabaseAdminConfig()) return null

  const admin = createSupabaseAdminClient()
  const { data: existing, error: fetchError } = await admin
    .from("profiles")
    .select("avatar_seed, avatar_version, avatar_created_at, avatar_public_id")
    .eq("id", userId)
    .maybeSingle()

  if (fetchError || !existing) return null

  if (
    existing.avatar_seed &&
    isValidAvatarSeed(existing.avatar_seed) &&
    existing.avatar_version &&
    existing.avatar_created_at
  ) {
    return {
      seed: existing.avatar_seed,
      version: existing.avatar_version,
      publicId: existing.avatar_public_id,
      createdAt: existing.avatar_created_at,
    }
  }

  const version = AVATAR_GENERATOR_VERSION
  const seed = deriveAvatarSeed(userId, version)
  const createdAt = new Date().toISOString()

  const { data: updated, error: updateError } = await admin
    .from("profiles")
    .update({
      avatar_seed: seed,
      avatar_version: version,
      avatar_created_at: createdAt,
    })
    .eq("id", userId)
    .is("avatar_seed", null)
    .select("avatar_seed, avatar_version, avatar_created_at, avatar_public_id")
    .maybeSingle()

  if (
    updated?.avatar_seed &&
    updated.avatar_version &&
    updated.avatar_created_at
  ) {
    await recordSecurityEvent({
      userId,
      eventType: "avatar.initialized",
      outcome: "success",
      requestId,
      metadata: {
        version: updated.avatar_version,
        publicId: updated.avatar_public_id,
      },
    })
    return {
      seed: updated.avatar_seed,
      version: updated.avatar_version,
      publicId: updated.avatar_public_id,
      createdAt: updated.avatar_created_at,
    }
  }

  if (updateError) {
    // Re-read in case a concurrent initialization won the race cleanly.
    const { data: raced } = await admin
      .from("profiles")
      .select(
        "avatar_seed, avatar_version, avatar_created_at, avatar_public_id",
      )
      .eq("id", userId)
      .maybeSingle()

    if (raced?.avatar_seed && raced.avatar_version && raced.avatar_created_at) {
      return {
        seed: raced.avatar_seed,
        version: raced.avatar_version,
        publicId: raced.avatar_public_id,
        createdAt: raced.avatar_created_at,
      }
    }
    return null
  }

  return null
}

/**
 * Bounded, idempotent backfill utility for profiles created prior to Phase 11.
 */
export async function backfillMissingProfileAvatars(batchSize = 50): Promise<{
  scanned: number
  initialized: number
  failed: number
}> {
  if (!hasSupabaseAdminConfig()) {
    return { scanned: 0, initialized: 0, failed: 0 }
  }

  const boundedLimit = Math.max(1, Math.min(200, Math.trunc(batchSize)))
  const admin = createSupabaseAdminClient()
  const { data: rows, error } = await admin
    .from("profiles")
    .select("id")
    .is("avatar_seed", null)
    .order("created_at", { ascending: true })
    .limit(boundedLimit)

  if (error || !rows || rows.length === 0) {
    return { scanned: 0, initialized: 0, failed: 0 }
  }

  let initialized = 0
  let failed = 0
  for (const row of rows) {
    const res = await ensureUserAvatarInitialized(row.id)
    if (res) initialized += 1
    else failed += 1
  }

  return { scanned: rows.length, initialized, failed }
}
