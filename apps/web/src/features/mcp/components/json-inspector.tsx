"use client"

import { copyText } from "@rabit/foundation/browser"
import { DropdownMenu, IconButton, SearchInput, toast } from "@rabit/ui"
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
    <div className="mcp-json-inspector">
      <div className="mcp-json-toolbar">
        {searchable && !rawMode ? (
          <div className="mcp-json-search">
            <SearchInput
              placeholder="Filter keys or values…"
              aria-label="Filter JSON tree"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            />
          </div>
        ) : (
          <span className="mcp-json-raw-note">
            Formatted JSON ({indent}-space indent)
          </span>
        )}

        <div className="mcp-json-actions">
          <IconButton
            variant="ghost"
            label={rawMode ? "Switch to tree view" : "Switch to raw JSON"}
            tooltip={{ label: rawMode ? "Tree view" : "Raw JSON" }}
            onClick={() => setRawMode((prev) => !prev)}
          >
            <Icon name="code" size={16} />
          </IconButton>
          <IconButton
            variant="ghost"
            label="Copy JSON"
            tooltip={{ label: "Copy JSON" }}
            onClick={() => void handleCopyAll()}
          >
            <Icon name="copy" size={16} />
          </IconButton>
          <DropdownMenu
            align="end"
            trigger={
              <IconButton
                variant="outline"
                label="JSON options"
                tooltip={{ label: "JSON options" }}
              >
                <Icon name="more-vertical" size={16} />
              </IconButton>
            }
            actions={[
              {
                id: "copy-json",
                label: "Copy complete JSON",
                icon: <Icon name="copy" size={16} />,
                onSelect: () => void handleCopyAll(),
              },
              {
                id: "toggle-raw",
                label: rawMode ? "Switch to Tree view" : "Switch to Raw JSON",
                icon: <Icon name="code" size={16} />,
                onSelect: () => setRawMode((prev) => !prev),
              },
            ]}
          />
        </div>
      </div>

      {rawMode ? (
        <pre
          className="mcp-json-tree mcp-json-raw"
          data-native-scrollbar="compact"
        >
          <code>{formattedJson}</code>
        </pre>
      ) : (
        <div
          className="mcp-json-tree"
          data-native-scrollbar="compact"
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
