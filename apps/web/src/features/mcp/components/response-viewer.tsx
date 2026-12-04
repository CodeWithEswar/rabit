"use client"

import { CodeBlock, MarkdownRenderer } from "@rabit/content"
import {
  copyText,
  downloadFile,
  formatFileSize,
} from "@rabit/foundation/browser"
import {
  Badge,
  DropdownMenu,
  FullscreenContainer,
  IconButton,
  InlineMessage,
  Loader,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  toast,
} from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import { useState } from "react"
import type { McpExplorerExecuteResponse } from "../contracts"
import { JsonInspector } from "./json-inspector"

export type ExplorerExecutionState =
  | "ready"
  | "validating"
  | "executing"
  | "cancelling"
  | "completed"
  | "failed"
  | "timed_out"

function isJsonText(value: string): boolean {
  const trimmed = value.trim()
  if (!trimmed.startsWith("{") && !trimmed.startsWith("[")) return false
  try {
    JSON.parse(trimmed)
    return true
  } catch {
    return false
  }
}

export function ResponseViewer({
  state,
  response,
  errorMessage,
  defaultPresentation = "structured",
  jsonIndent = 2,
  jsonExpandedDepth = 2,
}: {
  state: ExplorerExecutionState
  response: McpExplorerExecuteResponse | null
  errorMessage: string | null
  defaultPresentation?: "structured" | "markdown" | "raw"
  jsonIndent?: 2 | 4
  jsonExpandedDepth?: number
}) {
  const [fullscreen, setFullscreen] = useState(false)
  const [tab, setTab] = useState<string>(defaultPresentation)

  if (state === "ready" && !response && !errorMessage) {
    return (
      <InlineMessage variant="note">
        Execute a request to inspect its live MCP response.
      </InlineMessage>
    )
  }

  if (
    state === "validating" ||
    state === "executing" ||
    state === "cancelling"
  ) {
    return (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "0.5rem",
          padding: "1rem",
          border: "1px solid var(--border)",
          borderRadius: "10px",
          background: "var(--background)",
        }}
      >
        <Loader size="sm" label={state} />
        <span style={{ fontSize: "0.875rem" }}>
          {state === "validating"
            ? "Validating input schema…"
            : state === "cancelling"
              ? "Cancelling in-flight MCP request…"
              : "Executing request through MCP protocol…"}
        </span>
      </div>
    )
  }

  if (errorMessage) {
    return (
      <InlineMessage variant="danger" role="alert">
        {state === "timed_out" ? `Timed out: ${errorMessage}` : errorMessage}
      </InlineMessage>
    )
  }

  if (!response) return null

  const textPayload =
    response.messages
      ?.map((m) => `### ${m.role.toUpperCase()}\n\n${m.text}`)
      .join("\n\n---\n\n") ??
    response.content?.map((c) => c.text ?? JSON.stringify(c)).join("\n\n") ??
    ""

  const serializedJson = JSON.stringify(
    response.structuredContent ?? response.content ?? response.messages ?? {},
    null,
    jsonIndent,
  )

  const structuredMarkdownContent =
    response.structuredContent &&
    typeof response.structuredContent.content === "string"
      ? response.structuredContent.content
      : null

  const markdownSource =
    response.messages
      ?.map((m) => `### ${m.role.toUpperCase()}\n\n${m.text}`)
      .join("\n\n---\n\n") ??
    structuredMarkdownContent ??
    (textPayload && !isJsonText(textPayload) ? textPayload : null)

  async function handleCopy() {
    await copyText(
      tab === "markdown" && textPayload ? textPayload : serializedJson,
    )
    toast.success("Copied MCP response")
  }

  function handleDownload() {
    downloadFile(
      serializedJson,
      `${response!.target.replace(/[^a-z0-9._-]+/gi, "_")}-response.json`,
      "application/json",
    )
  }

  const viewerBody = (
    <div className="mcp-response-viewer">
      <div className="mcp-response-header">
        <div className="mcp-response-meta">
          <Badge tone={response.isError ? "danger" : "success"}>
            {response.isError ? "Tool Error" : "Success"}
          </Badge>
          <span className="mcp-response-stats">
            {response.durationMs}ms · {formatFileSize(response.byteLength)} ·
            req {response.requestId.slice(0, 8)}
          </span>
        </div>

        <div className="mcp-response-actions">
          <IconButton
            variant="ghost"
            label="Copy response"
            tooltip={{ label: "Copy response" }}
            onClick={() => void handleCopy()}
          >
            <Icon name="copy" size={16} />
          </IconButton>
          {!fullscreen && (
            <IconButton
              variant="ghost"
              label="Open fullscreen"
              tooltip={{ label: "Open fullscreen" }}
              onClick={() => setFullscreen(true)}
            >
              <Icon name="expand" size={16} />
            </IconButton>
          )}
          <DropdownMenu
            align="end"
            trigger={
              <IconButton
                variant="outline"
                label="Response actions"
                tooltip={{ label: "More actions" }}
              >
                <Icon name="more-vertical" size={16} />
              </IconButton>
            }
            actions={[
              {
                id: "copy",
                label: "Copy response",
                icon: <Icon name="copy" size={16} />,
                onSelect: () => void handleCopy(),
              },
              {
                id: "download",
                label: "Download JSON",
                icon: <Icon name="download" size={16} />,
                onSelect: handleDownload,
              },
              ...(!fullscreen
                ? [
                    {
                      id: "fullscreen",
                      label: "Open fullscreen",
                      icon: <Icon name="expand" size={16} />,
                      onSelect: () => setFullscreen(true),
                    },
                  ]
                : []),
            ]}
          />
        </div>
      </div>

      <Tabs value={tab} onValueChange={setTab} className="mcp-response-tabs">
        <TabsList
          className="mcp-response-tabs-list"
          data-native-scrollbar="compact"
        >
          <TabsTrigger value="structured">Structured</TabsTrigger>
          <TabsTrigger value="markdown">Rendered</TabsTrigger>
          <TabsTrigger value="raw">Raw</TabsTrigger>
        </TabsList>

        <TabsContent value="structured">
          <div style={{ marginTop: "0.5rem", minInlineSize: 0 }}>
            <JsonInspector
              data={
                response.structuredContent ??
                response.content ??
                response.messages ??
                {}
              }
              indent={jsonIndent}
              defaultExpandedDepth={jsonExpandedDepth}
            />
          </div>
        </TabsContent>

        <TabsContent value="markdown">
          <div
            className="mcp-response-markdown"
            data-native-scrollbar="compact"
          >
            {markdownSource ? (
              <MarkdownRenderer source={markdownSource.slice(0, 40_000)} />
            ) : textPayload || serializedJson ? (
              <CodeBlock
                language="json"
                code={serializedJson.slice(0, 40_000)}
                filename={`${response.target}.json`}
              />
            ) : (
              <InlineMessage variant="note">
                No Markdown or text content returned by this capability.
              </InlineMessage>
            )}
          </div>
        </TabsContent>

        <TabsContent value="raw">
          <pre
            className="mcp-json-tree mcp-response-raw"
            data-native-scrollbar="compact"
          >
            <code>{textPayload || serializedJson}</code>
          </pre>
        </TabsContent>
      </Tabs>
    </div>
  )

  return (
    <>
      {viewerBody}
      <FullscreenContainer
        open={fullscreen}
        onOpenChange={setFullscreen}
        title={`MCP Response: ${response.target}`}
      >
        {viewerBody}
      </FullscreenContainer>
    </>
  )
}
