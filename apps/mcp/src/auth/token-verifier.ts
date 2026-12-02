import { McpPolicyError, type McpPrincipal } from "@rabit/mcp-core"
import {
  createRemoteJWKSet,
  jwtVerify,
  type JWTPayload,
  type JWTVerifyGetKey,
} from "jose"

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export type GrantLookupFn = (
  userId: string,
  clientId: string,
) => Promise<{
  grantId: string
  scopes: readonly string[]
  revokedAt: string | null
} | null>

export interface AccessTokenVerifier {
  verifyBearer(token: string): Promise<McpPrincipal>
}

export function createSupabaseJwtVerifier(options: {
  issuer: string
  audience?: string | null
  jwksUrl?: string
  lookupGrant?: GrantLookupFn
  getVerificationKeySet?: JWTVerifyGetKey
}): AccessTokenVerifier {
  const issuer = options.issuer.replace(/\/$/, "")
  const jwks =
    options.getVerificationKeySet ??
    createRemoteJWKSet(
      new URL(options.jwksUrl ?? `${issuer}/.well-known/jwks.json`),
      { cacheMaxAge: 300_000, cooldownDuration: 30_000 },
    )

  return {
    async verifyBearer(token: string): Promise<McpPrincipal> {
      if (!token || token.length > 8192) {
        throw new McpPolicyError(
          "UNAUTHENTICATED",
          "Invalid bearer token.",
          401,
        )
      }

      let payload: JWTPayload
      try {
        const verified = await jwtVerify(token, jwks, {
          issuer,
          audience: options.audience ?? undefined,
        })
        payload = verified.payload
      } catch {
        throw new McpPolicyError(
          "UNAUTHENTICATED",
          "Invalid or expired access token.",
          401,
        )
      }

      const subject = payload.sub
      if (!subject || !UUID_PATTERN.test(subject)) {
        throw new McpPolicyError(
          "UNAUTHENTICATED",
          "Token is missing a valid subject claim.",
          401,
        )
      }

      // Reject ID tokens presented in place of OAuth access tokens.
      if (
        typeof payload.nonce === "string" &&
        !payload.client_id &&
        !payload.azp
      ) {
        throw new McpPolicyError(
          "UNAUTHENTICATED",
          "ID tokens cannot be accepted as MCP access tokens.",
          401,
        )
      }

      const clientId =
        typeof payload.client_id === "string"
          ? payload.client_id
          : typeof payload.azp === "string"
            ? payload.azp
            : undefined

      if (!clientId) {
        throw new McpPolicyError(
          "UNAUTHENTICATED",
          "Token is missing an authorized OAuth client identifier.",
          401,
        )
      }

      let scopes: readonly string[] = []
      let grantId: string | undefined

      if (options.lookupGrant) {
        const grant = await options.lookupGrant(subject, clientId)
        if (!grant || grant.revokedAt) {
          throw new McpPolicyError(
            "UNAUTHENTICATED",
            "MCP client authorization has not been granted or was revoked.",
            401,
          )
        }
        scopes = grant.scopes
        grantId = grant.grantId
      } else if (typeof payload.scope === "string") {
        scopes = payload.scope.split(/\s+/).filter(Boolean)
      }

      return {
        authenticated: true,
        userId: subject,
        clientId,
        scopes,
        grantId,
        expiresAt: payload.exp,
      }
    },
  }
}
