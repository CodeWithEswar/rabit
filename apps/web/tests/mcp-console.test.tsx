// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { render, screen, fireEvent } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import {
  buildDocsManifestFromDirectory,
  CapabilityRegistry,
  DocumentationService,
  getServerInformation,
  listSupportedScopes,
  mcpClientCatalog,
  registerDocumentationCapabilities,
} from "@rabit/mcp-core"
import { csv } from "@rabit/foundation/browser"
import path from "node:path"
import {
  buildClientConfigSnippets,
  detectClientIconKey,
  formatMcpTimestamp,
  groupScopesByDomain,
  mcpKeys,
} from "@/features/mcp/contracts"
import { JsonInspector } from "@/features/mcp/components/json-inspector"
import {
  SchemaForm,
  validateSchemaValue,
} from "@/features/mcp/components/schema-form"
import { ResponseViewer } from "@/features/mcp/components/response-viewer"

describe("Phase 13 Rabit MCP Console contracts & components", () => {
  it("isolates private query keys per authenticated user identity", () => {
    const keysA = mcpKeys.connections("user-aaa")
    const keysB = mcpKeys.connections("user-bbb")
    expect(keysA).not.toEqual(keysB)
    expect(mcpKeys.activity("user-aaa", { days: 7 })).not.toEqual(
      mcpKeys.activity("user-bbb", { days: 7 }),
    )
    expect(mcpKeys.connectionDetail("user-aaa", "grant-1")).toEqual([
      "mcp",
      "user-aaa",
      "connections",
      "grant-1",
    ])
  })

  it("discovers real capabilities with JSON schemas without counting planned tools", () => {
    const registry = new CapabilityRegistry()
    const manifest = buildDocsManifestFromDirectory(
      path.resolve(process.cwd(), "content/docs"),
      "http://localhost:3000",
    )
    registerDocumentationCapabilities(
      registry,
      new DocumentationService(manifest),
    )
    const info = getServerInformation(registry, "http://127.0.0.1:3100/mcp")

    expect(info.counts.tools).toBe(info.tools.length)
    expect(info.counts.resources + info.counts.resourceTemplates).toBe(
      info.resources.length,
    )
    const searchTool = info.tools.find((t) => t.name === "search_docs")
    expect(searchTool?.inputSchema).toMatchObject({
      type: "object",
      required: ["query"],
    })
    expect(info.tools.some((t) => t.name === "get_prerequisites")).toBe(true)
    expect(info.tools.some((t) => t.name === "save_reading_progress")).toBe(
      false,
    )

    const assertPlainRscTree = (value: unknown) => {
      if (value === null || typeof value !== "object") {
        expect(typeof value).not.toBe("function")
        return
      }
      if (Array.isArray(value)) {
        expect(Object.getPrototypeOf(value)).toBe(Array.prototype)
        for (const item of value) assertPlainRscTree(item)
        return
      }
      expect(Object.getPrototypeOf(value)).toBe(Object.prototype)
      for (const key of Reflect.ownKeys(value)) {
        expect(typeof key).toBe("string")
        expect(key).not.toBe("~standard")
        assertPlainRscTree((value as Record<string, unknown>)[key as string])
      }
    }

    assertPlainRscTree(info.tools)
    assertPlainRscTree(info.resources)
    assertPlainRscTree(info.prompts)
  })

  it("groups shared scopes and never injects credentials into client snippets", () => {
    const groups = groupScopesByDomain(listSupportedScopes())
    expect(groups.some((g) => g.domain === "docs")).toBe(true)
    expect(groups.some((g) => g.domain === "themes")).toBe(true)

    for (const client of mcpClientCatalog) {
      const snippets = buildClientConfigSnippets(
        client.id,
        "https://mcp.rabit.test/mcp",
      )
      const combined = `${snippets.remoteHttpSnippet ?? ""}\n${snippets.stdioSnippet ?? ""}`
      expect(combined).not.toMatch(
        /SUPABASE_SECRET_KEY|sb_secret_|AVATAR_SECRET/i,
      )
    }

    expect(detectClientIconKey("Cursor IDE")).toBe("cursor")
    expect(detectClientIconKey("Claude Desktop")).toBe("claude")
    expect(detectClientIconKey("Custom Agent")).toBe("custom")
    expect(formatMcpTimestamp(null)).toBe("Never")
  })

  it("validates schema inputs and preserves state between Form and JSON mode", () => {
    const schema = {
      type: "object",
      required: ["query"],
      properties: {
        query: { type: "string", minLength: 2, description: "Search term" },
        limit: { type: "integer", minimum: 1, maximum: 20 },
      },
    }

    expect(validateSchemaValue(schema, {})).toContain("query is required.")
    expect(validateSchemaValue(schema, { query: "a" })[0]).toContain(
      "at least 2",
    )
    expect(
      validateSchemaValue(schema, { query: "bst", limit: 99 })[0],
    ).toContain("<= 20")
    expect(validateSchemaValue(schema, { query: "bst", limit: 5 })).toEqual([])

    const onChange = vi.fn()
    render(
      <SchemaForm
        schema={schema}
        value={{ query: "mermaid", limit: 5 }}
        onChange={onChange}
        onReset={vi.fn()}
      />,
    )

    fireEvent.click(screen.getByRole("button", { name: "JSON editor" }))
    const editor = screen.getByLabelText(
      "Tool JSON input editor",
    ) as HTMLTextAreaElement
    expect(editor.value).toContain('"mermaid"')
    fireEvent.change(editor, {
      target: { value: '{"query":"graphs","limit":3}' },
    })
    expect(onChange).toHaveBeenCalledWith({ query: "graphs", limit: 3 })
  })

  it("renders bounded JSON trees, filters nodes, and sanitizes untrusted Markdown output", () => {
    render(
      <JsonInspector
        data={{
          user: "alice",
          nested: { count: 42 },
        }}
        defaultExpandedDepth={2}
      />,
    )

    expect(screen.getByText(/alice/)).toBeInTheDocument()
    const filterInput = screen.getByLabelText("Filter JSON tree")
    fireEvent.change(filterInput, { target: { value: "42" } })
    expect(screen.getByText(/42/)).toBeInTheDocument()

    render(
      <ResponseViewer
        state="completed"
        defaultPresentation="markdown"
        errorMessage={null}
        response={{
          requestId: "req-12345678",
          durationMs: 12,
          isError: false,
          kind: "tool",
          target: "get_article",
          byteLength: 120,
          content: [
            {
              type: "text",
              text: "Hello <script>alert(1)</script> [safe](https://rabit.dev)",
            },
          ],
          structuredContent: null,
        }}
      />,
    )

    expect(document.querySelector("script")).toBeNull()
  })

  it("neutralizes CSV formula prefixes on activity export", () => {
    const out = csv([
      ["Client", "Capability"],
      ["=cmd|calc", "+1+1"],
    ])
    expect(out).toContain('"\'=cmd|calc"')
    expect(out).toContain('"\'+1+1"')
  })
})
