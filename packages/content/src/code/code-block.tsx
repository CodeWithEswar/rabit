"use client"

import {
  Button,
  CodeHeader,
  CopyButton,
  copyToClipboard,
  DropdownMenu,
  ExpandButton,
  FileLabel,
  FullscreenContainer,
  IconButton,
  LanguageLabel,
  Surface,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  ToggleButton,
  WrapToggle,
} from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react"
import { downloadContent } from "../download"
import { setContentPreferences, useContentPreferences } from "../preferences"
import type { HighlightedCode } from "./highlighter"
import { findLanguage } from "./languages"
import { parseFence, safeDisplayFilename, safeFilename } from "./metadata"

export type CodeExample = {
  code: string
  language?: string
  filename?: string
  meta?: string
  tokens?: HighlightedCode
}

type CodeBlockProps = CodeExample & {
  maxLines?: number
  downloadable?: boolean
  terminal?: boolean
  commands?: string
}

export function CodeBlock({
  code,
  language,
  filename,
  meta,
  tokens: preloaded,
  maxLines = 18,
  downloadable = true,
  terminal,
  commands,
}: CodeBlockProps) {
  const grammar = findLanguage(language)
  const metadata = useMemo(() => parseFence(meta), [meta])
  const lines = useMemo(() => code.split(/\r?\n/), [code])
  const preferences = useContentPreferences()
  const [wrap, setWrap] = useState<boolean>()
  const [numbers, setNumbers] = useState<boolean>()
  const [expanded, setExpanded] = useState<boolean>()
  const [fullscreenOpen, setFullscreenOpen] = useState(false)
  const expandTrigger = useRef<HTMLButtonElement>(null)
  const menuTrigger = useRef<HTMLButtonElement>(null)
  const [highlighting, setHighlighting] = useState<{
    code: string
    language?: string
    tokens?: HighlightedCode
  }>()
  const wrapped = wrap ?? metadata.wrap ?? preferences.wrap
  const numbered =
    numbers ?? metadata.numbers ?? (!terminal && preferences.numbers)
  const title = safeDisplayFilename(filename ?? metadata.filename, "")
  const name = grammar?.name ?? "Plain text"
  const resolvedTokens =
    preloaded ??
    (highlighting?.code === code && highlighting.language === language
      ? highlighting.tokens
      : undefined)
  const visible = Number.isFinite(maxLines)
    ? Math.max(4, Math.min(200, Math.floor(maxLines)))
    : 18
  const long = lines.length > visible
  const open =
    expanded ??
    (metadata.collapsed === undefined
      ? preferences.expansion === "expanded"
      : !metadata.collapsed)
  const label = terminal ? title || "Terminal" : title || name
  const copyLabel = commands === undefined ? "Copy code" : "Copy commands"
  const fallbackDownload =
    grammar?.id === "docker"
      ? "Dockerfile"
      : "example." + (grammar?.extensions[0] ?? "txt")
  const downloadName = safeFilename(
    title.split("/").pop()?.replace(/\s+\([^)]*\)$/, ""),
    fallbackDownload,
  )

  useEffect(() => {
    if (preloaded || !grammar || !code || code.length > 18_000) return
    let current = true
    void import("./highlighter")
      .then(({ highlightCode }) => highlightCode(code, language))
      .then((tokens) => {
        if (current) setHighlighting({ code, language, tokens })
      })
      .catch(() => {})
    return () => {
      current = false
    }
  }, [code, grammar, language, preloaded])

  const downloadAction = {
    id: "download",
    label: "Download source",
    onSelect: () =>
      downloadContent(code, downloadName, "text/plain;charset=utf-8"),
  }
  function toggleWrap(value: boolean) {
    setWrap(value)
    setContentPreferences({ wrap: value })
  }
  function toggleNumbers() {
    setNumbers(!numbered)
    setContentPreferences({ numbers: !numbered })
  }

  function viewport(fullscreen = false) {
    return (
      <div
        className="rc-code-scroll"
        data-native-scrollbar="compact"
        role="region"
        tabIndex={0}
        aria-label={label + " source"}
        style={
          long && !open && !fullscreen
            ? { maxBlockSize: "calc(" + visible + " * 1.65em + 24px)" }
            : undefined
        }
      >
        <pre
          className="rc-code-lines"
          data-terminal={terminal || undefined}
          data-wrapped={wrapped || undefined}
          data-numbers={numbered || undefined}
          data-focused={metadata.focus.size > 0 || undefined}
          style={
            {
              "--line-gutter":
                String(metadata.start + lines.length - 1).length + 3 + "ch",
            } as CSSProperties
          }
        >
          <code>
            {lines.map((line, index) => {
              const count = metadata.start + index
              const added =
                metadata.added.has(count) ||
                (grammar?.id === "diff" && /^\+(?!\+\+)/.test(line))
              const removed =
                metadata.removed.has(count) ||
                (grammar?.id === "diff" && /^-(?!--)/.test(line))
              const tokens = resolvedTokens?.[index]
              return (
                <span
                  className="rc-code-line"
                  key={index}
                  data-highlight={metadata.highlight.has(count) || undefined}
                  data-focus={metadata.focus.has(count) || undefined}
                  data-change={
                    added ? "added" : removed ? "removed" : undefined
                  }
                >
                  {numbered && (
                    <span className="rc-code-number" aria-hidden="true">
                      {added ? "+" : removed ? "−" : ""}
                      {count}
                    </span>
                  )}
                  <span className="rc-code-text">
                    {tokens?.length
                      ? tokens.map(({ text, dark, light, semantic }, token) => (
                          <span
                            key={token}
                            style={
                              {
                                "--syntax-dark": dark,
                                "--syntax-light": light,
                                "--syntax-token": semantic
                                  ? `var(--syntax-${semantic})`
                                  : undefined,
                              } as CSSProperties
                            }
                          >
                            {text}
                          </span>
                        ))
                      : line || " "}
                  </span>
                  {index < lines.length - 1 && "\n"}
                </span>
              )
            })}
          </code>
        </pre>
      </div>
    )
  }

  function footer() {
    return (
      <div className="rc-code-footer">
        <span>
          {lines.length} {lines.length === 1 ? "line" : "lines"} · {name}
        </span>
        {wrapped && <span>Wrapped</span>}
      </div>
    )
  }
  function actions(fullscreen = false) {
    const mobileActions = [
      {
        id: "wrap",
        label: wrapped ? "Disable line wrap" : "Enable line wrap",
        onSelect: () => toggleWrap(!wrapped),
      },
      {
        id: "lines",
        label: numbered ? "Hide line numbers" : "Show line numbers",
        onSelect: toggleNumbers,
      },
      {
        id: "copy",
        label: copyLabel,
        icon: <Icon name="copy" size={16} />,
        onSelect: () => {
          void copyToClipboard(commands ?? code)
        },
      },
    ]
    if (!fullscreen)
      mobileActions.push({
        id: "fullscreen",
        label: "Fullscreen code",
        icon: <Icon name="expand" size={16} />,
        onSelect: () => setFullscreenOpen(true),
      })
    if (downloadable) mobileActions.push(downloadAction)
    return (
      <>
        <div className="rc-code-desktop-actions">
          <div
            className="rc-code-view-controls"
            role="group"
            aria-label="Code display"
          >
            <WrapToggle wrapped={wrapped} onWrappedChange={toggleWrap} />
            <ToggleButton
              aria-label="Line numbers"
              size="sm"
              variant="ghost"
              pressed={numbered}
              onClick={toggleNumbers}
            >
              Lines
            </ToggleButton>
          </div>
          <div className="rc-code-utilities">
            <CopyButton value={commands ?? code} label={copyLabel} />
            {!fullscreen && (
              <FullscreenContainer
                title={label}
                open={fullscreenOpen}
                onOpenChange={setFullscreenOpen}
                trigger={
                  <ExpandButton ref={expandTrigger} label="Fullscreen code" />
                }
                onCloseAutoFocus={(event) => {
                  const trigger = expandTrigger.current?.getClientRects().length
                    ? expandTrigger.current
                    : menuTrigger.current
                  if (!trigger) return
                  event.preventDefault()
                  trigger.focus({ preventScroll: true })
                }}
              >
                <Surface variant="raised" className="rc-code">
                  <CodeHeader label={<LanguageLabel>{name}</LanguageLabel>}>
                    {actions(true)}
                  </CodeHeader>
                  {viewport(true)}
                  {footer()}
                </Surface>
              </FullscreenContainer>
            )}
            {downloadable && (
              <DropdownMenu
                trigger={
                  <Button variant="ghost" size="sm" aria-label="Code downloads">
                    <Icon name="more" size={16} />
                  </Button>
                }
                actions={[downloadAction]}
              />
            )}
          </div>
        </div>
        <div className="rc-code-mobile-actions">
          <DropdownMenu
            align="end"
            modal={false}
            trigger={
              <IconButton
                ref={fullscreen ? undefined : menuTrigger}
                variant="secondary"
                label="Code actions"
              >
                <Icon name="more" size={16} />
              </IconButton>
            }
            actions={mobileActions}
          />
        </div>
      </>
    )
  }

  return (
    <Surface
      as="section"
      variant="raised"
      className="rc-code"
      aria-label={label}
    >
      <CodeHeader
        label={
          terminal ? (
            <span className="ui-file-label">
              <Icon name="terminal" size={16} />
              <span className="rc-code-title" title={label}>
                {label}
              </span>
            </span>
          ) : title ? (
            <FileLabel>
              <span className="rc-code-title" title={title}>
                {title}
              </span>
            </FileLabel>
          ) : (
            <LanguageLabel>{name}</LanguageLabel>
          )
        }
      >
        {actions()}
      </CodeHeader>
      {viewport()}
      {long && (
        <div className="rc-code-more">
          <Button
            size="sm"
            variant="ghost"
            aria-expanded={open}
            trailing={<Icon name="chevron" size={16} />}
            onClick={() => setExpanded(!open)}
          >
            {open ? "Show less" : "Show all " + lines.length + " lines"}
          </Button>
        </div>
      )}
      {footer()}
    </Surface>
  )
}

