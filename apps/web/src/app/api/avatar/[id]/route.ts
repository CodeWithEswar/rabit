import { isMfaGateState } from "@rabit/auth"
import {
  generateAvatar,
  renderAvatarSvg,
  selectAvatarPalette,
} from "@rabit/avatar"
import { appError } from "@rabit/foundation/contracts"
import { NextResponse, type NextRequest } from "next/server"
import { z } from "zod"
import {
  enforceServerRateLimit,
  getServerIdentityContext,
} from "@/features/identity/identity.server"

const paramsSchema = z.object({
  id: z.uuid(),
})

const querySchema = z.object({
  mode: z.enum(["dark", "light"]).default("dark"),
  size: z.coerce.number().int().min(16).max(256).default(80),
})

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const forwarded = request.headers
    .get("x-forwarded-for")
    ?.split(",")[0]
    ?.trim()
  const rate = await enforceServerRateLimit(
    `avatar:read:${forwarded || "local"}`,
    120,
    60,
  )
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: appError("RATE_LIMITED", { retryAfter: rate.retryAfterSeconds }),
      },
      { status: 429, headers: { "Cache-Control": "no-store" } },
    )
  }

  const rawParams = await context.params
  const parsedParams = paramsSchema.safeParse(rawParams)
  const parsedQuery = querySchema.safeParse({
    mode: request.nextUrl.searchParams.get("mode") ?? undefined,
    size: request.nextUrl.searchParams.get("size") ?? undefined,
  })

  if (!parsedParams.success || !parsedQuery.success) {
    return NextResponse.json(
      { error: appError("VALIDATION_ERROR") },
      { status: 422, headers: { "Cache-Control": "no-store" } },
    )
  }

  const identity = await getServerIdentityContext()
  if (!identity.user) {
    return NextResponse.json(
      { error: appError("UNAUTHENTICATED") },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    )
  }

  if (isMfaGateState(identity.state)) {
    return NextResponse.json(
      { error: appError("FORBIDDEN") },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    )
  }

  const profile = identity.profile
  if (
    !profile ||
    profile.avatar_public_id !== parsedParams.data.id ||
    !profile.avatar_seed ||
    !profile.avatar_version
  ) {
    return NextResponse.json(
      { error: appError("NOT_FOUND") },
      { status: 404, headers: { "Cache-Control": "no-store" } },
    )
  }

  const { mode, size } = parsedQuery.data
  const palette = selectAvatarPalette(profile.avatar_seed, mode)
  const geometry = generateAvatar({
    seed: profile.avatar_seed,
    version: profile.avatar_version,
    palette,
  })

  const etag = `W/"v${profile.avatar_version}:${profile.avatar_public_id}:${palette.id}:${size}"`
  if (request.headers.get("if-none-match") === etag) {
    return new NextResponse(null, {
      status: 304,
      headers: {
        ETag: etag,
        "Cache-Control": "private, max-age=3600",
        Vary: "Cookie",
      },
    })
  }

  const svg = renderAvatarSvg(geometry, { size })
  return new NextResponse(svg, {
    status: 200,
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      ETag: etag,
      "Cache-Control": "private, max-age=3600",
      Vary: "Cookie",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy":
        "default-src 'none'; style-src 'none'; sandbox",
    },
  })
}
