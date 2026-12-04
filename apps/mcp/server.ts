import type { DocsManifest } from "@rabit/mcp-core"
import docsManifest from "./.generated/docs-manifest.json" with { type: "json" }
import { buildRabitMcpHttpServer, buildRabitMcpRuntime } from "./src/index"

const env = process.env
const publicHost =
  env.VERCEL_ENV === "production"
    ? (env.VERCEL_PROJECT_PRODUCTION_URL ?? env.VERCEL_URL)
    : env.VERCEL_URL

const runtime = buildRabitMcpRuntime(
  {
    ...env,
    MCP_PORT: env.PORT ?? env.MCP_PORT,
    MCP_HOST: env.MCP_HOST ?? "0.0.0.0",
    MCP_PUBLIC_URL:
      env.MCP_PUBLIC_URL?.trim() || (publicHost && `https://${publicHost}`),
    MCP_ALLOWED_HOSTS: [
      env.MCP_ALLOWED_HOSTS,
      env.VERCEL_URL,
      env.VERCEL_BRANCH_URL,
    ]
      .filter(Boolean)
      .join(","),
  },
  docsManifest as DocsManifest,
)

if (
  env.VERCEL === "1" &&
  (!runtime.config.supabaseUrl || !runtime.config.supabaseSecretKey)
) {
  throw new Error(
    "Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY on the Rabit MCP project to enforce OAuth grants.",
  )
}

const server = buildRabitMcpHttpServer(runtime)
server.listen(runtime.config.port, runtime.config.host)