export function CodeGroup({
  examples,
  sync = true,
}: {
  examples: readonly CodeExample[]
  sync?: boolean
}) {
  const { language } = useContentPreferences()
  const [local, setLocal] = useState<string>()
  const values = examples.map((example, index) => ({
    example,
    key: String(index),
    id: findLanguage(example.language)?.id ?? example.language ?? "text",
  }))
  const selected =
    values.find((value) => sync && value.id === language) ??
    values.find((value) => value.key === local) ??
    values[0]
  if (!selected) return null
  return (
    <Tabs
      className="rc-code-group"
      value={selected.key}
      onValueChange={(key) => {
        setLocal(key)
        const candidate = values.find((value) => value.key === key)
        if (sync && candidate) setContentPreferences({ language: candidate.id })
      }}
    >
      <TabsList aria-label="Programming language">
        {values.map(({ key, example }) => (
          <TabsTrigger key={key} value={key}>
            {findLanguage(example.language)?.name ?? example.filename ?? "Text"}
          </TabsTrigger>
        ))}
      </TabsList>
      <TabsContent value={selected.key} key={selected.key}>
        <CodeBlock {...selected.example} />
      </TabsContent>
    </Tabs>
  )
}

export function Terminal({
  code,
  commands,
  shell = "bash",
  title,
}: {
  code: string
  commands?: readonly string[]
  shell?: "bash" | "powershell"
  title?: string
}) {
  return (
    <CodeBlock
      code={code}
      commands={commands?.join("\n")}
      language={shell}
      filename={title}
      terminal
    />
  )
}
