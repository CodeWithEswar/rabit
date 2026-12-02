"use client"

import {
  Button,
  Callout,
  InlineMessage,
  SelectField,
  SettingsCardHeader,
  SettingsRow,
  Switch,
  toast,
} from "@rabit/ui"
import { useState, type ComponentProps, type FormEvent } from "react"
import type { McpPreferences } from "../contracts"
import { updateMcpPreferencesClient } from "../mcp.client"
import { McpConsoleLayout } from "./mcp-console-layout"

function PreferenceSelectRow({
  id,
  label,
  description,
  ...select
}: ComponentProps<typeof SelectField> & { id: string; description: string }) {
  const descriptionId = id + "-description"

  return (
    <SettingsRow
      className="mcp-settings-select-row"
      label={<label htmlFor={id}>{label}</label>}
      description={<span id={descriptionId}>{description}</span>}
      control={
        <SelectField
          {...select}
          id={id}
          label={label}
          describedBy={descriptionId}
        />
      }
    />
  )
}

export function McpSettingsPanel({
  initialPreferences,
}: {
  initialPreferences: McpPreferences
}) {
  const [saved, setSaved] = useState(initialPreferences)
  const [prefs, setPrefs] = useState(initialPreferences)
  const [saving, setSaving] = useState(false)
  const [errorMsg, setErrorMsg] = useState("")
  const hasChanges =
    prefs.responsePresentation !== saved.responsePresentation ||
    prefs.jsonIndent !== saved.jsonIndent ||
    prefs.jsonExpandedDepth !== saved.jsonExpandedDepth ||
    prefs.defaultActivityDays !== saved.defaultActivityDays ||
    prefs.storeLocalHistory !== saved.storeLocalHistory

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving || !hasChanges) return

    setSaving(true)
    setErrorMsg("")
    try {
      const res = await updateMcpPreferencesClient(prefs)
      if (!res.ok) {
        setErrorMsg(res.error.message)
        return
      }

      setSaved(res.data)
      setPrefs(res.data)
      toast.success("MCP console preferences saved.")
    } finally {
      setSaving(false)
    }
  }

  function discardChanges() {
    setPrefs(saved)
    setErrorMsg("")
  }

  return (
    <McpConsoleLayout
      section="settings"
      title="MCP preferences"
      description="Choose how the MCP Console displays responses and activity. Your preferences are saved to your Rabit account."
    >
      <form className="mcp-settings-form" onSubmit={handleSave}>
        <fieldset className="mcp-settings-grid" disabled={saving}>
          <legend className="sr-only">MCP console preferences</legend>
          <section
            className="mcp-section"
            aria-labelledby="mcp-settings-response"
          >
            <SettingsCardHeader
              icon="code"
              titleId="mcp-settings-response"
              title="Response display"
              description="Defaults for the Tool and Resource explorers."
            />
            <div className="ui-settings-rows-group">
              <PreferenceSelectRow
                id="mcp-pref-presentation"
                label="Response view"
                description="Choose the first tab shown for a response."
                value={prefs.responsePresentation}
                options={[
                  { value: "structured", label: "Structured JSON" },
                  { value: "markdown", label: "Rendered Markdown" },
                  { value: "raw", label: "Raw output" },
                ]}
                onValueChange={(value) =>
                  setPrefs((p) => ({
                    ...p,
                    responsePresentation:
                      value as McpPreferences["responsePresentation"],
                  }))
                }
              />
              <PreferenceSelectRow
                id="mcp-pref-indent"
                label="JSON indentation"
                description="Set the spacing used to format JSON."
                value={String(prefs.jsonIndent)}
                options={[
                  { value: "2", label: "2 spaces" },
                  { value: "4", label: "4 spaces" },
                ]}
                onValueChange={(value) =>
                  setPrefs((p) => ({ ...p, jsonIndent: value === "4" ? 4 : 2 }))
                }
              />
              <PreferenceSelectRow
                id="mcp-pref-depth"
                label="Expanded JSON depth"
                description="Set how many levels open in the JSON tree."
                value={String(prefs.jsonExpandedDepth)}
                options={[
                  { value: "1", label: "1 level" },
                  { value: "2", label: "2 levels" },
                  { value: "3", label: "3 levels" },
                  { value: "4", label: "4 levels" },
                ]}
                onValueChange={(value) =>
                  setPrefs((p) => ({ ...p, jsonExpandedDepth: Number(value) }))
                }
              />
            </div>
          </section>

          <section
            className="mcp-section"
            aria-labelledby="mcp-settings-activity"
          >
            <SettingsCardHeader
              icon="refresh"
              titleId="mcp-settings-activity"
              title="Activity & history"
              description="Set the Activity time range and Tool Explorer session history."
            />
            <div className="ui-settings-rows-group">
              <PreferenceSelectRow
                id="mcp-pref-days"
                label="Default activity range"
                description="The time range selected when Activity opens."
                value={String(prefs.defaultActivityDays)}
                options={[
                  { value: "1", label: "Last 24 hours" },
                  { value: "7", label: "Last 7 days" },
                  { value: "30", label: "Last 30 days" },
                  { value: "90", label: "Last 90 days" },
                ]}
                onValueChange={(value) =>
                  setPrefs((p) => ({
                    ...p,
                    defaultActivityDays: Number(
                      value,
                    ) as McpPreferences["defaultActivityDays"],
                  }))
                }
              />
              <SettingsRow
                className="mcp-settings-history-row"
                label={
                  <label htmlFor="mcp-pref-history">Tool call history</label>
                }
                description={
                  <span id="mcp-pref-history-description">
                    Keeps tool names, outcomes, and timings in memory during the
                    current Tool Explorer session.
                  </span>
                }
                control={
                  <Switch
                    id="mcp-pref-history"
                    aria-describedby="mcp-pref-history-description"
                    checked={prefs.storeLocalHistory}
                    onCheckedChange={(checked) =>
                      setPrefs((p) => ({ ...p, storeLocalHistory: checked }))
                    }
                  />
                }
              />
            </div>
          </section>
        </fieldset>

        {errorMsg && (
          <InlineMessage variant="danger" role="alert">
            {errorMsg}
          </InlineMessage>
        )}

        <div className="mcp-settings-actions">
          <span
            className="mcp-settings-save-status"
            data-unsaved={hasChanges || undefined}
            role="status"
          >
            {hasChanges ? "Unsaved changes" : "All changes saved"}
          </span>
          <div className="mcp-settings-action-buttons">
            <Button
              type="button"
              variant="secondary"
              disabled={saving || !hasChanges}
              onClick={discardChanges}
            >
              Discard changes
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={!hasChanges}
              loading={saving}
              loadingText="Saving…"
            >
              Save preferences
            </Button>
          </div>
        </div>
      </form>

      <Callout variant="note" title="Server security">
        Rabit always enforces OAuth 2.1 authorization, TOTP verification,
        account data isolation, and MCP rate limits of 60 public requests, 120
        reads, and 20 writes per minute.
      </Callout>
    </McpConsoleLayout>
  )
}
