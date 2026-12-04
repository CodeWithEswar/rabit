"use client"

import { copyText } from "@rabit/foundation/browser"
import {
  Button,
  Checkbox,
  Combobox,
  FormField,
  FullscreenContainer,
  InlineMessage,
  Input,
  Textarea,
  toast,
} from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import { useState } from "react"
import {
  resolveMcpFieldOptions,
  type McpExplorerCatalog,
} from "../contracts"

export interface JsonSchemaProperty {
  type?: string | string[]
  description?: string
  enum?: readonly (string | number | boolean)[]
  default?: unknown
  minimum?: number
  maximum?: number
  minLength?: number
  maxLength?: number
  minItems?: number
  maxItems?: number
  items?: JsonSchemaProperty
  properties?: Record<string, JsonSchemaProperty>
  required?: readonly string[]
}

function primaryType(prop: JsonSchemaProperty | undefined): string {
  if (!prop?.type) return "string"
  if (Array.isArray(prop.type)) {
    return prop.type.find((t) => t !== "null") ?? "string"
  }
  return prop.type
}

export function validateSchemaValue(
  schema: Record<string, unknown>,
  value: unknown,
  path = "$",
): string[] {
  const errors: string[] = []
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return ["Root input must be a JSON object."]
  }

  const record = value as Record<string, unknown>
  const props =
    (schema.properties as Record<string, JsonSchemaProperty> | undefined) ?? {}
  const required = Array.isArray(schema.required)
    ? (schema.required as string[])
    : []

  for (const key of required) {
    const val = record[key]
    if (
      val === undefined ||
      val === null ||
      (typeof val === "string" && val.trim().length === 0)
    ) {
      errors.push(`${key} is required.`)
    }
  }

  for (const [key, def] of Object.entries(props)) {
    const val = record[key]
    if (val === undefined || val === null || val === "") continue
    const t = primaryType(def)

    if (t === "string" && typeof val !== "string") {
      errors.push(`${path}.${key} must be a string.`)
      continue
    }
    if (t === "string" && typeof val === "string") {
      if (def.minLength !== undefined && val.length < def.minLength) {
        errors.push(`${key} must be at least ${def.minLength} characters.`)
      }
      if (def.maxLength !== undefined && val.length > def.maxLength) {
        errors.push(`${key} must be at most ${def.maxLength} characters.`)
      }
      if (def.enum && !def.enum.includes(val)) {
        errors.push(`${key} must be one of: ${def.enum.join(", ")}.`)
      }
    }

    if ((t === "integer" || t === "number") && typeof val !== "number") {
      errors.push(`${key} must be a number.`)
      continue
    }
    if ((t === "integer" || t === "number") && typeof val === "number") {
      if (Number.isNaN(val)) {
        errors.push(`${key} must be a valid number.`)
      } else {
        if (t === "integer" && !Number.isInteger(val)) {
          errors.push(`${key} must be an integer.`)
        }
        if (def.minimum !== undefined && val < def.minimum) {
          errors.push(`${key} must be >= ${def.minimum}.`)
        }
        if (def.maximum !== undefined && val > def.maximum) {
          errors.push(`${key} must be <= ${def.maximum}.`)
        }
      }
    }

    if (t === "boolean" && typeof val !== "boolean") {
      errors.push(`${key} must be true or false.`)
    }

    if (t === "array") {
      if (!Array.isArray(val)) {
        errors.push(`${key} must be an array.`)
      } else {
        if (def.minItems !== undefined && val.length < def.minItems) {
          errors.push(`${key} needs at least ${def.minItems} item(s).`)
        }
        if (def.maxItems !== undefined && val.length > def.maxItems) {
          errors.push(`${key} allows at most ${def.maxItems} item(s).`)
        }
      }
    }
  }

  return errors
}

