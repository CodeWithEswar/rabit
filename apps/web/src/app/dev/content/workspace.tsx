"use client"

import { PlaygroundSelect } from "../playground-select"

import {
  downloadContent,
  setContentPreferences,
  useContentPreferences,
} from "@rabit/content"
import { MarkdownRenderer, maxMarkdownLength } from "@rabit/content/markdown"
import {
  AlertDialog,
  Button,
  CopyButton,
  ExpandButton,
  FullscreenContainer,
  Label,
  Popover,
  SegmentedControl,
  Switch,
  Textarea,
  toast,
} from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import {
  useEffect,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
} from "react"
import { useAppearance } from "@/hooks/use-appearance"
import { markdownExample } from "./example"

const draftKey = "rabit-content-preview-draft"
const draftEvent = "rabit-preview-edit"
const modes = [
  { value: "split", label: "Split" },
  { value: "editor", label: "Editor" },
  { value: "preview", label: "Preview" },
  { value: "trusted", label: "Trusted MDX" },
  { value: "knowledge", label: "Knowledge Engine" },
] as const

export interface KnowledgeDiagnostics {
  sourceVersion: string
  totalFiles: number
  publishedCount: number
  draftCount: number
  subjectCount: number
  graphNodes: number
  graphEdges: number
  valid: boolean
  errors: readonly { code: string; message: string; articleId?: string }[]
  warnings: readonly { code: string; message: string; articleId?: string }[]
  articles: readonly {
    id: string
    title: string
    href: string
    status: string
    subject: string
    difficulty?: string
    minutes: number
    prerequisites: readonly string[]
  }[]
}

function readDraft() {
  try {
    return localStorage.getItem(draftKey) ?? markdownExample
  } catch {
    return markdownExample
  }
}
function subscribe(listener: () => void) {
  window.addEventListener(draftEvent, listener)
  window.addEventListener("storage", listener)
  return () => {
    window.removeEventListener(draftEvent, listener)
    window.removeEventListener("storage", listener)
  }
}
const bounded = (value: number) => Math.max(26, Math.min(74, value))

function saveDraft(value: string) {
  try {
    if (value === markdownExample) localStorage.removeItem(draftKey)
    else localStorage.setItem(draftKey, value)
    window.dispatchEvent(new Event(draftEvent))
  } catch {
    /* Keep the active editor available when storage is blocked. */
  }
}

