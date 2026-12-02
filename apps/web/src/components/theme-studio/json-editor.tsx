"use client"

import * as monaco from "monaco-editor/editor/editor.api.js"
import { jsonDefaults } from "monaco-editor/languages/features/json/register.js"
import "monaco-editor/editor/standalone/browser/standaloneEditor.js"
import "monaco-editor/editor/contrib/find/browser/findController.js"
import "monaco-editor/editor/contrib/format/browser/formatActions.js"
import "monaco-editor/editor/contrib/suggest/browser/suggestController.js"
import "monaco-editor/editor/contrib/colorPicker/browser/colorPickerContribution.js"
import "monaco-editor/editor/contrib/hover/browser/hoverContribution.js"
import { Button, toast } from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import { useEffect, useRef, useState } from "react"
import { editorSchema, type Tone } from "@/lib/theme/schema"

const environment = globalThis as typeof globalThis & {
  MonacoEnvironment?: monaco.Environment
}
environment.MonacoEnvironment = {
  getWorker(_id, label) {
    return label === "json"
      ? new Worker(
          new URL(
            "monaco-editor/language/json/json.worker.js",
            import.meta.url,
          ),
          { type: "module" },
        )
      : new Worker(
          new URL("monaco-editor/editor/editor.worker.js", import.meta.url),
          { type: "module" },
        )
  },
}
jsonDefaults.setDiagnosticsOptions({
  validate: true,
  allowComments: false,
  enableSchemaRequest: false,
  schemas: [
    {
      uri: "https://rabit.local/theme-v1.schema.json",
      fileMatch: ["*/rabit-theme.json"],
      schema: editorSchema,
    },
  ],
})

let serial = 0
export default function JsonEditor({
  value,
  onChange,
  appearance,
  onExit,
  onFormat,
}: {
  value: string
  onChange: (text: string) => void
  appearance: Tone
  onExit: () => void
  onFormat: () => void
}) {
  const host = useRef<HTMLDivElement>(null)
  const region = useRef<HTMLDivElement>(null)
  const editor = useRef<monaco.editor.IStandaloneCodeEditor>(null)
  const [fullscreen, setFullscreen] = useState(false)
  const current = useRef({ value, onChange })
  useEffect(() => {
    current.current = { value, onChange }
  }, [value, onChange])

  useEffect(() => {
    if (!host.current) return
    const model = monaco.editor.createModel(
      current.current.value,
      "json",
      monaco.Uri.parse(`inmemory://rabit/${++serial}/rabit-theme.json`),
    )
    const widget = monaco.editor.create(host.current, {
      model,
      ariaLabel: "Theme JSON",
      automaticLayout: true,
      wordWrap: "on",
      minimap: { enabled: false },
      fontSize: 13,
      tabSize: 2,
      scrollBeyondLastLine: false,
      contextmenu: true,
      colorDecorators: true,
      scrollbar: {
        horizontalScrollbarSize: 4,
        verticalScrollbarSize: 4,
        horizontalHasArrows: false,
        verticalHasArrows: false,
      },
      lineNumbersMinChars: 3,
      padding: { top: 12, bottom: 12 },
      formatOnPaste: false,
      unicodeHighlight: { ambiguousCharacters: false },
    })
    editor.current = widget
    const changes = model.onDidChangeContent(() => {
      const text = model.getValue()
      if (text !== current.current.value) current.current.onChange(text)
    })
    return () => {
      changes.dispose()
      widget.dispose()
      model.dispose()
      editor.current = null
    }
  }, [])

  useEffect(() => {
    const widget = editor.current
    if (widget && widget.getValue() !== value) widget.setValue(value)
  }, [value])

  useEffect(
    () => monaco.editor.setTheme(appearance === "dark" ? "vs-dark" : "vs"),
    [appearance],
  )

  useEffect(() => {
    const update = () =>
      setFullscreen(document.fullscreenElement === region.current)
    document.addEventListener("fullscreenchange", update)
    return () => document.removeEventListener("fullscreenchange", update)
  }, [])

  async function toggleFullscreen() {
    if (!region.current) return
    try {
      if (document.fullscreenElement === region.current)
        await document.exitFullscreen()
      else await region.current.requestFullscreen()
    } catch {
      toast.error("Fullscreen is unavailable in this browser.")
    }
  }

  return (
    <div ref={region} className="studio-json-window">
      <div className="studio-json-tools">
        <Button size="xs" variant="secondary" onClick={onFormat}>
          Format
        </Button>
        <Button
          size="xs"
          variant="ghost"
          onClick={() => void editor.current?.getAction("actions.find")?.run()}
        >
          Find
        </Button>
        <Button
          size="xs"
          variant="ghost"
          onClick={() =>
            void editor.current
              ?.getAction("editor.action.startFindReplaceAction")
              ?.run()
          }
        >
          Replace
        </Button>
        <Button
          size="xs"
          variant="ghost"
          className="studio-json-visual"
          onClick={onExit}
        >
          Back to visual editor
        </Button>
        <Button
          size="xs"
          variant="secondary"
          className="studio-json-expand"
          aria-label={fullscreen ? "Exit fullscreen" : "Fullscreen JSON"}
          onClick={() => void toggleFullscreen()}
        >
          <Icon name={fullscreen ? "close" : "expand"} size={16} />
          <span>{fullscreen ? "Exit fullscreen" : "Fullscreen JSON"}</span>
        </Button>
      </div>
      <div ref={host} className="studio-json-editor" />
    </div>
  )
}