function renderFieldControl({
  name,
  def,
  required,
  value,
  rootValue,
  catalog,
  toolName,
  onChange,
}: {
  name: string
  def: JsonSchemaProperty
  required: boolean
  value: unknown
  rootValue?: Record<string, unknown>
  catalog?: McpExplorerCatalog
  toolName?: string
  onChange: (nextVal: unknown) => void
}) {
  const type = primaryType(def)

  if (def.enum && def.enum.length > 0) {
    const strVal = typeof value === "string" || typeof value === "number" ? String(value) : undefined
    return (
      <FormField
        key={name}
        id={`schema-field-${name}`}
        label={name}
        required={required}
        description={def.description}
      >
        {(props) => (
          <Combobox
            id={props.id}
            invalid={Boolean(props["aria-invalid"])}
            describedBy={props["aria-describedby"]}
            label={name}
            value={strVal}
            placeholder={`Select ${name}…`}
            searchPlaceholder={`Search ${name} options…`}
            clearable={!required}
            options={def.enum!.map((opt) => ({
              value: String(opt),
              label: String(opt),
            }))}
            onValueChange={(next) => onChange(next)}
            onClear={() => onChange(undefined)}
          />
        )}
      </FormField>
    )
  }

  if (type === "boolean") {
    return (
      <label
        key={name}
        style={{
          display: "flex",
          alignItems: "center",
          gap: "0.5rem",
          fontSize: "0.875rem",
        }}
      >
        <Checkbox
          checked={Boolean(value)}
          onCheckedChange={(checked) => onChange(Boolean(checked))}
        />
        <span>
          <strong>{name}</strong>
          {required ? " *" : ""}{" "}
          {def.description && (
            <span style={{ color: "var(--text-secondary)" }}>
              — {def.description}
            </span>
          )}
        </span>
      </label>
    )
  }

  if (type === "integer" || type === "number") {
    return (
      <FormField
        key={name}
        id={`schema-field-${name}`}
        label={`${name} (${type})`}
        required={required}
        description={
          def.description ??
          (def.minimum !== undefined || def.maximum !== undefined
            ? `Range: ${def.minimum ?? "-∞"} to ${def.maximum ?? "∞"}`
            : undefined)
        }
      >
        {(props) => (
          <Input
            {...props}
            type="number"
            value={typeof value === "number" ? String(value) : ""}
            min={def.minimum}
            max={def.maximum}
            step={type === "integer" ? 1 : "any"}
            placeholder={required ? "Required number" : "Optional"}
            onChange={(e) => {
              const raw = e.target.value
              if (raw.trim() === "") {
                onChange(undefined)
                return
              }
              const parsed =
                type === "integer" ? Number.parseInt(raw, 10) : Number(raw)
              onChange(Number.isNaN(parsed) ? undefined : parsed)
            }}
          />
        )}
      </FormField>
    )
  }

  if (type === "array") {
    const arrStr = Array.isArray(value) ? value.join(", ") : ""
    return (
      <FormField
        key={name}
        id={`schema-field-${name}`}
        label={`${name} (comma-separated list)`}
        required={required}
        description={def.description}
      >
        {(props) => (
          <Input
            {...props}
            value={arrStr}
            placeholder="item1, item2"
            onChange={(e) => {
              const items = e.target.value
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean)
              onChange(items.length > 0 ? items : undefined)
            }}
          />
        )}
      </FormField>
    )
  }

  if (type === "object" && def.properties) {
    const nestedValue =
      typeof value === "object" && value !== null && !Array.isArray(value)
        ? (value as Record<string, unknown>)
        : {}
    const nestedReq = new Set(def.required ?? [])
    return (
      <fieldset
        key={name}
        style={{
          border: "1px solid var(--border)",
          borderRadius: "8px",
          padding: "0.75rem",
          display: "grid",
          gap: "0.625rem",
        }}
      >
        <legend style={{ fontSize: "0.8125rem", fontWeight: 600 }}>
          {name} {required ? "*" : ""}
        </legend>
        {Object.entries(def.properties).map(([subKey, subDef]) =>
          renderFieldControl({
            name: subKey,
            def: subDef,
            required: nestedReq.has(subKey),
            value: nestedValue[subKey],
            rootValue: nestedValue,
            catalog,
            toolName,
            onChange: (nextSub) => {
              const updated = { ...nestedValue, [subKey]: nextSub }
              if (nextSub === undefined) delete updated[subKey]
              onChange(Object.keys(updated).length > 0 ? updated : undefined)
            },
          }),
        )}
      </fieldset>
    )
  }

  const rawSuggestions = resolveMcpFieldOptions(
    catalog,
    "tool",
    toolName,
    name,
  )
  const roadmapFilter =
    name === "nodeId" && typeof rootValue?.roadmapId === "string"
      ? rootValue.roadmapId
      : undefined
  const filteredNodeSuggestions = roadmapFilter
    ? rawSuggestions.filter((o) =>
        o.description?.startsWith(`${roadmapFilter} ·`),
      )
    : rawSuggestions
  const fieldSuggestions =
    filteredNodeSuggestions.length > 0
      ? filteredNodeSuggestions
      : rawSuggestions
  if (fieldSuggestions.length > 0) {
    return (
      <FormField
        key={name}
        id={`schema-field-${name}`}
        label={`${name} (string)`}
        required={required}
        description={def.description}
      >
        {(props) => (
          <Combobox
            id={props.id}
            invalid={Boolean(props["aria-invalid"])}
            describedBy={props["aria-describedby"]}
            label={name}
            value={typeof value === "string" ? value : undefined}
            placeholder={required ? `Select or search ${name}…` : `Optional ${name}…`}
            searchPlaceholder={`Search ${name} or enter custom…`}
            allowCustomValue
            clearable={!required}
            options={fieldSuggestions}
            onValueChange={(next) => onChange(next === "" ? undefined : next)}
            onClear={() => onChange(undefined)}
          />
        )}
      </FormField>
    )
  }

  return (
    <FormField
      key={name}
      id={`schema-field-${name}`}
      label={`${name} (string)`}
      required={required}
      description={def.description}
    >
      {(props) => (
        <Input
          {...props}
          value={typeof value === "string" ? value : ""}
          maxLength={def.maxLength}
          placeholder={required ? `Enter ${name}` : "Optional"}
          onChange={(e) =>
            onChange(e.target.value === "" ? undefined : e.target.value)
          }
        />
      )}
    </FormField>
  )
}