export function ContentWorkspace({
  showcase,
  knowledge,
}: {
  showcase: ReactNode
  knowledge?: KnowledgeDiagnostics
}) {
  const stored = useSyncExternalStore(
    subscribe,
    readDraft,
    () => markdownExample,
  )
  const [edited, setEdited] = useState<string>()
  const source = edited ?? stored
  const [previewSource, setPreview] = useState(markdownExample)
  const [mode, setMode] = useState("split")
  const [mobile, setMobile] = useState("editor")
  const [split, setSplit] = useState(47)
  const { preference } = useAppearance()
  const { width, wrap, numbers, expansion, grid } = useContentPreferences()
  const editor = mode === "split" || mode === "editor"
  const live = mode === "split" || mode === "preview"

  useEffect(() => {
    const handle = window.setTimeout(() => setPreview(source), 260)
    return () => window.clearTimeout(handle)
  }, [source])

  function update(value: string) {
    setEdited(value)
    saveDraft(value)
  }
  function drag(event: PointerEvent<HTMLDivElement>) {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return
    const parent = event.currentTarget.parentElement?.getBoundingClientRect()
    if (parent?.width)
      setSplit(bounded(((event.clientX - parent.left) / parent.width) * 100))
  }
  function download() {
    downloadContent(source, "rabit-draft.md", "text/markdown;charset=utf-8")
  }

  return (
    <div
      className="rp-workspace"
      style={
        {
          "--editor-split": split + "%",
          "--rabit-reading-width": width === "wide" ? "62rem" : "50rem",
        } as CSSProperties
      }
    >
      <div className="rp-toolbar">
        <div className="rp-controls">
          <PlaygroundSelect
            label="Reading width"
            options={[
              { value: "reading", label: "Reading width" },
              { value: "wide", label: "Wide" },
            ]}
            value={width}
            onValueChange={(value) =>
              setContentPreferences({
                width: value === "wide" ? "wide" : "reading",
              })
            }
          />
          <Popover
            trigger={
              <Button
                size="sm"
                variant="outline"
                leading={<Icon name="settings" size={16} />}
              >
                Reading preferences
              </Button>
            }
          >
            <div
              className="rp-preferences"
              role="group"
              aria-label="Content preferences"
            >
              <Label>
                Wrap code by default{" "}
                <Switch
                  checked={wrap}
                  onCheckedChange={(value) =>
                    setContentPreferences({ wrap: value })
                  }
                />
              </Label>
              <Label>
                Show line numbers{" "}
                <Switch
                  checked={numbers}
                  onCheckedChange={(value) =>
                    setContentPreferences({ numbers: value })
                  }
                />
              </Label>
              <Label>
                Expand code by default{" "}
                <Switch
                  checked={expansion === "expanded"}
                  onCheckedChange={(value) =>
                    setContentPreferences({
                      expansion: value ? "expanded" : "standard",
                    })
                  }
                />
              </Label>
              <Label>
                Show diagram grid{" "}
                <Switch
                  checked={grid}
                  onCheckedChange={(value) =>
                    setContentPreferences({ grid: value })
                  }
                />
              </Label>
            </div>
          </Popover>
        </div>
      </div>
      <div className="rp-actionbar dev-control-panel">
        <SegmentedControl
          options={modes}
          value={mode}
          onValueChange={setMode}
          label="Workspace view"
        />
        <div className="rp-actions">
          <CopyButton value={source} label="Copy Markdown" />
          <Button
            size="sm"
            variant="ghost"
            onClick={download}
            leading={<Icon name="download" size={16} />}
          >
            Download Markdown
          </Button>
          <AlertDialog
            title="Reset the Markdown draft?"
            description="This replaces the local draft with the binary search example."
            trigger={
              <Button
                size="sm"
                variant="ghost"
                leading={<Icon name="refresh" size={16} />}
              >
                Reset example
              </Button>
            }
            confirmLabel="Reset draft"
            destructive
            onConfirm={() => {
              update(markdownExample)
              setPreview(markdownExample)
              toast.success("Draft reset")
            }}
          />
        </div>
      </div>
      {mode === "split" && (
        <div className="rp-mobile-switch">
          <SegmentedControl
            label="Mobile pane"
            options={[
              { value: "editor", label: "Editor" },
              { value: "preview", label: "Preview" },
            ]}
            value={mobile}
            onValueChange={setMobile}
          />
        </div>
      )}
      <div
        className="rp-panes theme-surface"
        data-mode={mode}
        data-mobile={mobile}
      >
        {editor && (
          <section className="rp-editor" aria-label="Markdown editor panel">
            <div className="rp-panel-head">
              <label htmlFor="rabit-markdown-source">Markdown source</label>
              <span>Local draft</span>
            </div>
            <Textarea
              id="rabit-markdown-source"
              aria-label="Markdown source"
              className="rp-textarea"
              value={source}
              disabled={preference === undefined}
              maxLength={maxMarkdownLength}
              spellCheck={false}
              onChange={(event) => update(event.target.value)}
            />
          </section>
        )}
        {mode === "split" && (
          <div
            className="rp-divider"
            role="separator"
            aria-label="Resize editor and preview"
            aria-orientation="vertical"
            aria-valuemin={26}
            aria-valuemax={74}
            aria-valuenow={Math.round(split)}
            tabIndex={0}
            onPointerDown={(event) => {
              event.currentTarget.setPointerCapture(event.pointerId)
              drag(event)
            }}
            onPointerMove={drag}
            onKeyDown={(event) => {
              if (
                !["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)
              )
                return
              event.preventDefault()
              setSplit((value) =>
                event.key === "Home"
                  ? 26
                  : event.key === "End"
                    ? 74
                    : bounded(value + (event.key === "ArrowLeft" ? -3 : 3)),
              )
            }}
          />
        )}
        {(live || mode === "trusted" || mode === "knowledge") && (
          <section
            className="rp-preview"
            aria-label={
              live
                ? "Rendered Markdown"
                : mode === "knowledge"
                  ? "Knowledge Engine Diagnostics"
                  : "Trusted MDX showcase"
            }
          >
            <div className="rp-panel-head">
              <span>
                {live
                  ? "Rendered Markdown"
                  : mode === "knowledge"
                    ? "Knowledge Engine Diagnostics"
                    : "Trusted MDX showcase"}
              </span>
              {live && (
                <FullscreenContainer
                  title="Markdown preview"
                  trigger={<ExpandButton label="Fullscreen preview" />}
                >
                  <MarkdownRenderer
                    source={previewSource}
                    idPrefix="full-preview-"
                  />
                </FullscreenContainer>
              )}
            </div>
            <div className="rp-document theme-surface">
              {live ? (
                <MarkdownRenderer source={previewSource} idPrefix="preview-" />
              ) : mode === "knowledge" && knowledge ? (
                <div className="rp-knowledge-panel">
                  <div className="rp-knowledge-stats">
                    <div>
                      <strong>{knowledge.publishedCount}</strong>
                      <span>Published articles</span>
                    </div>
                    <div>
                      <strong>{knowledge.draftCount}</strong>
                      <span>Isolated drafts</span>
                    </div>
                    <div>
                      <strong>{knowledge.subjectCount}</strong>
                      <span>Published subjects</span>
                    </div>
                    <div>
                      <strong>
                        {knowledge.graphNodes} / {knowledge.graphEdges}
                      </strong>
                      <span>Graph nodes / edges</span>
                    </div>
                    <div>
                      <strong>{knowledge.valid ? "Valid" : "Invalid"}</strong>
                      <span>Corpus check ({knowledge.sourceVersion})</span>
                    </div>
                  </div>
                  {(knowledge.errors.length > 0 ||
                    knowledge.warnings.length > 0) && (
                    <div className="rp-knowledge-issues">
                      <h3>Validation diagnostics</h3>
                      <ul>
                        {knowledge.errors.map((issue, idx) => (
                          <li key={`err-${idx}`} data-severity="error">
                            <code>{issue.code}</code> {issue.message}
                          </li>
                        ))}
                        {knowledge.warnings.map((issue, idx) => (
                          <li key={`warn-${idx}`} data-severity="warning">
                            <code>{issue.code}</code> {issue.message}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  <div className="rp-knowledge-table-wrap">
                    <h3>Discovered articles</h3>
                    <table className="rp-knowledge-table">
                      <thead>
                        <tr>
                          <th>ID</th>
                          <th>Title</th>
                          <th>Status</th>
                          <th>Subject</th>
                          <th>Read</th>
                          <th>Prerequisites</th>
                        </tr>
                      </thead>
                      <tbody>
                        {knowledge.articles.map((item) => (
                          <tr key={item.id}>
                            <td>
                              <code>{item.id}</code>
                            </td>
                            <td>{item.title}</td>
                            <td>
                              <code>{item.status}</code>
                            </td>
                            <td>{item.subject}</td>
                            <td>{item.minutes}m</td>
                            <td>{item.prerequisites.length}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                showcase
              )}
            </div>
          </section>
        )}
      </div>
      <footer className="rp-status">
        <span>
          {source.split("\n").length} lines · {source.length} characters
        </span>
        <span>
          {mode === "trusted"
            ? "Repository MDX · read only"
            : mode === "knowledge"
              ? "Knowledge Engine · corpus diagnostics"
              : "GitHub Flavored Markdown · UTF-8"}
        </span>
      </footer>
    </div>
  )
}
