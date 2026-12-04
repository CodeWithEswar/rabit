import {
  CapabilityRegistry,
  DocumentationService,
  loadDocsManifest,
  McpMetricsCollector,
  McpStructuredLogger,
  registerAccountCapabilities,
  registerAlgorithmCapabilities,
  registerAptitudeCapabilities,
  registerDocumentationCapabilities,
  registerLearningCapabilities,
  registerThemeCapabilities,
  registerWorkspaceCapabilities,
  type DocsManifest,
} from "@rabit/mcp-core"
import { parseMcpConfig } from "./config"
import { createSupabaseJwtVerifier } from "./auth/token-verifier"
import { createSupabaseMcpBridge } from "./services/supabase-adapter"
import { createRabitHttpServer } from "./transports/http"
import { startStdioServer } from "./transports/stdio"

export { parseMcpConfig } from "./config"
export { createSupabaseJwtVerifier } from "./auth/token-verifier"
export { createRabitMcpServer } from "./server"
export { createRabitHttpServer } from "./transports/http"
export { startStdioServer } from "./transports/stdio"

export function buildRabitMcpRuntime(
  rawEnv: Record<string, unknown> = process.env,
  docsManifest?: DocsManifest,
) {
  const config = parseMcpConfig(rawEnv)
  const logger = new McpStructuredLogger("rabit-mcp", config.logLevel)
  const metrics = new McpMetricsCollector()

  const docsService = new DocumentationService(
    docsManifest ??
      loadDocsManifest({
        manifestPath: config.docsManifestPath,
        contentDocsDir: config.docsDir,
        siteOrigin: config.appUrl,
      }),
  )
  const supabaseBridge = createSupabaseMcpBridge({
    supabaseUrl: config.supabaseUrl,
    supabaseSecretKey: config.supabaseSecretKey,
  })

  const registry = new CapabilityRegistry()
  registerDocumentationCapabilities(registry, docsService)
  registerAccountCapabilities(registry, supabaseBridge.account)
  registerThemeCapabilities(registry, supabaseBridge.themes)
  registerWorkspaceCapabilities(registry, supabaseBridge.workspace, docsService)
  registerLearningCapabilities(registry, supabaseBridge.learning)
  registerAlgorithmCapabilities(registry)
  registerAptitudeCapabilities(registry, supabaseBridge.learning)

  const tokenVerifier = config.oauthIssuer
    ? createSupabaseJwtVerifier({
        issuer: config.oauthIssuer,
        audience: config.oauthAudience,
        lookupGrant: config.supabaseSecretKey
          ? supabaseBridge.lookupGrant
          : undefined,
      })
    : null

  return {
    config,
    logger,
    metrics,
    docsService,
    supabaseBridge,
    registry,
    tokenVerifier,
  }
}

export function buildRabitMcpHttpServer(
  runtime: ReturnType<typeof buildRabitMcpRuntime>,
) {
  return createRabitHttpServer({
    config: runtime.config,
    registry: runtime.registry,
    logger: runtime.logger,
    metrics: runtime.metrics,
    docsReady: () => runtime.docsService.isAvailable(),
    tokenVerifier: runtime.tokenVerifier,
    rateLimitStore: runtime.supabaseBridge.rateLimitStore,
    audit: runtime.supabaseBridge.recordSecurityEvent,
    recordRequestEvent: runtime.supabaseBridge.recordRequestEvent,
  })
}

async function main() {
  const useStdio =
    process.argv.includes("--transport=stdio") ||
    process.argv.includes("--stdio") ||
    process.env.MCP_TRANSPORT === "stdio"
  const runtime = buildRabitMcpRuntime()

  if (useStdio) {
    if (!runtime.config.enableStdio) {
      runtime.logger.log(
        "error",
        "STDIO transport is disabled by configuration",
      )
      process.exit(1)
    }
    await startStdioServer({
      config: runtime.config,
      registry: runtime.registry,
      logger: runtime.logger,
      metrics: runtime.metrics,
      rateLimitStore: runtime.supabaseBridge.rateLimitStore,
      audit: runtime.supabaseBridge.recordSecurityEvent,
      recordRequestEvent: runtime.supabaseBridge.recordRequestEvent,
    })
    return
  }

  const httpServer = buildRabitMcpHttpServer(runtime)

  await new Promise<void>((resolve) => {
    httpServer.listen(runtime.config.port, runtime.config.host, () => {
      runtime.logger.log("info", "rabit-mcp http transport listening", {
        host: runtime.config.host,
        port: runtime.config.port,
        resource: runtime.config.resourceUrl,
        tools: runtime.registry.getTools(true).length,
      })
      resolve()
    })
  })

  const shutdown = () => {
    runtime.logger.log("info", "rabit-mcp http shutting down")
    httpServer.close(() => process.exit(0))
  }
  process.on("SIGINT", shutdown)
  process.on("SIGTERM", shutdown)
}

if (import.meta.main) {
  void main()
}
