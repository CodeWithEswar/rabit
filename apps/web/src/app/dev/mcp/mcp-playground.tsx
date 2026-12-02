"use client"

import {
  Button,
  Collapsible,
  FormField,
  InlineMessage,
  Loader,
  SelectField,
  Textarea,
} from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import { useEffect, useMemo, useState } from "react"
import { RabitMcpMark } from "@/components/brand"
import "./mcp-playground.css"

type McpDiagnosticsPayload = {
  productName: string
  name: string
  version: string
  description: string
  endpoint: string
  health: string
  transport: readonly string[]
  tools: readonly {
    name: string
    title: string
    description: string
    domain: string
    visibility: "public" | "authenticated"
    scopes: readonly string[]
    operation: "read" | "write"
  }[]
  protocolTools: readonly {
    name: string
    description?: string
    inputSchema?: Record<string, unknown>
  }[]
  resources: readonly {
    uri: string
    name: string
    title: string
    visibility: "public" | "authenticated"
    scopes: readonly string[]
  }[]
  scopes: readonly {
    id: string
    name: string
    risk: string
    description: string
  }[]
  plannedCapabilities: readonly {
    name: string
    domain: string
    implemented: boolean
    reason?: string
  }[]
}

const defaultPayloads: Record<string, string> = {
  search_docs: '{\n  "query": "mermaid",\n  "limit": 5\n}',
  get_article: '{\n  "articleId": "authoring/syntax/code-and-diagrams"\n}',
  list_subjects: "{}",
  list_chapters: '{\n  "subject": "authoring"\n}',
  get_code_examples:
    '{\n  "articleId": "authoring/syntax/code-and-diagrams"\n}',
  get_related_topics: '{\n  "articleId": "getting-started"\n}',
  get_diagram: '{\n  "articleId": "authoring/syntax/code-and-diagrams"\n}',
  get_article_metadata: '{\n  "articleId": "getting-started/reading"\n}',
}

