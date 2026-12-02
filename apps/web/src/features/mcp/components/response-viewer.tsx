"use client"

import { MarkdownRenderer } from "@rabit/content"
import {
  copyText,
  downloadFile,
  formatFileSize,
} from "@rabit/foundation/browser"
import {
  Badge,
  Button,
  FullscreenContainer,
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
    <div style={{ display: "grid", gap: "0.75rem", minInlineSize: 0 }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "0.5rem",
          flexWrap: "wrap",
        }}
      >
        <div
          style={{
            display: "flex",
            gap: "0.4rem",
            flexWrap: "wrap",
            alignItems: "center",
          }}
        >
          <Badge tone={response.isError ? "danger" : "success"}>
            {response.isError ? "Tool Error" : "Success"}
          </Badge>
          <span
            style={{
              fontFamily: "var(--font-mono)",
              fontSize: "0.75rem",
              color: "var(--text-secondary)",
            }}
          >
            {response.durationMs}ms · {formatFileSize(response.byteLength)} ·
            req {response.requestId.slice(0, 8)}
          </span>
        </div>

        <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
          <Button
            size="sm"
            variant="ghost"
            leading={<Icon name="copy" size={16} />}
            onClick={() => void handleCopy()}
          >
            Copy
          </Button>
          <Button
            size="sm"
            variant="ghost"
            leading={<Icon name="download" size={16} />}
            onClick={handleDownload}
          >
            Download
          </Button>
          {!fullscreen && (
            <Button
              size="sm"
              variant="ghost"
              leading={<Icon name="expand" size={16} />}
              onClick={() => setFullscreen(true)}
            >
              Fullscreen
            </Button>
          )}
        </div>
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="structured">Structured JSON</TabsTrigger>
          <TabsTrigger value="markdown">Rendered Content</TabsTrigger>
          <TabsTrigger value="raw">Raw Output</TabsTrigger>
        </TabsList>

        <TabsContent value="structured">
          <div style={{ marginTop: "0.5rem" }}>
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
            style={{
              marginTop: "0.5rem",
              padding: "0.875rem",
              border: "1px solid var(--border)",
              borderRadius: "10px",
              background: "var(--background)",
            }}
          >
            {textPayload ? (
              <MarkdownRenderer source={textPayload.slice(0, 40_000)} />
            ) : (
              <InlineMessage variant="note">
                No Markdown or text content returned by this capability.
              </InlineMessage>
            )}
          </div>
        </TabsContent>

        <TabsContent value="raw">
          <pre
            className="mcp-json-tree"
            style={{ margin: "0.5rem 0 0", whiteSpace: "pre-wrap" }}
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
