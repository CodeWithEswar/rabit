import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js"
import type {
  CapabilityRegistry,
  McpMetricsCollector,
  McpStructuredLogger,
  RateLimitStore,
} from "@rabit/mcp-core"
import type { McpConfig } from "../config"
import { createRabitMcpServer } from "../server"
import type { SupabaseMcpBridge } from "../services/supabase-adapter"

export async function startStdioServer(options: {
  config: McpConfig
  registry: CapabilityRegistry
  logger: McpStructuredLogger
  metrics: McpMetricsCollector
  rateLimitStore?: RateLimitStore
  audit?: SupabaseMcpBridge["recordSecurityEvent"]
  recordRequestEvent?: SupabaseMcpBridge["recordRequestEvent"]
}) {
  const server = createRabitMcpServer({
    transport: "stdio",
    config: options.config,
    registry: options.registry,
    logger: options.logger,
    metrics: options.metrics,
    rateLimitStore: options.rateLimitStore,
    audit: options.audit,
    recordRequestEvent: options.recordRequestEvent,
    defaultNetworkKey: "stdio-local",
  })

  const transport = new StdioServerTransport()
  await server.connect(transport)
  options.logger.log("info", "rabit-mcp stdio transport started")

  const shutdown = async () => {
    options.logger.log("info", "rabit-mcp stdio shutting down")
    await server.close()
    await transport.close()
    process.exit(0)
  }

  process.on("SIGINT", () => void shutdown())
  process.on("SIGTERM", () => void shutdown())

  return { server, transport }
}
