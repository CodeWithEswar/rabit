"use client"

import { MarkdownRenderer } from "@rabit/content"
import { copyText, downloadFile } from "@rabit/foundation/browser"
import { useConfirmation } from "@rabit/foundation/interactions"
import {
  Badge,
  Button,
  Checkbox,
  Combobox,
  CopyButton,
  FormField,
  InlineMessage,
  Input,
  SearchInput,
  toast,
} from "@rabit/ui"
import { useMemo, useRef, useState } from "react"
import { RabitIllustration } from "@/components/illustrations"
import {
  resolveMcpFieldOptions,
  type McpExplorerCatalog,
  type McpExplorerExecuteResponse,
  type McpFieldOption,
  type McpPreferences,
} from "../contracts"
import { executeMcpExplorerClient } from "../mcp.client"
import {
  McpConsoleLayout,
  McpResponsiveAction,
  McpSection,
  McpSectionHeader,
} from "./mcp-console-layout"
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
  argsSchema?: Record<string, unknown>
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
  catalog,
}: {
  tools: readonly ConsoleToolDescriptor[]
  preferences: McpPreferences
  catalog?: McpExplorerCatalog
}) {
  const toolDefaults = useMemo(
    () => ({ ...defaultToolPayloads, ...catalog?.defaultToolPayloads }),
    [catalog],
  )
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
    () => toolDefaults[tools[0]?.name ?? "search_docs"] ?? {},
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
    setInputState(toolDefaults[name] ?? {})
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
      title="Tools"
      description="Inspect registered MCP tool schemas and execute live protocol calls with explicit scope enforcement."
      actions={
        selectedTool && (
          <McpResponsiveAction
            icon="download"
            label="Export schema"
            variant="outline"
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
          />
        )
      }
    >
      <McpSection>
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
            {(
              [
                "docs:read",
                "profile:read",
                "themes:read",
                "learning:read",
                "workspace:read",
              ] as const
            ).map((s) => (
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
            ))}
          </div>
          <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>
            Executed via `@modelcontextprotocol/sdk` + RLS user client
          </span>
        </div>
      </McpSection>

      <div className="mcp-explorer-layout">
        <McpSection innerClassName="mcp-explorer-picker">
          <SearchInput
            placeholder="Search tools…"
            aria-label="Search registered MCP tools"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Combobox
            label="Filter tools by domain"
            value={domainFilter}
            placeholder="All domains"
            searchPlaceholder="Search domains…"
            options={domains.map((d) => ({
              value: d,
              label: d === "all" ? "All domains" : d,
            }))}
            onValueChange={setDomainFilter}
          />
          <Combobox
            label="Quick select tool"
            value={selectedTool?.name}
            placeholder="Select or search a tool…"
            searchPlaceholder="Search tools by name or title…"
            options={filteredTools.map((t) => ({
              value: t.name,
              label: t.name,
              description: `${t.domain} · ${t.title}`,
            }))}
            onValueChange={selectTool}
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
        </McpSection>

        {selectedTool && (
          <div style={{ display: "grid", gap: "1rem", minInlineSize: 0 }}>
            <McpSection>
              <McpSectionHeader
                className="mcp-explorer-detail-header"
                title={
                  <span style={{ fontFamily: "var(--font-mono)" }}>
                    {selectedTool.name}
                  </span>
                }
                description={selectedTool.description}
                actions={
                  <div className="mcp-resource-meta">
                    <Badge tone="note">
                      {selectedTool.operation === "write" ? "Write" : "Read-only"}
                    </Badge>
                    {selectedTool.scopes.map((scope) => (
                      <Badge key={scope} tone="information">
                        {scope}
                      </Badge>
                    ))}
                  </div>
                }
              />

              <SchemaForm
                schema={selectedTool.inputSchema}
                value={inputState}
                indent={preferences.jsonIndent}
                catalog={catalog}
                toolName={selectedTool.name}
                onChange={setInputState}
                onReset={() =>
                  setInputState(toolDefaults[selectedTool.name] ?? {})
                }
              />

              <div className="mcp-explorer-actions">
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
            </McpSection>

            <McpSection>
              <McpSectionHeader
                title="Response"
                description="Live protocol output validated against tool output schema."
              />
              <ResponseViewer
                state={execState}
                response={response}
                errorMessage={execError}
                defaultPresentation={preferences.responsePresentation}
                jsonIndent={preferences.jsonIndent}
                jsonExpandedDepth={preferences.jsonExpandedDepth}
              />
            </McpSection>

            {history.length > 0 && (
              <McpSection>
                <McpSectionHeader title="Session invocations" />
                <div style={{ display: "grid", gap: "0.35rem" }}>
                  {history.map((item) => (
                    <div
                      key={item.id}
                      className="mcp-activity-preview-row"
                      style={{ fontFamily: "var(--font-mono)", fontSize: "0.75rem" }}
                    >
                      <span>{item.tool}</span>
                      <span>
                        {item.outcome} · {item.durationMs}ms
                      </span>
                    </div>
                  ))}
                </div>
              </McpSection>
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
  catalog,
}: {
  resources: readonly ConsoleResourceDescriptor[]
  preferences: McpPreferences
  catalog?: McpExplorerCatalog
}) {
  const [resourceSearch, setResourceSearch] = useState("")
  const [selectedUri, setSelectedUri] = useState(
    resources[0]?.uri ?? "rabit://docs/index",
  )
  const [templateParams, setTemplateParams] = useState<Record<string, string>>(
    () => ({
      subject: "authoring",
      articleId: "getting-started/reading",
      article: "getting-started/reading",
      roadmapId: catalog?.byField.roadmapId?.[0]?.value ?? "cs-foundations",
    }),
  )
  const [execState, setExecState] = useState<ExplorerExecutionState>("ready")
  const [response, setResponse] = useState<McpExplorerExecuteResponse | null>(
    null,
  )
  const [execError, setExecError] = useState<string | null>(null)

  const filteredResources = useMemo(() => {
    const q = resourceSearch.trim().toLowerCase()
    if (!q) return resources
    return resources.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.title.toLowerCase().includes(q) ||
        r.uri.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q),
    )
  }, [resources, resourceSearch])

  const selected =
    resources.find((r) => r.uri === selectedUri) ??
    filteredResources[0] ??
    resources[0]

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
      grantedScopes: Array.from(
        new Set(["docs:read", "profile:read", "themes:read", ...selected.scopes]),
      ),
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
      title="Resources"
      description="Browse static resources and parameterized Rabit resource templates via MCP resources/read."
    >
      <div className="mcp-explorer-layout">
        <McpSection innerClassName="mcp-explorer-picker">
          <SearchInput
            placeholder="Search resources…"
            aria-label="Search MCP resources"
            value={resourceSearch}
            onChange={(e) => setResourceSearch(e.target.value)}
          />
          <Combobox
            label="Quick select resource"
            value={selected?.uri}
            placeholder="Select or search a resource…"
            searchPlaceholder="Search resources by name or URI…"
            options={filteredResources.map((r) => ({
              value: r.uri,
              label: r.title,
              description: r.uri,
            }))}
            onValueChange={(uri) => {
              setSelectedUri(uri)
              setResponse(null)
              setExecError(null)
              setExecState("ready")
            }}
          />
          <div className="mcp-capability-list" data-native-scrollbar="compact">
            {filteredResources.map((item) => (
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
        </McpSection>

        {selected && (
          <div style={{ display: "grid", gap: "1rem", minInlineSize: 0 }}>
            <McpSection>
              <McpSectionHeader
                className="mcp-explorer-detail-header"
                title={selected.title}
                description={selected.description}
                actions={
                  <div className="mcp-resource-meta">
                    <Badge tone="note">{selected.mimeType}</Badge>
                    {selected.scopes.map((s) => (
                      <Badge key={s} tone="information">
                        {s}
                      </Badge>
                    ))}
                  </div>
                }
              />

              {templateVars.length > 0 && (
                <div style={{ display: "grid", gap: "0.625rem" }}>
                  {templateVars.map((varName) => {
                    const options = resolveMcpFieldOptions(
                      catalog,
                      "tool",
                      undefined,
                      varName,
                    )
                    return (
                      <FormField
                        key={varName}
                        id={`resource-var-${varName}`}
                        label={`Template parameter: ${varName}`}
                      >
                        {(props) =>
                          options.length > 0 ? (
                            <Combobox
                              id={props.id}
                              invalid={Boolean(props["aria-invalid"])}
                              describedBy={props["aria-describedby"]}
                              label={`Template parameter: ${varName}`}
                              value={templateParams[varName] || undefined}
                              placeholder={`Select or search ${varName}…`}
                              searchPlaceholder={`Search ${varName} or enter custom…`}
                              allowCustomValue
                              options={options}
                              onValueChange={(next) =>
                                setTemplateParams((prev) => ({
                                  ...prev,
                                  [varName]: next,
                                }))
                              }
                            />
                          ) : (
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
                          )
                        }
                      </FormField>
                    )
                  })}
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

              <div className="mcp-resource-actions mcp-explorer-actions">
                <Button
                  type="button"
                  variant="primary"
                  disabled={execState === "executing"}
                  onClick={() => void handleReadResource()}
                >
                  {execState === "executing" ? "Reading…" : "Read resource"}
                </Button>
              </div>
            </McpSection>

            <McpSection>
              <McpSectionHeader title="Resource content" />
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
            </McpSection>
          </div>
        )}
      </div>
    </McpConsoleLayout>
  )
}

function getPromptSchemaEnumOptions(
  prompt: ConsolePromptDescriptor | undefined,
  argName: string,
): McpFieldOption[] {
  const props = prompt?.argsSchema?.properties as
    | Record<string, { enum?: readonly unknown[] }>
    | undefined
  const enumVals = props?.[argName]?.enum
  if (!Array.isArray(enumVals) || enumVals.length === 0) return []
  return enumVals.map((v) => ({
    value: String(v),
    label: String(v),
  }))
}

function getPromptArgOptions(
  catalog: McpExplorerCatalog | undefined,
  prompt: ConsolePromptDescriptor | undefined,
  argName: string,
  argValues: Record<string, string>,
): readonly McpFieldOption[] {
  const schemaEnum = getPromptSchemaEnumOptions(prompt, argName)
  if (schemaEnum.length > 0) return schemaEnum
  const options = resolveMcpFieldOptions(catalog, "prompt", prompt?.name, argName)
  if (argName === "nodeId" && argValues.roadmapId) {
    const filtered = options.filter((o) =>
      o.description?.startsWith(`${argValues.roadmapId} ·`),
    )
    if (filtered.length > 0) return filtered
  }
  return options
}

export function PromptExplorerPanel({
  prompts,
  catalog,
}: {
  prompts: readonly ConsolePromptDescriptor[]
  catalog?: McpExplorerCatalog
}) {
  const [promptSearch, setPromptSearch] = useState("")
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
    ...Object.assign({}, ...Object.values(catalog?.defaultPromptArgs ?? {})),
  }))
  const [execState, setExecState] = useState<ExplorerExecutionState>("ready")
  const [response, setResponse] = useState<McpExplorerExecuteResponse | null>(
    null,
  )
  const [execError, setExecError] = useState<string | null>(null)

  const filteredPrompts = useMemo(() => {
    const q = promptSearch.trim().toLowerCase()
    if (!q) return prompts
    return prompts.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.title.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q),
    )
  }, [prompts, promptSearch])

  const selected =
    prompts.find((p) => p.name === selectedName) ??
    filteredPrompts[0] ??
    prompts[0]

  function handleSelectPrompt(prompt: ConsolePromptDescriptor) {
    setSelectedName(prompt.name)
    setResponse(null)
    setExecError(null)
    setExecState("ready")

    const promptDefaults = catalog?.defaultPromptArgs?.[prompt.name]
    setArgValues((prev) => {
      const next = { ...prev }
      for (const arg of prompt.arguments) {
        const presetVal = promptDefaults?.[arg.name]
        if (presetVal && !next[arg.name]?.trim()) {
          next[arg.name] = presetVal
          continue
        }
        if (arg.required && !next[arg.name]?.trim()) {
          const opts = getPromptArgOptions(catalog, prompt, arg.name, next)
          if (opts[0]) next[arg.name] = opts[0].value
        }
      }
      return next
    })
  }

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
      grantedScopes: Array.from(new Set(["docs:read", ...selected.scopes])),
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
      title="Prompts"
      description="Inspect and render structured Rabit prompt templates via MCP prompts/get without invoking any external model."
    >
      <div className="mcp-explorer-layout">
        <McpSection innerClassName="mcp-explorer-picker">
          <SearchInput
            placeholder="Search prompts…"
            aria-label="Search MCP prompts"
            value={promptSearch}
            onChange={(e) => setPromptSearch(e.target.value)}
          />
          <Combobox
            label="Quick select prompt"
            value={selected?.name}
            placeholder="Select or search a prompt…"
            searchPlaceholder="Search prompts by name or topic…"
            options={filteredPrompts.map((p) => ({
              value: p.name,
              label: p.title,
              description: `${p.name} · ${p.arguments.length} args`,
            }))}
            onValueChange={(nextName) => {
              const match = prompts.find((p) => p.name === nextName)
              if (match) handleSelectPrompt(match)
            }}
          />
          <div className="mcp-capability-list" data-native-scrollbar="compact">
            {filteredPrompts.map((prompt) => (
              <button
                key={prompt.name}
                type="button"
                className="mcp-capability-row"
                data-selected={selected?.name === prompt.name}
                onClick={() => handleSelectPrompt(prompt)}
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
        </McpSection>

        {selected && (
          <div style={{ display: "grid", gap: "1rem", minInlineSize: 0 }}>
            <McpSection>
              <McpSectionHeader
                title={selected.title}
                description={selected.description}
              />

              {selected.arguments.length === 0 ? (
                <InlineMessage variant="note">
                  This prompt template requires no arguments. Click Render prompt
                  to inspect the returned messages.
                </InlineMessage>
              ) : (
                <div style={{ display: "grid", gap: "0.75rem" }}>
                  {selected.arguments.map((arg) => {
                    const options = getPromptArgOptions(
                      catalog,
                      selected,
                      arg.name,
                      argValues,
                    )
                    const currentVal = argValues[arg.name] ?? ""
                    const placeholder = arg.required
                      ? `Select or search ${arg.name}…`
                      : `Optional ${arg.name}…`
                    return (
                      <FormField
                        key={arg.name}
                        id={`prompt-arg-${arg.name}`}
                        label={arg.name}
                        required={arg.required}
                        description={arg.description}
                      >
                        {(props) =>
                          options.length > 0 ? (
                            <Combobox
                              id={props.id}
                              invalid={Boolean(props["aria-invalid"])}
                              describedBy={props["aria-describedby"]}
                              label={arg.name}
                              value={currentVal || undefined}
                              placeholder={placeholder}
                              searchPlaceholder={`Search ${arg.name} or enter custom…`}
                              allowCustomValue
                              clearable={!arg.required}
                              options={options}
                              onValueChange={(next) =>
                                setArgValues((prev) => ({
                                  ...prev,
                                  [arg.name]: next,
                                }))
                              }
                              onClear={() =>
                                setArgValues((prev) => ({
                                  ...prev,
                                  [arg.name]: "",
                                }))
                              }
                            />
                          ) : (
                            <Input
                              {...props}
                              value={currentVal}
                              placeholder={placeholder}
                              onChange={(e) =>
                                setArgValues((prev) => ({
                                  ...prev,
                                  [arg.name]: e.target.value,
                                }))
                              }
                            />
                          )
                        }
                      </FormField>
                    )
                  })}
                </div>
              )}

              <div className="mcp-explorer-actions">
                <Button
                  type="button"
                  variant="primary"
                  disabled={execState === "executing"}
                  onClick={() => void handleRenderPrompt()}
                >
                  {execState === "executing" ? "Rendering…" : "Render prompt"}
                </Button>
              </div>
            </McpSection>

            <McpSection>
              <McpSectionHeader
                title="Rendered messages"
                actions={
                  response?.messages && (
                    <McpResponsiveAction
                      icon="copy"
                      label="Copy messages"
                      variant="outline"
                      onClick={async () => {
                        await copyText(
                          response
                            .messages!.map((m) => `[${m.role}]\n${m.text}`)
                            .join("\n\n"),
                        )
                        toast.success("Copied rendered prompt messages")
                      }}
                    />
                  )
                }
              />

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
                    <div key={idx} className="mcp-subcard">
                      <div>
                        <Badge tone="information">{msg.role}</Badge>
                      </div>
                      <MarkdownRenderer source={msg.text} />
                    </div>
                  ))}
                </div>
              )}
            </McpSection>
          </div>
        )}
      </div>
    </McpConsoleLayout>
  )
}
