"use client"

import { copyText } from "@rabit/foundation/browser"
import { Button, SearchInput, toast } from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import { useMemo, useState } from "react"

const MAX_RENDERED_CHILDREN = 150

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function formatPrimitive(value: unknown): string {
  if (typeof value === "string") return JSON.stringify(value)
  if (value === null) return "null"
  return String(value)
}

function JsonNodeRow({
  name,
  value,
  path,
  depth,
  defaultExpandedDepth,
  filter,
}: {
  name: string | number
  value: unknown
  path: string
  depth: number
  defaultExpandedDepth: number
  filter: string
}) {
  const expandable = isPlainObject(value) || Array.isArray(value)
  const [expanded, setExpanded] = useState(depth < defaultExpandedDepth)

  const normalizedFilter = filter.trim().toLowerCase()
  const selfMatches =
    !normalizedFilter ||
    String(name).toLowerCase().includes(normalizedFilter) ||
    (!expandable &&
      formatPrimitive(value).toLowerCase().includes(normalizedFilter))

  const entries = useMemo<[string | number, unknown][]>(() => {
    if (Array.isArray(value)) {
      return value.map((item, idx) => [idx, item])
    }
    if (isPlainObject(value)) {
      return Object.entries(value)
    }
    return []
  }, [value])

  if (normalizedFilter && !selfMatches && expandable) {
    const serialized = JSON.stringify(value).toLowerCase()
    if (!serialized.includes(normalizedFilter)) {
      return null
    }
  } else if (normalizedFilter && !selfMatches && !expandable) {
    return null
  }

  async function copyPath() {
    await copyText(path)
    toast.success(`Copied path ${path}`)
  }

  async function copyNodeValue() {
    await copyText(
      typeof value === "string" ? value : JSON.stringify(value, null, 2),
    )
    toast.success("Copied value")
  }

  if (!expandable) {
    return (
      <div className="mcp-json-row">
        <span className="mcp-json-key">{String(name)}:</span>
        <span className="mcp-json-primitive">{formatPrimitive(value)}</span>
        <button
          type="button"
          onClick={() => void copyNodeValue()}
          title={`Copy value (${path})`}
          aria-label={`Copy value at ${path}`}
          style={{
            background: "transparent",
            border: "none",
            color: "var(--text-secondary)",
            cursor: "pointer",
            padding: "0 0.25rem",
            fontSize: "0.6875rem",
          }}
        >
          copy
        </button>
        <button
          type="button"
          onClick={() => void copyPath()}
          title={`Copy path ${path}`}
          aria-label={`Copy path ${path}`}
          style={{
            background: "transparent",
            border: "none",
            color: "var(--text-secondary)",
            cursor: "pointer",
            padding: "0 0.2rem",
            fontSize: "0.6875rem",
          }}
        >
          path
        </button>
      </div>
    )
  }

  const label = Array.isArray(value)
    ? `Array(${value.length})`
    : `Object(${entries.length})`
  const visibleEntries = entries.slice(0, MAX_RENDERED_CHILDREN)
  const truncatedCount = Math.max(0, entries.length - visibleEntries.length)

  return (
    <div>
      <div className="mcp-json-row">
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          style={{
            background: "transparent",
            border: "none",
            color: "var(--foreground)",
            cursor: "pointer",
            padding: 0,
            fontFamily: "var(--font-mono)",
            fontSize: "inherit",
            display: "inline-flex",
            alignItems: "center",
            gap: "0.25rem",
          }}
        >
          <span>{expanded ? "▾" : "▸"}</span>
          <span className="mcp-json-key">{String(name)}</span>
          <span style={{ color: "var(--text-secondary)" }}>{label}</span>
        </button>
        <button
          type="button"
          onClick={() => void copyNodeValue()}
          aria-label={`Copy object at ${path}`}
          style={{
            background: "transparent",
            border: "none",
            color: "var(--text-secondary)",
            cursor: "pointer",
            padding: "0 0.25rem",
            fontSize: "0.6875rem",
          }}
        >
          copy
        </button>
      </div>

      {expanded && (
        <div className="mcp-json-node">
          {visibleEntries.map(([childKey, childValue]) => {
            const childPath = Array.isArray(value)
              ? `${path}[${childKey}]`
              : `${path}.${String(childKey)}`
            return (
              <JsonNodeRow
                key={String(childKey)}
                name={childKey}
                value={childValue}
                path={childPath}
                depth={depth + 1}
                defaultExpandedDepth={defaultExpandedDepth}
                filter={filter}
              />
            )
          })}
          {truncatedCount > 0 && (
            <div
              style={{ color: "var(--text-secondary)", paddingBlock: "0.2rem" }}
            >
              … {truncatedCount} additional entries omitted from interactive
              tree
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export function JsonInspector({
  data,
  indent = 2,
  defaultExpandedDepth = 2,
  searchable = true,
}: {
  data: unknown
  indent?: 2 | 4
  defaultExpandedDepth?: number
  searchable?: boolean
}) {
  const [filter, setFilter] = useState("")
  const [rawMode, setRawMode] = useState(false)

  const formattedJson = useMemo(() => {
    try {
      return JSON.stringify(data, null, indent) ?? "null"
    } catch {
      return String(data)
    }
  }, [data, indent])

  async function handleCopyAll() {
    await copyText(formattedJson)
    toast.success("Copied complete JSON")
  }

  return (
    <div style={{ display: "grid", gap: "0.5rem", minInlineSize: 0 }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "0.5rem",
          flexWrap: "wrap",
        }}
      >
        {searchable && !rawMode ? (
          <div style={{ flex: "1 1 12rem", maxWidth: "18rem" }}>
            <SearchInput
              placeholder="Filter keys or values…"
              aria-label="Filter JSON tree"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            />
          </div>
        ) : (
          <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>
            Formatted JSON ({indent}-space indent)
          </span>
        )}

        <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setRawMode((prev) => !prev)}
          >
            {rawMode ? "Tree view" : "Raw JSON"}
          </Button>
          <Button
            size="sm"
            variant="outline"
            leading={<Icon name="copy" size={16} />}
            onClick={() => void handleCopyAll()}
          >
            Copy JSON
          </Button>
        </div>
      </div>

      {rawMode ? (
        <pre className="mcp-json-tree" style={{ margin: 0 }}>
          <code>{formattedJson}</code>
        </pre>
      ) : (
        <div
          className="mcp-json-tree"
          role="region"
          aria-label="JSON response tree"
        >
          <JsonNodeRow
            name="root"
            value={data}
            path="$"
            depth={0}
            defaultExpandedDepth={defaultExpandedDepth}
            filter={filter}
          />
        </div>
      )}
    </div>
  )
}
