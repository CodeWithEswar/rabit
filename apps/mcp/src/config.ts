import type { LogLevel } from "@rabit/mcp-core"
import { existsSync } from "node:fs"
import path from "node:path"
import { z } from "zod"

const blankToUndefined = (value: unknown) =>
  typeof value === "string" ? value.trim() || undefined : value

const boolFlag = z.preprocess((value) => {
  if (typeof value === "boolean") return value
  if (typeof value === "string") {
    const clean = value.trim().toLowerCase()
    if (clean === "true" || clean === "1") return true
    if (clean === "false" || clean === "0") return false
  }
  return value
}, z.boolean())

const configSchema = z.object({
  NODE_ENV: z.preprocess(
    blankToUndefined,
    z.enum(["development", "test", "production"]).default("development"),
  ),
  MCP_PORT: z.coerce.number().int().min(1).max(65535).default(3100),
  MCP_HOST: z.preprocess(blankToUndefined, z.string().default("127.0.0.1")),
  MCP_PUBLIC_URL: z.preprocess(
    blankToUndefined,
    z.url({ protocol: /^https?$/ }).optional(),
  ),
  MCP_ALLOWED_ORIGINS: z.preprocess(blankToUndefined, z.string().default("")),
  MCP_ALLOWED_HOSTS: z.preprocess(blankToUndefined, z.string().default("")),
  MCP_TRUST_PROXY: boolFlag.default(false),
  MCP_REQUIRE_AUTH: boolFlag.default(false),
  MCP_REQUEST_TIMEOUT_MS: z.coerce
    .number()
    .int()
    .min(1000)
    .max(60000)
    .default(15000),
  MCP_MAX_REQUEST_BYTES: z.coerce
    .number()
    .int()
    .min(4096)
    .max(10_485_760)
    .default(1_048_576),
  MCP_OAUTH_ISSUER: z.preprocess(
    blankToUndefined,
    z.url({ protocol: /^https?$/ }).optional(),
  ),
  MCP_OAUTH_AUDIENCE: z.preprocess(blankToUndefined, z.string().optional()),
  MCP_OAUTH_RESOURCE: z.preprocess(
    blankToUndefined,
    z.url({ protocol: /^https?$/ }).optional(),
  ),
  MCP_OPENAI_APPS_CHALLENGE_TOKEN: z.preprocess(
    blankToUndefined,
    z.string().optional(),
  ),
  MCP_LOG_LEVEL: z.preprocess(
    blankToUndefined,
    z.enum(["debug", "info", "warn", "error"]).default("info"),
  ),
  MCP_ENABLE_STDIO: boolFlag.default(true),
  MCP_DOCS_DIR: z.preprocess(blankToUndefined, z.string().optional()),
  MCP_DOCS_MANIFEST: z.preprocess(blankToUndefined, z.string().optional()),
  NEXT_PUBLIC_APP_URL: z.preprocess(
    blankToUndefined,
    z.url({ protocol: /^https?$/ }).default("http://localhost:3000"),
  ),
  NEXT_PUBLIC_SUPABASE_URL: z.preprocess(
    blankToUndefined,
    z.url({ protocol: /^https?$/ }).optional(),
  ),
  SUPABASE_SECRET_KEY: z.preprocess(blankToUndefined, z.string().optional()),
})

export interface McpConfig {
  nodeEnv: "development" | "test" | "production"
  port: number
  host: string
  publicUrl: string
  resourceUrl: string
  allowedOrigins: readonly string[]
  allowedHosts: readonly string[]
  trustProxy: boolean
  requireAuth: boolean
  requestTimeoutMs: number
  maxRequestBytes: number
  oauthIssuer: string | null
  oauthAudience: string | null
  openAiAppsChallengeToken: string | null
  logLevel: LogLevel
  enableStdio: boolean
  docsDir: string
  docsManifestPath: string
  appUrl: string
  supabaseUrl: string | null
  supabaseSecretKey: string | null
}

