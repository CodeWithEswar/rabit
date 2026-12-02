"use client"

import { Button, Dialog, Textarea } from "@rabit/ui"
import { fileText, selectFiles, type FileRules } from "@rabit/foundation/files"
import { Icon } from "@rabit/ui/icons"
import { useEffect, useRef, useState } from "react"
import { RabitLogo } from "@/components/brand"
import { fontById, listUploadedFonts } from "@/lib/theme/fonts"
import {
  importTheme,
  mappedColors,
  type ImportResult,
} from "@/lib/theme/interchange"
import {
  contrast,
  contrastPairs,
  themeColor,
  themePalette,
} from "@/lib/theme/resolver"
import { maxThemeBytes, type RabitTheme } from "@/lib/theme/schema"
import { Palette } from "./palette"

const themeFileRules: FileRules = {
  extensions: [".json"],
  mimeTypes: ["application/json", "text/plain"],
  maxFileBytes: maxThemeBytes,
  maxFiles: 1,
  maxBatchBytes: maxThemeBytes,
}

export function ImportDialog({
  onClose,
  onImport,
}: {
  onClose: () => void
  onImport: (theme: RabitTheme) => void
}) {
  const [source, setSource] = useState("")
  const [fileName, setFileName] = useState("")
  const [report, setReport] = useState<ImportResult>()
  const [error, setError] = useState("")
  const [uploads, setUploads] = useState<string[]>([])
  const fileInput = useRef<HTMLInputElement>(null)
  const pendingFile = useRef(0)
  useEffect(() => {
    void listUploadedFonts()
      .then((fonts) => setUploads(fonts.map((font) => font.id)))
      .catch(() => {})
  }, [])
  function clear(text: string, name = "") {
    pendingFile.current++
    setSource(text)
    setFileName(name)
    setReport(undefined)
    setError("")
  }
  async function readFile(file: File) {
    const request = ++pendingFile.current
    if (file.size > maxThemeBytes) {
      setError("Theme files must be under 192 KB.")
      return
    }
    try {
      const selection = await selectFiles([file], themeFileRules)
      if (!selection.accepted.length) {
        if (request === pendingFile.current)
          setError(selection.errors[0] ?? "Choose a JSON file.")
        return
      }
      const text = await fileText(file)
      if (request === pendingFile.current) clear(text, file.name)
    } catch {
      if (request === pendingFile.current)
        setError("The file could not be read.")
    }
  }
  const read = () => {
    try {
      setReport(importTheme(source))
      setError("")
    } catch (error) {
      setReport(undefined)
      setError(
        error instanceof Error ? error.message : "Could not import the theme.",
      )
    }
  }
  const missing = report
    ? [
        ...new Set(
          Object.values(report.theme.fonts ?? {})
            .map((font) => font.family)
            .filter((id) => id && !fontById(id) && !uploads.includes(id)),
        ),
      ]
    : []
  const failing = report
    ? contrastPairs.filter(
        ([, fg, bg, min]) =>
          contrast(
            themeColor(report.theme, fg),
            themeColor(report.theme, bg),
            themeColor(report.theme, "background"),
          ) < min,
      )
    : []
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      title="Import theme"
      description="Review a Rabit or compatible VS Code JSON configuration before opening it in the editor."
      className="studio-import-dialog"
    >
      <div className="studio-import-form">
        <input
          ref={fileInput}
          hidden
          type="file"
          aria-label="Theme JSON file"
          accept=".json,application/json"
          onChange={(event) => {
            const file = event.currentTarget.files?.[0]
            event.currentTarget.value = ""
            if (file) void readFile(file)
          }}
        />
        <Button
          variant="secondary"
          className="studio-file-picker"
          onClick={() => fileInput.current?.click()}
          leading={
            <span className="studio-file-mark">
              <RabitLogo size="sm" decorative />
            </span>
          }
          trailing={<Icon name="upload" size={16} />}
        >
          <span className="studio-file-copy">
            <strong>
              {fileName ? "Change JSON file" : "Choose JSON file"}
            </strong>
            <small title={fileName || undefined}>
              {fileName || "JSON · up to 192 KB"}
            </small>
          </span>
        </Button>
        <Textarea
          aria-label="Pasted theme JSON"
          placeholder='{"name": "My theme", …}'
          value={source}
          onChange={(event) => clear(event.target.value)}
          maxLength={maxThemeBytes}
          rows={6}
          spellCheck={false}
        />
        <div className="studio-import-actions">
          <Button
            size="sm"
            variant="secondary"
            onClick={() =>
              void navigator.clipboard
                .readText()
                .then((text) =>
                  text.length <= maxThemeBytes
                    ? clear(text)
                    : setError("Theme files must be under 192 KB."),
                )
                .catch(() =>
                  setError(
                    "Clipboard unavailable. Paste into the field instead.",
                  ),
                )
            }
          >
            Paste from clipboard
          </Button>
          <Button size="sm" disabled={!source.trim()} onClick={read}>
            Review import
          </Button>
        </div>
        {error && (
          <p className="studio-error" role="alert">
            {error}
          </p>
        )}
        {report && (
          <div className="studio-import-report">
            <h3>{report.theme.name}</h3>
            <p>
              {report.format} · {report.accepted} mapped color values
            </p>
            <Palette colors={themePalette(report.theme)} />
            {report.unsupported.length > 0 && (
              <details>
                <summary>
                  {report.unsupported.length} unsupported properties
                </summary>
                <p>{report.unsupported.slice(0, 50).join(", ")}</p>
              </details>
            )}
            {report.invalid.length > 0 && (
              <details>
                <summary>{report.invalid.length} invalid color values</summary>
                <p>{report.invalid.slice(0, 50).join(", ")}</p>
              </details>
            )}
            {missing.length > 0 && (
              <p>Missing fonts use a fallback. {missing.join(", ")}</p>
            )}
            {failing.length > 0 && (
              <p>
                Contrast to review. {failing.map(([label]) => label).join(", ")}
              </p>
            )}
            <Button size="sm" onClick={() => onImport(report.theme)}>
              Open imported theme
            </Button>
          </div>
        )}
        <details className="studio-import-mapping">
          <summary>
            Supported VS Code colors
            <Icon name="chevron" size={16} />
          </summary>
          <dl className="studio-mapping">
            {mappedColors.map(([key, label]) => (
              <div key={key}>
                <dt>{key}</dt>
                <dd>{label}</dd>
              </div>
            ))}
          </dl>
        </details>
      </div>
    </Dialog>
  )
}
