"use client"

import { MarkdownRenderer } from "@rabit/content"
import { copyText, downloadFile } from "@rabit/foundation/browser"
import { useConfirmation } from "@rabit/foundation/interactions"
import {
  Badge,
  Button,
  Checkbox,
  CopyButton,
  FormField,
  InlineMessage,
  Input,
  SearchInput,
  SelectField,
  toast,
} from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import { useMemo, useRef, useState } from "react"
import { RabitIllustration } from "@/components/illustrations"
import type { McpExplorerExecuteResponse, McpPreferences } from "../contracts"
import { executeMcpExplorerClient } from "../mcp.client"
import { McpConsoleLayout } from "./mcp-console-layout"
import { ResponseViewer, type ExplorerExecutionState } from "./response-viewer"
import { SchemaForm, validateSchemaValue } from "./schema-form"
import "@rabit/content/styles.css"
import "katex/dist/katex.min.css"

export interface ConsoleToolDescriptor {
  name: string
  title: string
  description: string
  domain: string
  visibility: "public" | "authenticated"
  scopes: readonly string[]
  operation: "read" | "write"
  annotations?: {
    readOnlyHint?: boolean
    destructiveHint?: boolean
    idempotentHint?: boolean
  }
  inputSchema: Record<string, unknown>
  outputSchema: Record<string, unknown>
}

export interface ConsoleResourceDescriptor {
  kind: "resource" | "template"
  uri: string
  name: string
  title: string
  description: string
  mimeType: string
  visibility: "public" | "authenticated"
  scopes: readonly string[]
}

export interface ConsolePromptDescriptor {
  name: string
  title: string
  description: string
  visibility: "public" | "authenticated"
  scopes: readonly string[]
  arguments: readonly {
    name: string
    required: boolean
    description?: string
  }[]
}

const defaultToolPayloads: Record<string, Record<string, unknown>> = {
  search_docs: { query: "mermaid", limit: 5 },
  get_article: { articleId: "authoring/syntax/code-and-diagrams" },
  list_subjects: {},
  get_subject_outline: { subject: "authoring" },
  get_code_examples: { articleId: "authoring/syntax/code-and-diagrams" },
  get_diagram: { articleId: "authoring/syntax/code-and-diagrams" },
  get_article_metadata: { articleId: "getting-started/reading" },
}

