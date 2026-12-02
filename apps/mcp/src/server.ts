import {
  McpServer,
  ResourceTemplate,
} from "@modelcontextprotocol/sdk/server/mcp.js"
import type { AuthInfo } from "@modelcontextprotocol/sdk/server/auth/types.js"
import type { RequestHandlerExtra } from "@modelcontextprotocol/sdk/shared/protocol.js"
import type {
  ServerNotification,
  ServerRequest,
} from "@modelcontextprotocol/sdk/types.js"
import {
  CapabilityRegistry,
  createRateLimitEvaluator,
  evaluateCapabilityPolicy,
  MCP_SERVER_NAME,
  MCP_SERVER_VERSION,
  McpMetricsCollector,
  McpPolicyError,
  McpStructuredLogger,
  normalizeMcpError,
  type McpPrincipal,
  type McpRequestContext,
  type RateLimitStore,
} from "@rabit/mcp-core"
import { randomUUID } from "node:crypto"
import type { McpConfig } from "./config"
import type { SupabaseMcpBridge } from "./services/supabase-adapter"

export type CreateRabitMcpServerOptions = {
  transport: "http" | "stdio"
  config: McpConfig
  registry: CapabilityRegistry
  logger: McpStructuredLogger
  metrics: McpMetricsCollector
  rateLimitStore?: RateLimitStore
  audit?: SupabaseMcpBridge["recordSecurityEvent"]
  recordRequestEvent?: SupabaseMcpBridge["recordRequestEvent"]
  defaultNetworkKey?: string
}

function resolvePrincipalFromExtra(
  extra: RequestHandlerExtra<ServerRequest, ServerNotification>,
): McpPrincipal {
  const auth = extra.authInfo as AuthInfo | undefined
  if (!auth) {
    return { authenticated: false, scopes: [] }
  }
  const userId =
    typeof auth.extra?.userId === "string" ? auth.extra.userId : undefined
  const grantId =
    typeof auth.extra?.grantId === "string" ? auth.extra.grantId : undefined

  return {
    authenticated: Boolean(userId),
    userId,
    clientId: auth.clientId,
    scopes: auth.scopes,
    grantId,
    expiresAt: auth.expiresAt,
  }
}

async function withTimeoutAndSignal<T>(
  timeoutMs: number,
  parentSignal: AbortSignal,
  run: (signal: AbortSignal) => Promise<T>,
): Promise<T> {
  if (parentSignal.aborted) {
    const err = new Error("Aborted")
    err.name = "AbortError"
    throw err
  }

  const controller = new AbortController()
  const onParentAbort = () => controller.abort(parentSignal.reason)
  parentSignal.addEventListener("abort", onParentAbort, { once: true })

  let timer: ReturnType<typeof setTimeout> | null = null
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      controller.abort(new Error("REQUEST_TIMEOUT"))
      reject(new Error("REQUEST_TIMEOUT"))
    }, timeoutMs)
  })

  try {
    return await Promise.race([run(controller.signal), timeoutPromise])
  } finally {
    if (timer) clearTimeout(timer)
    parentSignal.removeEventListener("abort", onParentAbort)
  }
}