function resolveDefaultDocsDir(): string {
  const candidates = [
    path.resolve(process.cwd(), "apps/web/content/docs"),
    path.resolve(process.cwd(), "../web/content/docs"),
    path.resolve(process.cwd(), "../../apps/web/content/docs"),
  ]
  for (const candidate of candidates) {
    if (existsSync(candidate)) return candidate
  }
  return candidates[0]!
}

function resolveDefaultManifestPath(): string {
  const candidates = [
    path.resolve(process.cwd(), "apps/mcp/.generated/docs-manifest.json"),
    path.resolve(process.cwd(), ".generated/docs-manifest.json"),
  ]
  for (const candidate of candidates) {
    if (existsSync(candidate)) return candidate
  }
  return candidates[1]!
}

export function parseMcpConfig(
  raw: Record<string, unknown> = process.env,
): McpConfig {
  const parsed = configSchema.parse(raw)
  const defaultOrigin = `http://${parsed.MCP_HOST === "0.0.0.0" ? "127.0.0.1" : parsed.MCP_HOST}:${parsed.MCP_PORT}`
  const publicUrl = (parsed.MCP_PUBLIC_URL ?? defaultOrigin).replace(/\/$/, "")
  const resourceUrl = (parsed.MCP_OAUTH_RESOURCE ?? `${publicUrl}/mcp`).replace(
    /\/$/,
    "",
  )

  const supabaseUrl =
    parsed.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "") ?? null
  const oauthIssuer =
    parsed.MCP_OAUTH_ISSUER ?? (supabaseUrl ? `${supabaseUrl}/auth/v1` : null)

  if (parsed.NODE_ENV === "production" && !oauthIssuer) {
    throw new Error(
      "Production Rabit MCP requires MCP_OAUTH_ISSUER (or NEXT_PUBLIC_SUPABASE_URL).",
    )
  }

  const parsedOrigins = parsed.MCP_ALLOWED_ORIGINS.split(",")
    .map((v) => v.trim())
    .filter(Boolean)
  const parsedHosts = parsed.MCP_ALLOWED_HOSTS.split(",")
    .map((v) => v.trim().toLowerCase())
    .filter(Boolean)

  const defaultHosts = new Set([
    `127.0.0.1:${parsed.MCP_PORT}`,
    `localhost:${parsed.MCP_PORT}`,
    new URL(publicUrl).host.toLowerCase(),
  ])
  for (const h of parsedHosts) defaultHosts.add(h)

  return {
    nodeEnv: parsed.NODE_ENV,
    port: parsed.MCP_PORT,
    host: parsed.MCP_HOST,
    publicUrl,
    resourceUrl,
    allowedOrigins: parsedOrigins,
    allowedHosts: [...defaultHosts],
    trustProxy: parsed.MCP_TRUST_PROXY,
    requireAuth: parsed.MCP_REQUIRE_AUTH,
    requestTimeoutMs: parsed.MCP_REQUEST_TIMEOUT_MS,
    maxRequestBytes: parsed.MCP_MAX_REQUEST_BYTES,
    oauthIssuer,
    oauthAudience: parsed.MCP_OAUTH_AUDIENCE ?? "authenticated",
    openAiAppsChallengeToken: parsed.MCP_OPENAI_APPS_CHALLENGE_TOKEN ?? null,
    logLevel: parsed.MCP_LOG_LEVEL,
    enableStdio: parsed.MCP_ENABLE_STDIO,
    docsDir: parsed.MCP_DOCS_DIR ?? resolveDefaultDocsDir(),
    docsManifestPath: parsed.MCP_DOCS_MANIFEST ?? resolveDefaultManifestPath(),
    appUrl: parsed.NEXT_PUBLIC_APP_URL.replace(/\/$/, ""),
    supabaseUrl,
    supabaseSecretKey: parsed.SUPABASE_SECRET_KEY ?? null,
  }
}