export function ToolExplorerPanel({
  tools,
  preferences,
}: {
  tools: readonly ConsoleToolDescriptor[]
  preferences: McpPreferences
}) {
  const { confirm, dialog: confirmDialog } = useConfirmation()
  const [search, setSearch] = useState("")
  const [domainFilter, setDomainFilter] = useState("all")
  const [selectedToolName, setSelectedToolName] = useState(
    tools[0]?.name ?? "search_docs",
  )
  const [sessionScopes, setSessionScopes] = useState<string[]>([
    "docs:read",
    "profile:read",
    "themes:read",
  ])
  const [inputState, setInputState] = useState<Record<string, unknown>>(
    () => defaultToolPayloads[tools[0]?.name ?? "search_docs"] ?? {},
  )
  const [execState, setExecState] = useState<ExplorerExecutionState>("ready")
  const [response, setResponse] = useState<McpExplorerExecuteResponse | null>(
    null,
  )
  const [execError, setExecError] = useState<string | null>(null)
  const [history, setHistory] = useState<
    { id: string; tool: string; outcome: string; durationMs: number }[]
  >([])
  const abortRef = useRef<AbortController | null>(null)

  const filteredTools = useMemo(() => {
    const q = search.trim().toLowerCase()
    return tools.filter((tool) => {
      if (domainFilter !== "all" && tool.domain !== domainFilter) return false
      if (!q) return true
      return (
        tool.name.toLowerCase().includes(q) ||
        tool.title.toLowerCase().includes(q) ||
        tool.description.toLowerCase().includes(q)
      )
    })
  }, [tools, search, domainFilter])

  const selectedTool =
    tools.find((t) => t.name === selectedToolName) ??
    filteredTools[0] ??
    tools[0]

  const domains = useMemo(
    () => ["all", ...new Set(tools.map((t) => t.domain))],
    [tools],
  )

  function selectTool(name: string) {
    setSelectedToolName(name)
    setInputState(defaultToolPayloads[name] ?? {})
    setResponse(null)
    setExecError(null)
    setExecState("ready")
  }

  function toggleScope(scopeId: string) {
    setSessionScopes((prev) =>
      prev.includes(scopeId)
        ? prev.filter((s) => s !== scopeId)
        : [...prev, scopeId],
    )
  }

  async function handleExecute() {
    if (
      !selectedTool ||
      execState === "executing" ||
      execState === "validating"
    ) {
      return
    }

    setExecState("validating")
    setExecError(null)

    const schemaErrors = validateSchemaValue(
      selectedTool.inputSchema,
      inputState,
    )
    if (schemaErrors.length > 0) {
      setExecError(schemaErrors.join(" "))
      setExecState("failed")
      return
    }

    if (selectedTool.operation === "write") {
      const ok = await confirm({
        title: `Execute write operation ${selectedTool.name}?`,
        description: `Required scopes: ${selectedTool.scopes.join(", ")}. Confirm execution against your account.`,
        confirmLabel: "Run write tool",
        destructive: true,
      })
      if (!ok) {
        setExecState("ready")
        return
      }
    }

    const controller = new AbortController()
    abortRef.current = controller
    setExecState("executing")

    const res = await executeMcpExplorerClient(
      {
        kind: "tool",
        name: selectedTool.name,
        arguments: inputState,
        grantedScopes: sessionScopes,
      },
      controller.signal,
    )
    abortRef.current = null

    if (!res.ok) {
      if (res.error.code === "CANCELLED") {
        setExecError("Request cancelled.")
        setExecState("failed")
      } else if (res.error.code === "REQUEST_TIMEOUT") {
        setExecError(res.error.message)
        setExecState("timed_out")
      } else {
        setExecError(res.error.message)
        setExecState("failed")
      }
      return
    }

    setResponse(res.data)
    setExecState(res.data.isError ? "failed" : "completed")
    if (preferences.storeLocalHistory) {
      setHistory((prev) => [
        {
          id: res.data.requestId,
          tool: selectedTool.name,
          outcome: res.data.isError ? "error" : "success",
          durationMs: res.data.durationMs,
        },
        ...prev.slice(0, 9),
      ])
    }
  }

  function handleCancel() {
    if (!abortRef.current) return
    setExecState("cancelling")
    abortRef.current.abort()
  }

  return (
    <McpConsoleLayout
      section="tools"
      title="Tool explorer"
      description="Inspect registered MCP tool schemas and execute live protocol calls with explicit scope enforcement."
      actions={
        selectedTool && (
          <Button
            size="sm"
            variant="outline"
            leading={<Icon name="download" size={16} />}
            onClick={() =>
              downloadFile(
                JSON.stringify(
                  {
                    name: selectedTool.name,
                    inputSchema: selectedTool.inputSchema,
                    outputSchema: selectedTool.outputSchema,
                  },
                  null,
                  preferences.jsonIndent,
                ),
                `${selectedTool.name}-schema.json`,
                "application/json",
              )
            }
          >
            Export schema
          </Button>
        )
      }
    >
      <section className="mcp-section">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "0.75rem",
            flexWrap: "wrap",
          }}
        >
          <div
            style={{
              display: "flex",
              gap: "0.625rem",
              flexWrap: "wrap",
              alignItems: "center",
            }}
          >
            <span style={{ fontSize: "0.8125rem", fontWeight: 600 }}>
              Session explorer scopes:
            </span>
            {(["docs:read", "profile:read", "themes:read"] as const).map(
              (s) => (
                <label
                  key={s}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.35rem",
                    fontSize: "0.75rem",
                    fontFamily: "var(--font-mono)",
                    cursor: "pointer",
                  }}
                >
                  <Checkbox
                    checked={sessionScopes.includes(s)}
                    onCheckedChange={() => toggleScope(s)}
                  />
                  <span>{s}</span>
                </label>
              ),
            )}
          </div>
          <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>
            Executed via `@modelcontextprotocol/sdk` + RLS user client
          </span>
        </div>
      </section>

      <div className="mcp-explorer-layout">
        <section className="mcp-section mcp-explorer-picker">
          <SearchInput
            placeholder="Search tools…"
            aria-label="Search registered MCP tools"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <SelectField
            label="Filter tools by domain"
            value={domainFilter}
            options={domains.map((d) => ({
              value: d,
              label: d === "all" ? "All domains" : d,
            }))}
            onValueChange={setDomainFilter}
          />

          {filteredTools.length === 0 ? (
            <div className="mcp-empty-card">
              <RabitIllustration
                name="no-search-results"
                size="sm"
                decorative
              />
              <h3>No matching tools</h3>
              <p>Adjust search text or domain filters.</p>
            </div>
          ) : (
            <div
              className="mcp-capability-list"
              data-native-scrollbar="compact"
              role="listbox"
              aria-label="Registered MCP tools"
            >
              {filteredTools.map((tool) => (
                <button
                  key={tool.name}
                  type="button"
                  role="option"
                  aria-selected={selectedTool?.name === tool.name}
                  data-selected={selectedTool?.name === tool.name}
                  className="mcp-capability-row"
                  onClick={() => selectTool(tool.name)}
                >
                  <span className="mcp-capability-row-head">
                    <code title={tool.name}>{tool.name}</code>
                    <Badge tone="note">{tool.domain}</Badge>
                  </span>
                  <span className="mcp-capability-row-description">
                    {tool.title}
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>

        {selectedTool && (
          <div style={{ display: "grid", gap: "1rem", minInlineSize: 0 }}>
            <section className="mcp-section">
              <div className="mcp-section-header">
                <div>
                  <h2 style={{ fontFamily: "var(--font-mono)" }}>
                    {selectedTool.name}
                  </h2>
                  <p>{selectedTool.description}</p>
                </div>
                <div
                  style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}
                >
                  <Badge tone="note">
                    {selectedTool.operation === "write" ? "Write" : "Read-only"}
                  </Badge>
                  {selectedTool.scopes.map((scope) => (
                    <Badge key={scope} tone="information">
                      {scope}
                    </Badge>
                  ))}
                </div>
              </div>

              <SchemaForm
                schema={selectedTool.inputSchema}
                value={inputState}
                indent={preferences.jsonIndent}
                onChange={setInputState}
                onReset={() =>
                  setInputState(defaultToolPayloads[selectedTool.name] ?? {})
                }
              />

              <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                <Button
                  type="button"
                  variant="primary"
                  disabled={
                    execState === "executing" || execState === "validating"
                  }
                  onClick={() => void handleExecute()}
                >
                  {execState === "executing" ? "Running…" : "Run tool"}
                </Button>
                {(execState === "executing" || execState === "cancelling") && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleCancel}
                  >
                    Cancel
                  </Button>
                )}
              </div>
            </section>

            <section className="mcp-section">
              <div className="mcp-section-header">
                <div>
                  <h2>Response</h2>
                  <p>
                    Live protocol output validated against tool output schema.
                  </p>
                </div>
              </div>
              <ResponseViewer
                state={execState}
                response={response}
                errorMessage={execError}
                defaultPresentation={preferences.responsePresentation}
                jsonIndent={preferences.jsonIndent}
                jsonExpandedDepth={preferences.jsonExpandedDepth}
              />
            </section>

            {history.length > 0 && (
              <section className="mcp-section">
                <div className="mcp-section-header">
                  <h2>Session invocations</h2>
                </div>
                <div style={{ display: "grid", gap: "0.35rem" }}>
                  {history.map((item) => (
                    <div
                      key={item.id}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        fontSize: "0.75rem",
                        fontFamily: "var(--font-mono)",
                      }}
                    >
                      <span>{item.tool}</span>
                      <span>
                        {item.outcome} · {item.durationMs}ms
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
      {confirmDialog}
    </McpConsoleLayout>
  )
}

export function ResourceExplorerPanel({
  resources,
  preferences,
}: {
  resources: readonly ConsoleResourceDescriptor[]
  preferences: McpPreferences
}) {
  const [selectedUri, setSelectedUri] = useState(
    resources[0]?.uri ?? "rabit://docs/index",
  )
  const [templateParams, setTemplateParams] = useState<Record<string, string>>(
    () => ({
      subject: "authoring",
      articleId: "getting-started/reading",
    }),
  )
  const [execState, setExecState] = useState<ExplorerExecutionState>("ready")
  const [response, setResponse] = useState<McpExplorerExecuteResponse | null>(
    null,
  )
  const [execError, setExecError] = useState<string | null>(null)

  const selected = resources.find((r) => r.uri === selectedUri) ?? resources[0]

  const resolvedUri = useMemo(() => {
    if (!selected) return ""
    return selected.uri.replace(/\{([^}]+)\}/g, (_match, key: string) => {
      return templateParams[key] ?? ""
    })
  }, [selected, templateParams])

  const templateVars = useMemo(() => {
    if (!selected || selected.kind !== "template") return []
    return [...selected.uri.matchAll(/\{([^}]+)\}/g)].map((m) => m[1]!)
  }, [selected])

  async function handleReadResource() {
    if (!selected) return
    if (resolvedUri.includes("..") || resolvedUri.includes("\\")) {
      setExecError("Invalid resource identifier: path traversal blocked.")
      setExecState("failed")
      return
    }
    setExecState("executing")
    setExecError(null)
    const res = await executeMcpExplorerClient({
      kind: "resource",
      uri: resolvedUri,
      grantedScopes: ["docs:read", "profile:read", "themes:read"],
    })
    if (!res.ok) {
      setExecError(res.error.message)
      setExecState("failed")
      return
    }
    setResponse(res.data)
    setExecState("completed")
  }

  return (
    <McpConsoleLayout
      section="resources"
      title="Resource explorer"
      description="Browse static resources and parameterized Rabit resource templates via MCP resources/read."
    >
      <div className="mcp-explorer-layout">
        <section className="mcp-section mcp-explorer-picker">
          <div className="mcp-capability-list" data-native-scrollbar="compact">
            {resources.map((item) => (
              <button
                key={item.uri}
                type="button"
                className="mcp-capability-row"
                aria-pressed={selected?.uri === item.uri}
                data-selected={selected?.uri === item.uri}
                onClick={() => {
                  setSelectedUri(item.uri)
                  setResponse(null)
                  setExecError(null)
                  setExecState("ready")
                }}
              >
                <span className="mcp-capability-row-head">
                  <code title={item.name}>{item.name}</code>
                  <Badge tone="note">
                    {item.kind === "template" ? "Template" : "Resource"}
                  </Badge>
                </span>
                <code className="mcp-capability-row-description">
                  {item.uri}
                </code>
              </button>
            ))}
          </div>
        </section>

        {selected && (
          <div style={{ display: "grid", gap: "1rem", minInlineSize: 0 }}>
            <section className="mcp-section">
              <div className="mcp-section-header">
                <div className="mcp-resource-intro">
                  <h2>{selected.title}</h2>
                  <p>{selected.description}</p>
                </div>
                <div className="mcp-resource-meta">
                  <Badge tone="note">{selected.mimeType}</Badge>
                  {selected.scopes.map((s) => (
                    <Badge key={s} tone="information">
                      {s}
                    </Badge>
                  ))}
                </div>
              </div>

              {templateVars.length > 0 && (
                <div style={{ display: "grid", gap: "0.625rem" }}>
                  {templateVars.map((varName) => (
                    <FormField
                      key={varName}
                      id={`resource-var-${varName}`}
                      label={`Template parameter: ${varName}`}
                    >
                      {(props) => (
                        <Input
                          {...props}
                          value={templateParams[varName] ?? ""}
                          onChange={(e) =>
                            setTemplateParams((prev) => ({
                              ...prev,
                              [varName]: e.target.value,
                            }))
                          }
                        />
                      )}
                    </FormField>
                  ))}
                </div>
              )}

              <div className="mcp-endpoint-box">
                <dl className="mcp-resource-address">
                  <dt>Resolved resource URI</dt>
                  <dd>
                    <code className="mcp-endpoint-url">{resolvedUri}</code>
                  </dd>
                </dl>
                <CopyButton value={resolvedUri} label="Copy resource URI" />
              </div>

              <div className="mcp-resource-actions">
                <Button
                  type="button"
                  variant="primary"
                  disabled={execState === "executing"}
                  onClick={() => void handleReadResource()}
                >
                  {execState === "executing" ? "Reading…" : "Read resource"}
                </Button>
              </div>
            </section>

            <section className="mcp-section">
              <div className="mcp-section-header">
                <h2>Resource content</h2>
              </div>
              <ResponseViewer
                state={execState}
                response={response}
                errorMessage={execError}
                defaultPresentation={
                  selected.mimeType === "text/markdown"
                    ? "markdown"
                    : preferences.responsePresentation
                }
                jsonIndent={preferences.jsonIndent}
                jsonExpandedDepth={preferences.jsonExpandedDepth}
              />
            </section>
          </div>
        )}
      </div>
    </McpConsoleLayout>
  )
}

export function PromptExplorerPanel({
  prompts,
}: {
  prompts: readonly ConsolePromptDescriptor[]
}) {
  const [selectedName, setSelectedName] = useState(
    prompts[0]?.name ?? "explain_concept",
  )
  const [argValues, setArgValues] = useState<Record<string, string>>(() => ({
    topic: "Mermaid diagrams",
    level: "intermediate",
    algorithm: "Binary search",
    first: "Merge sort",
    second: "Quicksort",
    subject: "authoring",
    system: "OAuth 2.1 Token Exchange",
  }))
  const [execState, setExecState] = useState<ExplorerExecutionState>("ready")
  const [response, setResponse] = useState<McpExplorerExecuteResponse | null>(
    null,
  )
  const [execError, setExecError] = useState<string | null>(null)

  const selected = prompts.find((p) => p.name === selectedName) ?? prompts[0]

  async function handleRenderPrompt() {
    if (!selected) return
    const bodyArgs: Record<string, string> = {}
    for (const arg of selected.arguments) {
      const val = (argValues[arg.name] ?? "").trim()
      if (arg.required && !val) {
        setExecError(`Argument "${arg.name}" is required.`)
        setExecState("failed")
        return
      }
      if (val) bodyArgs[arg.name] = val
    }

    setExecState("executing")
    setExecError(null)
    const res = await executeMcpExplorerClient({
      kind: "prompt",
      name: selected.name,
      arguments: bodyArgs,
      grantedScopes: ["docs:read"],
    })
    if (!res.ok) {
      setExecError(res.error.message)
      setExecState("failed")
      return
    }
    setResponse(res.data)
    setExecState("completed")
  }

  return (
    <McpConsoleLayout
      section="prompts"
      title="Prompt explorer"
      description="Inspect and render structured Rabit prompt templates via MCP prompts/get without invoking any external model."
    >
      <div className="mcp-explorer-layout">
        <section className="mcp-section mcp-explorer-picker">
          <div className="mcp-capability-list" data-native-scrollbar="compact">
            {prompts.map((prompt) => (
              <button
                key={prompt.name}
                type="button"
                className="mcp-capability-row"
                data-selected={selected?.name === prompt.name}
                onClick={() => {
                  setSelectedName(prompt.name)
                  setResponse(null)
                  setExecError(null)
                  setExecState("ready")
                }}
              >
                <span className="mcp-capability-row-head">
                  <code title={prompt.name}>{prompt.name}</code>
                  <Badge tone="note">{prompt.arguments.length} args</Badge>
                </span>
                <span className="mcp-capability-row-description">
                  {prompt.title}
                </span>
              </button>
            ))}
          </div>
        </section>

        {selected && (
          <div style={{ display: "grid", gap: "1rem", minInlineSize: 0 }}>
            <section className="mcp-section">
              <div className="mcp-section-header">
                <div>
                  <h2>{selected.title}</h2>
                  <p>{selected.description}</p>
                </div>
              </div>

              <div style={{ display: "grid", gap: "0.75rem" }}>
                {selected.arguments.map((arg) => (
                  <FormField
                    key={arg.name}
                    id={`prompt-arg-${arg.name}`}
                    label={arg.name}
                    required={arg.required}
                    description={arg.description}
                  >
                    {(props) => (
                      <Input
                        {...props}
                        value={argValues[arg.name] ?? ""}
                        onChange={(e) =>
                          setArgValues((prev) => ({
                            ...prev,
                            [arg.name]: e.target.value,
                          }))
                        }
                      />
                    )}
                  </FormField>
                ))}
              </div>

              <div>
                <Button
                  type="button"
                  variant="primary"
                  disabled={execState === "executing"}
                  onClick={() => void handleRenderPrompt()}
                >
                  {execState === "executing" ? "Rendering…" : "Render prompt"}
                </Button>
              </div>
            </section>

            <section className="mcp-section">
              <div className="mcp-section-header">
                <div>
                  <h2>Rendered messages</h2>
                </div>
                {response?.messages && (
                  <Button
                    size="sm"
                    variant="outline"
                    leading={<Icon name="copy" size={16} />}
                    onClick={async () => {
                      await copyText(
                        response
                          .messages!.map((m) => `[${m.role}]\n${m.text}`)
                          .join("\n\n"),
                      )
                      toast.success("Copied rendered prompt messages")
                    }}
                  >
                    Copy messages
                  </Button>
                )}
              </div>

              {execError && (
                <InlineMessage variant="danger">{execError}</InlineMessage>
              )}

              {!response?.messages ? (
                <InlineMessage variant="note">
                  Enter prompt arguments and click Render prompt to inspect the
                  returned template messages.
                </InlineMessage>
              ) : (
                <div style={{ display: "grid", gap: "0.75rem" }}>
                  {response.messages.map((msg, idx) => (
                    <div
                      key={idx}
                      style={{
                        padding: "0.875rem",
                        border: "1px solid var(--border)",
                        borderRadius: "10px",
                        background: "var(--background)",
                        display: "grid",
                        gap: "0.5rem",
                      }}
                    >
                      <div>
                        <Badge tone="information">{msg.role}</Badge>
                      </div>
                      <MarkdownRenderer source={msg.text} />
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </McpConsoleLayout>
  )
}