export function SchemaForm({
  schema,
  value,
  onChange,
  onReset,
  indent = 2,
  catalog,
  toolName,
}: {
  schema: Record<string, unknown>
  value: Record<string, unknown>
  onChange: (nextValue: Record<string, unknown>) => void
  onReset: () => void
  indent?: 2 | 4
  catalog?: McpExplorerCatalog
  toolName?: string
}) {
  const [mode, setMode] = useState<"form" | "json">("form")
  const [rawJson, setRawJson] = useState(() =>
    JSON.stringify(value, null, indent),
  )
  const [jsonError, setJsonError] = useState("")
  const [fullscreen, setFullscreen] = useState(false)

  const properties =
    (schema.properties as Record<string, JsonSchemaProperty> | undefined) ?? {}
  const requiredFields = new Set(
    Array.isArray(schema.required) ? (schema.required as string[]) : [],
  )
  const propEntries = Object.entries(properties)
  const schemaErrors = validateSchemaValue(schema, value)

  function switchMode(nextMode: "form" | "json") {
    if (nextMode === "json") {
      setRawJson(JSON.stringify(value, null, indent))
      setJsonError("")
    }
    setMode(nextMode)
  }

  function handleJsonEdit(text: string) {
    setRawJson(text)
    try {
      const parsed = JSON.parse(text) as unknown
      if (
        typeof parsed !== "object" ||
        parsed === null ||
        Array.isArray(parsed)
      ) {
        setJsonError("Input must be a JSON object.")
        return
      }
      setJsonError("")
      onChange(parsed as Record<string, unknown>)
    } catch {
      setJsonError("Invalid JSON syntax.")
    }
  }

  function handleFormatJson() {
    try {
      const parsed = JSON.parse(rawJson) as Record<string, unknown>
      setRawJson(JSON.stringify(parsed, null, indent))
      setJsonError("")
    } catch {
      setJsonError("Fix JSON syntax before formatting.")
    }
  }

  async function handleCopyJson() {
    await copyText(JSON.stringify(value, null, indent))
    toast.success("Copied input JSON")
  }

  return (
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
        <div style={{ display: "flex", gap: "0.35rem" }}>
          <Button
            type="button"
            size="sm"
            variant={mode === "form" ? "secondary" : "ghost"}
            onClick={() => switchMode("form")}
          >
            Structured form
          </Button>
          <Button
            type="button"
            size="sm"
            variant={mode === "json" ? "secondary" : "ghost"}
            onClick={() => switchMode("json")}
          >
            JSON editor
          </Button>
        </div>

        <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
          {mode === "json" && (
            <>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={handleFormatJson}
              >
                Format
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                leading={<Icon name="expand" size={16} />}
                onClick={() => setFullscreen(true)}
              >
                Fullscreen
              </Button>
            </>
          )}
          <Button
            type="button"
            size="sm"
            variant="ghost"
            leading={<Icon name="copy" size={16} />}
            onClick={() => void handleCopyJson()}
          >
            Copy
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => {
              onReset()
              setJsonError("")
              setMode("form")
            }}
          >
            Reset
          </Button>
        </div>
      </div>

      {mode === "form" ? (
        propEntries.length === 0 ? (
          <InlineMessage variant="note">
            This capability accepts no input arguments.
          </InlineMessage>
        ) : (
          <div style={{ display: "grid", gap: "0.75rem" }}>
            {propEntries.map(([key, def]) =>
              renderFieldControl({
                name: key,
                def,
                required: requiredFields.has(key),
                value: value[key],
                rootValue: value,
                catalog,
                toolName,
                onChange: (nextFieldVal) => {
                  const next = { ...value }
                  if (nextFieldVal === undefined) {
                    delete next[key]
                  } else {
                    next[key] = nextFieldVal
                  }
                  onChange(next)
                },
              }),
            )}
          </div>
        )
      ) : (
        <div style={{ display: "grid", gap: "0.5rem" }}>
          <Textarea
            rows={8}
            aria-label="Tool JSON input editor"
            style={{ fontFamily: "var(--font-mono)", fontSize: "0.8125rem" }}
            value={rawJson}
            onChange={(e) => handleJsonEdit(e.target.value)}
          />
          {jsonError && (
            <InlineMessage variant="danger">{jsonError}</InlineMessage>
          )}
        </div>
      )}

      {schemaErrors.length > 0 && (
        <InlineMessage variant="warning">
          {schemaErrors.join(" ")}
        </InlineMessage>
      )}

      <FullscreenContainer
        open={fullscreen}
        onOpenChange={setFullscreen}
        title="JSON Input Editor"
      >
        <div style={{ display: "grid", gap: "0.75rem" }}>
          <Textarea
            rows={18}
            aria-label="Fullscreen JSON input editor"
            style={{ fontFamily: "var(--font-mono)", fontSize: "0.875rem" }}
            value={rawJson}
            onChange={(e) => handleJsonEdit(e.target.value)}
          />
          {jsonError && (
            <InlineMessage variant="danger">{jsonError}</InlineMessage>
          )}
        </div>
      </FullscreenContainer>
    </div>
  )
}
