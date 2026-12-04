import { isMfaGateState } from "@rabit/auth"
import { Client } from "@modelcontextprotocol/sdk/client/index.js"
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js"
import {
  McpServer,
  ResourceTemplate,
} from "@modelcontextprotocol/sdk/server/mcp.js"
import {
  buildDocsManifestFromDirectory,
  CapabilityRegistry,
  DocumentationService,
  evaluateCapabilityPolicy,
  getServerInformation,
  MCP_SERVER_NAME,
  createDiscoveryThemeAdapter,
  MCP_SERVER_VERSION,
  normalizeMcpError,
  registerAccountCapabilities,
  registerDocumentationCapabilities,
  registerThemeCapabilities,
} from "@rabit/mcp-core"
import { notFound } from "next/navigation"
import { NextResponse, type NextRequest } from "next/server"
import path from "node:path"
import { z } from "zod"
import { features } from "@/config/features"
import { getServerIdentityContext } from "@/features/identity/identity.server"

export const dynamic = "force-dynamic"

function createDevProtocolHarness() {
  const docsDir = path.resolve(process.cwd(), "content/docs")
  const manifest = buildDocsManifestFromDirectory(
    docsDir,
    process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
  )
  const docs = new DocumentationService(manifest)
  const registry = new CapabilityRegistry()
  registerDocumentationCapabilities(registry, docs)
  // Account tools listed in registry metadata without exposing private data to unauthenticated dev client
  registerAccountCapabilities(registry, {
    isConfigured: () => true,
    getProfile: async () => null,
  })
  registerThemeCapabilities(registry, createDiscoveryThemeAdapter())

  const mcpServer = new McpServer(
    { name: MCP_SERVER_NAME, version: MCP_SERVER_VERSION },
    { capabilities: { tools: {}, resources: {}, prompts: {} } },
  )

  for (const tool of registry.getTools(true)) {
    mcpServer.registerTool(
      tool.name,
      {
        title: tool.title,
        description: tool.description,
        inputSchema: tool.inputSchema,
        outputSchema: tool.outputSchema,
        annotations: tool.annotations,
      },
      async (rawArgs, extra) => {
        try {
          evaluateCapabilityPolicy(
            { authenticated: false, scopes: [] },
            tool.policy,
          )
          const parsedInput = tool.inputSchema.parse(rawArgs ?? {})
          const result = await tool.handler(parsedInput, {
            request: {
              requestId: "dev-playground",
              transport: "http",
              principal: { authenticated: false, scopes: [] },
              signal: extra.signal,
              startedAt: Date.now(),
            },
          })
          return {
            structuredContent: result as Record<string, unknown>,
            content: [{ type: "text", text: JSON.stringify(result) }],
          }
        } catch (err) {
          return {
            isError: true,
            content: [
              {
                type: "text",
                text: normalizeMcpError(err, "dev-playground").message,
              },
            ],
          }
        }
      },
    )
  }

  for (const resource of registry.getResources(true)) {
    mcpServer.registerResource(
      resource.name,
      resource.uri,
      {
        title: resource.title,
        description: resource.description,
        mimeType: resource.mimeType,
      },
      async (_uri, extra) => {
        evaluateCapabilityPolicy(
          { authenticated: false, scopes: [] },
          resource.policy,
        )
        const data = await resource.read({
          request: {
            requestId: "dev-playground",
            transport: "http",
            principal: { authenticated: false, scopes: [] },
            signal: extra.signal,
            startedAt: Date.now(),
          },
        })
        return {
          contents: [
            {
              uri: resource.uri,
              mimeType: data.mimeType ?? resource.mimeType,
              text: data.text,
            },
          ],
        }
      },
    )
  }

  for (const template of registry.getResourceTemplates(true)) {
    mcpServer.registerResource(
      template.name,
      new ResourceTemplate(template.uriTemplate, {
        list: template.list
          ? async (extra) => {
              const items = await template.list!({
                request: {
                  requestId: "dev-playground",
                  transport: "http",
                  principal: { authenticated: false, scopes: [] },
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
      async () => ({ contents: [] }),
    )
  }

  return { docs, registry, mcpServer }
}

export async function GET() {
  if (!features.designPlaygrounds) notFound()
  const { docs, registry, mcpServer } = createDevProtocolHarness()
  const [clientTransport, serverTransport] =
    InMemoryTransport.createLinkedPair()
  const client = new Client({ name: "rabit-dev-ui", version: "1.0.0" })

  await Promise.all([
    mcpServer.connect(serverTransport),
    client.connect(clientTransport),
  ])

  const [toolsRes, resourcesRes, promptsRes] = await Promise.all([
    client.listTools(),
    client.listResources(),
    client.listPrompts().catch(() => ({ prompts: [] })),
  ])

  const info = getServerInformation(registry, "https://rabit-mcp.vercel.app/mcp")
  await client.close()
  await mcpServer.close()

  return NextResponse.json(
    {
      ...info,
      health: docs.isAvailable() ? "ready" : "unavailable",
      protocolTools: toolsRes.tools,
      protocolResources: resourcesRes.resources,
      protocolPrompts: promptsRes.prompts,
    },
    { headers: { "Cache-Control": "no-store" } },
  )
}

const invokeSchema = z.object({
  tool: z.string().trim().min(1).max(64),
  arguments: z.record(z.string(), z.unknown()).default({}),
})

export async function POST(request: NextRequest) {
  if (!features.designPlaygrounds) notFound()
  const identity = await getServerIdentityContext()
  if (isMfaGateState(identity.state)) {
    return NextResponse.json(
      { error: "Complete MFA verification before using dev tools." },
      { status: 403 },
    )
  }

  const raw = await request.json().catch(() => null)
  const parsed = invokeSchema.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid tool call." }, { status: 422 })
  }

  const { mcpServer } = createDevProtocolHarness()
  const [clientTransport, serverTransport] =
    InMemoryTransport.createLinkedPair()
  const client = new Client({ name: "rabit-dev-ui", version: "1.0.0" })

  await Promise.all([
    mcpServer.connect(serverTransport),
    client.connect(clientTransport),
  ])

  const result = await client.callTool({
    name: parsed.data.tool,
    arguments: parsed.data.arguments,
  })

  await client.close()
  await mcpServer.close()

  return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } })
}