export function createRabitMcpServer(
  options: CreateRabitMcpServerOptions,
): McpServer {
  const server = new McpServer(
    {
      name: MCP_SERVER_NAME,
      version: MCP_SERVER_VERSION,
    },
    {
      capabilities: {
        tools: { listChanged: false },
        resources: { listChanged: false, subscribe: false },
        prompts: { listChanged: false },
      },
    },
  )

  const enforceRateLimit = createRateLimitEvaluator(options.rateLimitStore)

  // Register only implemented and available tools
  for (const tool of options.registry.getTools(true)) {
    server.registerTool(
      tool.name,
      {
        title: tool.title,
        description: tool.description,
        inputSchema: tool.inputSchema,
        outputSchema: tool.outputSchema,
        annotations: tool.annotations,
      },
      async (rawArgs, extra) => {
        const requestId = randomUUID()
        const startedAt = Date.now()
        const principal = resolvePrincipalFromExtra(extra)
        options.metrics.beginRequest()

        const reqCtx: McpRequestContext = {
          requestId,
          transport: options.transport,
          principal,
          signal: extra.signal,
          startedAt,
          clientNetworkKey: options.defaultNetworkKey ?? options.transport,
        }

        try {
          evaluateCapabilityPolicy(principal, tool.policy)

          const parsedInput = tool.inputSchema.safeParse(rawArgs ?? {})
          if (!parsedInput.success) {
            throw new McpPolicyError(
              "VALIDATION_ERROR",
              `Invalid arguments for ${tool.name}.`,
              422,
            )
          }

          const rate = await enforceRateLimit({
            authenticated: principal.authenticated,
            operation: tool.policy.operation,
            capabilityName: tool.name,
            subjectKey:
              principal.userId && principal.clientId
                ? `${principal.userId}:${principal.clientId}`
                : (reqCtx.clientNetworkKey ?? "anon"),
          })
          if (!rate.allowed) {
            options.metrics.recordRateLimit()
            void options.audit?.({
              userId: principal.userId ?? null,
              eventType: "mcp.rate_limit.exceeded",
              outcome: "denied",
              requestId,
              metadata: {
                capability: tool.name,
                retryAfter: rate.retryAfterSeconds,
              },
            })
            throw new McpPolicyError(
              "RATE_LIMITED",
              `Rate limit exceeded. Retry after ${rate.retryAfterSeconds}s.`,
              429,
            )
          }

          const output = await withTimeoutAndSignal(
            options.config.requestTimeoutMs,
            extra.signal,
            async (signal) =>
              tool.handler(parsedInput.data, {
                request: { ...reqCtx, signal },
              }),
          )

          const parsedOutput = tool.outputSchema.parse(output)
          const durationMs = Date.now() - startedAt
          options.metrics.recordCapability(tool.name, "success", durationMs)
          void options.recordRequestEvent?.({
            userId: principal.userId ?? null,
            grantId: principal.grantId ?? null,
            clientId: principal.clientId ?? options.transport,
            capabilityName: tool.name,
            capabilityType: "tool",
            outcome: "success",
            authOutcome: principal.authenticated ? "allowed" : "public",
            durationMs,
            requestId,
            transport: options.transport,
          })
          options.logger.log("info", "mcp tool executed", {
            requestId,
            transport: options.transport,
            capability: tool.name,
            durationMs,
            outcome: "success",
            authenticated: principal.authenticated,
          })

          return {
            structuredContent: parsedOutput as Record<string, unknown>,
            content: [
              {
                type: "text",
                text: JSON.stringify(parsedOutput),
              },
            ],
          }
        } catch (error) {
          const durationMs = Date.now() - startedAt
          const normalized = normalizeMcpError(error, requestId)
          if (normalized.code === "UNAUTHENTICATED") {
            options.metrics.recordAuthFailure()
          } else if (normalized.code === "FORBIDDEN") {
            options.metrics.recordScopeDenial()
            void options.audit?.({
              userId: principal.userId ?? null,
              eventType: "mcp.scope.denied",
              outcome: "denied",
              requestId,
              metadata: { capability: tool.name },
            })
          }
          const outcome =
            normalized.code === "REQUEST_TIMEOUT"
              ? "timeout"
              : normalized.code === "CANCELLED"
                ? "cancelled"
                : normalized.code === "FORBIDDEN" ||
                    normalized.code === "UNAUTHENTICATED"
                  ? "denied"
                  : "error"
          void options.recordRequestEvent?.({
            userId: principal.userId ?? null,
            grantId: principal.grantId ?? null,
            clientId: principal.clientId ?? options.transport,
            capabilityName: tool.name,
            capabilityType: "tool",
            outcome,
            authOutcome:
              normalized.code === "UNAUTHENTICATED"
                ? "unauthenticated"
                : normalized.code === "FORBIDDEN"
                  ? "scope_denied"
                  : principal.authenticated
                    ? "allowed"
                    : "public",
            errorCode: normalized.code,
            durationMs,
            requestId,
            transport: options.transport,
          })
          options.metrics.recordCapability(
            tool.name,
            outcome === "denied" ? "error" : outcome,
            durationMs,
          )
          options.logger.log("warn", "mcp tool rejected", {
            requestId,
            transport: options.transport,
            capability: tool.name,
            durationMs,
            outcome,
            errorCode: normalized.code,
          })

          return {
            isError: true,
            content: [
              {
                type: "text",
                text: normalized.message,
              },
            ],
          }
        } finally {
          options.metrics.endRequest()
        }
      },
    )
  }

  // Register static resources
  for (const resource of options.registry.getResources(true)) {
    server.registerResource(
      resource.name,
      resource.uri,
      {
        title: resource.title,
        description: resource.description,
        mimeType: resource.mimeType,
      },
      async (_uri, extra) => {
        const requestId = randomUUID()
        const startedAt = Date.now()
        const principal = resolvePrincipalFromExtra(extra)
        try {
          evaluateCapabilityPolicy(principal, resource.policy)
          const result = await resource.read({
            request: {
              requestId,
              transport: options.transport,
              principal,
              signal: extra.signal,
              startedAt,
            },
          })
          const durationMs = Date.now() - startedAt
          void options.recordRequestEvent?.({
            userId: principal.userId ?? null,
            grantId: principal.grantId ?? null,
            clientId: principal.clientId ?? options.transport,
            capabilityName: resource.name,
            capabilityType: "resource",
            outcome: "success",
            authOutcome: principal.authenticated ? "allowed" : "public",
            durationMs,
            requestId,
            transport: options.transport,
          })
          return {
            contents: [
              {
                uri: resource.uri,
                mimeType: result.mimeType ?? resource.mimeType,
                text: result.text,
              },
            ],
          }
        } catch (err) {
          const normalized = normalizeMcpError(err, requestId)
          void options.recordRequestEvent?.({
            userId: principal.userId ?? null,
            grantId: principal.grantId ?? null,
            clientId: principal.clientId ?? options.transport,
            capabilityName: resource.name,
            capabilityType: "resource",
            outcome: normalized.code === "FORBIDDEN" ? "denied" : "error",
            authOutcome:
              normalized.code === "FORBIDDEN"
                ? "scope_denied"
                : principal.authenticated
                  ? "allowed"
                  : "public",
            errorCode: normalized.code,
            durationMs: Date.now() - startedAt,
            requestId,
            transport: options.transport,
          })
          throw err
        }
      },
    )
  }

  // Register dynamic resource templates
  for (const template of options.registry.getResourceTemplates(true)) {
    server.registerResource(
      template.name,
      new ResourceTemplate(template.uriTemplate, {
        list: template.list
          ? async (extra) => {
              const principal = resolvePrincipalFromExtra(extra)
              if (
                template.policy.visibility === "authenticated" &&
                !principal.authenticated
              ) {
                return { resources: [] }
              }
              const items = await template.list!({
                request: {
                  requestId: randomUUID(),
                  transport: options.transport,
                  principal,
                  signal: extra.signal,
                  startedAt: Date.now(),
                },
              })
              return { resources: [...items] }
            }
          : undefined,
      }),
      {
        title: template.title,
        description: template.description,
        mimeType: template.mimeType,
      },
      async (uri, variables, extra) => {
        const requestId = randomUUID()
        const startedAt = Date.now()
        const principal = resolvePrincipalFromExtra(extra)
        try {
          evaluateCapabilityPolicy(principal, template.policy)
          const result = await template.read(uri, variables, {
            request: {
              requestId,
              transport: options.transport,
              principal,
              signal: extra.signal,
              startedAt,
            },
          })
          void options.recordRequestEvent?.({
            userId: principal.userId ?? null,
            grantId: principal.grantId ?? null,
            clientId: principal.clientId ?? options.transport,
            capabilityName: template.name,
            capabilityType: "resource",
            outcome: "success",
            authOutcome: principal.authenticated ? "allowed" : "public",
            durationMs: Date.now() - startedAt,
            requestId,
            transport: options.transport,
          })
          return {
            contents: [
              {
                uri: uri.toString(),
                mimeType: result.mimeType ?? template.mimeType,
                text: result.text,
              },
            ],
          }
        } catch (err) {
          const normalized = normalizeMcpError(err, requestId)
          void options.recordRequestEvent?.({
            userId: principal.userId ?? null,
            grantId: principal.grantId ?? null,
            clientId: principal.clientId ?? options.transport,
            capabilityName: template.name,
            capabilityType: "resource",
            outcome: normalized.code === "FORBIDDEN" ? "denied" : "error",
            authOutcome:
              normalized.code === "FORBIDDEN"
                ? "scope_denied"
                : principal.authenticated
                  ? "allowed"
                  : "public",
            errorCode: normalized.code,
            durationMs: Date.now() - startedAt,
            requestId,
            transport: options.transport,
          })
          throw err
        }
      },
    )
  }

  // Register grounded prompt templates
  type RegisterPromptFn = (
    name: string,
    config: {
      title?: string
      description?: string
      argsSchema?: Record<string, unknown>
    },
    cb: (
      args: Record<string, unknown>,
      extra: Parameters<typeof resolvePrincipalFromExtra>[0],
    ) => Promise<{
      description?: string
      messages: {
        role: "user" | "assistant"
        content: { type: "text"; text: string }
      }[]
    }>,
  ) => unknown
  const registerPrompt = server.registerPrompt.bind(
    server,
  ) as unknown as RegisterPromptFn

  for (const prompt of options.registry.getPrompts(true)) {
    const shape =
      "shape" in prompt.argsSchema
        ? (prompt.argsSchema as { shape: Record<string, unknown> }).shape
        : undefined
    registerPrompt(
      prompt.name,
      {
        title: prompt.title,
        description: prompt.description,
        argsSchema: shape,
      },
      async (args, extra) => {
        const requestId = randomUUID()
        const startedAt = Date.now()
        const principal = resolvePrincipalFromExtra(extra)
        try {
          evaluateCapabilityPolicy(principal, prompt.policy)
          const parsed = prompt.argsSchema.parse(args ?? {})
          const res = await prompt.build(parsed, {
            request: {
              requestId,
              transport: options.transport,
              principal,
              signal: extra.signal,
              startedAt,
            },
          })
          void options.recordRequestEvent?.({
            userId: principal.userId ?? null,
            grantId: principal.grantId ?? null,
            clientId: principal.clientId ?? options.transport,
            capabilityName: prompt.name,
            capabilityType: "prompt",
            outcome: "success",
            authOutcome: principal.authenticated ? "allowed" : "public",
            durationMs: Date.now() - startedAt,
            requestId,
            transport: options.transport,
          })
          return res
        } catch (err) {
          const normalized = normalizeMcpError(err, requestId)
          void options.recordRequestEvent?.({
            userId: principal.userId ?? null,
            grantId: principal.grantId ?? null,
            clientId: principal.clientId ?? options.transport,
            capabilityName: prompt.name,
            capabilityType: "prompt",
            outcome: normalized.code === "FORBIDDEN" ? "denied" : "error",
            authOutcome:
              normalized.code === "FORBIDDEN"
                ? "scope_denied"
                : principal.authenticated
                  ? "allowed"
                  : "public",
            errorCode: normalized.code,
            durationMs: Date.now() - startedAt,
            requestId,
            transport: options.transport,
          })
          throw err
        }
      },
    )
  }

  return server
}