export function McpPlayground() {
  const [info, setInfo] = useState<McpDiagnosticsPayload | null>(null)
  const [loadingInfo, setLoadingInfo] = useState(true)
  const [infoError, setInfoError] = useState("")
  const [selectedTool, setSelectedTool] = useState("search_docs")
  const [argsJson, setArgsJson] = useState(defaultPayloads.search_docs!)
  const [running, setRunning] = useState(false)
  const [resultJson, setResultJson] = useState<string | null>(null)
  const [runError, setRunError] = useState("")

  useEffect(() => {
    let active = true
    fetch("/dev/mcp/rpc", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) throw new Error("Unable to load MCP diagnostics.")
        return (await res.json()) as McpDiagnosticsPayload
      })
      .then((payload) => {
        if (!active) return
        setInfo(payload)
        setLoadingInfo(false)
      })
      .catch((err) => {
        if (!active) return
        setInfoError(
          err instanceof Error ? err.message : "Failed to load MCP status.",
        )
        setLoadingInfo(false)
      })
    return () => {
      active = false
    }
  }, [])

  const toolOptions = useMemo(
    () =>
      (info?.tools ?? []).map((t) => ({
        value: t.name,
        label: `${t.name} (${t.visibility})`,
      })),
    [info],
  )

  async function handleRunTool() {
    if (running) return
    setRunError("")
    setResultJson(null)
    let parsedArgs: Record<string, unknown> = {}
    try {
      parsedArgs = JSON.parse(argsJson || "{}") as Record<string, unknown>
    } catch {
      setRunError("Arguments must be valid JSON.")
      return
    }

    setRunning(true)
    try {
      const res = await fetch("/dev/mcp/rpc", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tool: selectedTool, arguments: parsedArgs }),
      })
      const payload = await res.json()
      setResultJson(JSON.stringify(payload, null, 2))
    } catch {
      setRunError("Unable to invoke MCP protocol endpoint.")
    } finally {
      setRunning(false)
    }
  }

  if (loadingInfo) {
    return (
      <div className="dev-mcp-loading" role="status">
        <Loader size="sm" />
        <span>Loading MCP diagnostics…</span>
      </div>
    )
  }

  if (infoError || !info) {
    return (
      <InlineMessage variant="danger" role="alert">
        {infoError || "Unavailable"}
      </InlineMessage>
    )
  }

  return (
    <div className="dev-mcp-shell">
      <div className="dev-mcp-header">
        <div className="dev-mcp-identity">
          <RabitMcpMark size={40} />
          <div>
            <div style={{ fontWeight: 600, fontSize: "1rem" }}>
              {info.productName} (<code>{info.name}</code> v{info.version})
            </div>
            <div
              style={{ fontSize: "0.8125rem", color: "var(--text-secondary)" }}
            >
              {info.description}
            </div>
          </div>
        </div>
        <div style={{ fontSize: "0.8125rem", color: "var(--text-secondary)" }}>
          Status: <strong>{info.health}</strong>
        </div>
      </div>

      <div className="dev-mcp-meta-grid">
        <div className="dev-mcp-meta-cell">
          <strong>Endpoint</strong>
          <code>{info.endpoint}</code>
        </div>
        <div className="dev-mcp-meta-cell">
          <strong>Transports</strong>
          <span>{info.transport.join(", ")}</span>
        </div>
        <div className="dev-mcp-meta-cell">
          <strong>Registered Tools</strong>
          <span>{info.tools.length} active</span>
        </div>
        <div className="dev-mcp-meta-cell">
          <strong>Active Scopes</strong>
          <span>{info.scopes.map((s) => s.id).join(", ")}</span>
        </div>
      </div>

      <section className="dev-mcp-tester" aria-label="Protocol tool executor">
        <div style={{ fontWeight: 600 }}>Execute tool via MCP Client SDK</div>
        <FormField id="dev-mcp-tool-select" label="Tool">
          {(props) => (
            <SelectField
              id={props.id}
              label="Tool"
              options={toolOptions}
              value={selectedTool}
              onValueChange={(next) => {
                setSelectedTool(next)
                setArgsJson(defaultPayloads[next] ?? "{}")
              }}
            />
          )}
        </FormField>
        <FormField id="dev-mcp-tool-args" label="JSON arguments">
          {(props) => (
            <Textarea
              {...props}
              rows={4}
              value={argsJson}
              onChange={(event) => setArgsJson(event.target.value)}
            />
          )}
        </FormField>
        <div>
          <Button
            type="button"
            variant="primary"
            size="sm"
            leading={<Icon name="terminal" size={16} />}
            loading={running}
            loadingText="Calling tool…"
            onClick={() => void handleRunTool()}
          >
            Invoke tool
          </Button>
        </div>
        {runError && <InlineMessage variant="danger">{runError}</InlineMessage>}
        {resultJson && (
          <pre className="dev-mcp-json" data-native-scrollbar="compact" tabIndex={0} aria-label="Tool response">
            {resultJson}
          </pre>
        )}
      </section>

      <section aria-label="Registered capabilities">
        <h3 style={{ marginBlock: "0 0.5rem" }}>
          Registered Tools ({info.tools.length})
        </h3>
        <div className="dev-mcp-rows">
          {info.tools.map((tool) => {
            const schema = info.protocolTools.find(
              (p) => p.name === tool.name,
            )?.inputSchema
            return (
              <div className="dev-mcp-row" key={tool.name}>
                <div className="dev-mcp-row-head">
                  <span className="dev-mcp-code-name">{tool.name}</span>
                  <span
                    style={{
                      fontSize: "0.75rem",
                      color: "var(--text-secondary)",
                    }}
                  >
                    {tool.visibility} · {tool.scopes.join(", ")} ·{" "}
                    {tool.operation}
                  </span>
                </div>
                <div
                  style={{
                    fontSize: "0.8125rem",
                    color: "var(--text-secondary)",
                  }}
                >
                  {tool.description}
                </div>
                {schema && (
                  <Collapsible label="Inspect input schema">
                    <pre className="dev-mcp-json" data-native-scrollbar="compact" tabIndex={0} aria-label="Input schema">
                      {JSON.stringify(schema, null, 2)}
                    </pre>
                  </Collapsible>
                )}
              </div>
            )
          })}
        </div>
      </section>

      <section aria-label="Resources and Planned Roadmap">
        <h3 style={{ marginBlock: "0 0.5rem" }}>
          Registered Resources ({info.resources.length})
        </h3>
        <div className="dev-mcp-rows">
          {info.resources.map((res) => (
            <div className="dev-mcp-row" key={res.uri}>
              <div className="dev-mcp-row-head">
                <code className="dev-mcp-code-name">{res.uri}</code>
                <span
                  style={{
                    fontSize: "0.75rem",
                    color: "var(--text-secondary)",
                  }}
                >
                  {res.visibility} · {res.scopes.join(", ")}
                </span>
              </div>
              <div
                style={{
                  fontSize: "0.8125rem",
                  color: "var(--text-secondary)",
                }}
              >
                {res.title}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
