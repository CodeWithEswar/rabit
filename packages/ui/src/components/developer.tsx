"use client"

import {
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react"
import { Icon } from "../icons/icon"
import { cn } from "../lib/utils"
import { ScrollArea } from "./layout"
import { Dialog } from "./overlays"
import { IconButton, ToggleButton } from "./primitives"
import { toast } from "./toast"
import { Tooltip } from "./tooltip"

export function Kbd({ className, ...props }: ComponentProps<"kbd">) {
  return <kbd {...props} className={cn("ui-kbd", className)} />
}
export function InlineCode({ className, ...props }: ComponentProps<"code">) {
  return <code {...props} className={cn("ui-inline-code", className)} />
}

export async function copyToClipboard(value: string) {
  try {
    await navigator.clipboard.writeText(value)
    toast.success("Copied to clipboard")
    return true
  } catch {
    toast.error("Clipboard unavailable", {
      description: "Select and copy the text manually.",
    })
    return false
  }
}

export function CopyButton({
  value,
  label = "Copy code",
}: {
  value: string
  label?: string
}) {
  const [copied, setCopied] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  return (
    <IconButton
      label={copied ? "Copied" : label}
      tooltip={{
        label: copied ? "Copied" : label,
        description: copied ? undefined : "Copy content to clipboard",
        side: "top",
      }}
      onClick={async () => {
        if (await copyToClipboard(value)) {
          setCopied(true)
          clearTimeout(timer.current)
          timer.current = setTimeout(() => setCopied(false), 1400)
        }
      }}
    >
      <Icon name={copied ? "check" : "copy"} size={16} />
    </IconButton>
  )
}

export function FileLabel({ children }: { children: ReactNode }) {
  return (
    <span className="ui-file-label">
      <Icon name="code" size={16} />
      {children}
    </span>
  )
}
export function LanguageLabel({ children }: { children: ReactNode }) {
  return <span className="ui-language-label">{children}</span>
}

export function CodeHeader({
  label,
  children,
  className,
}: {
  label: ReactNode
  children?: ReactNode
  className?: string
}) {
  return (
    <div className={cn("ui-code-header", className)}>
      <div>{label}</div>
      {children && <div>{children}</div>}
    </div>
  )
}

export function OverflowContainer({
  label,
  className,
  ...props
}: ComponentProps<typeof ScrollArea>) {
  return (
    <ScrollArea
      {...props}
      label={label}
      className={cn("ui-technical-overflow", className)}
    />
  )
}

export function WrapToggle({
  wrapped,
  onWrappedChange,
}: {
  wrapped: boolean
  onWrappedChange: (wrapped: boolean) => void
}) {
  return (
    <Tooltip
      label={wrapped ? "Disable word wrap" : "Enable word wrap"}
      side="top"
    >
      <ToggleButton
        size="sm"
        variant="ghost"
        pressed={wrapped}
        onClick={() => onWrappedChange(!wrapped)}
        leading={<Icon name="wrap-text" size={16} />}
      >
        Wrap
      </ToggleButton>
    </Tooltip>
  )
}

export function ExpandButton({
  label = "Expand preview",
  ...props
}: Omit<ComponentProps<typeof IconButton>, "children" | "label"> & {
  label?: string
}) {
  return (
    <IconButton
      {...props}
      label={label}
      tooltip={{ label, description: "Open in fullscreen dialog", side: "top" }}
    >
      <Icon name="expand" size={16} />
    </IconButton>
  )
}

export function FullscreenContainer(
  props: Omit<ComponentProps<typeof Dialog>, "className" | "title"> & {
    title: string
  },
) {
  return <Dialog {...props} className="ui-fullscreen" />
}

export function CodeContainer({
  code,
  filename,
  language,
  defaultWrapped = false,
  tools = true,
  className,
}: {
  code: string
  filename?: string
  language?: string
  defaultWrapped?: boolean
  tools?: boolean
  className?: string
}) {
  const [wrapped, setWrapped] = useState(defaultWrapped)
  const label = filename ?? language ?? "Code"
  const content = (
    <OverflowContainer label={label}>
      <pre data-wrapped={wrapped || undefined}>
        <code>{code}</code>
      </pre>
    </OverflowContainer>
  )
  return (
    <div className={cn("ui-code", className)}>
      <CodeHeader
        label={
          filename ? (
            <FileLabel>{filename}</FileLabel>
          ) : (
            <LanguageLabel>{label}</LanguageLabel>
          )
        }
      >
        {tools && (
          <>
            <WrapToggle wrapped={wrapped} onWrappedChange={setWrapped} />
            <CopyButton value={code} />
            <FullscreenContainer title={label} trigger={<ExpandButton />}>
              {content}
            </FullscreenContainer>
          </>
        )}
      </CodeHeader>
      {content}
    </div>
  )
}

export function TerminalContainer({
  output,
  directory = "~/rabit",
  tools = true,
}: {
  output: string
  directory?: string
  tools?: boolean
}) {
  return (
    <div className="ui-code">
      <CodeHeader
        label={
          <span className="ui-file-label">
            <Icon name="terminal" size={16} />
            {directory}
          </span>
        }
      >
        {tools && <CopyButton value={output} label="Copy terminal output" />}
      </CodeHeader>
      <OverflowContainer label="Terminal output">
        <pre>
          <code>{output}</code>
        </pre>
      </OverflowContainer>
    </div>
  )
}

export function TechnicalMetadata({
  entries,
}: {
  entries: readonly { label: string; value: ReactNode }[]
}) {
  return (
    <dl className="ui-technical-metadata">
      {entries.map(({ label, value }) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  )
}

export function ComplexityLabel({
  value,
  label = "Time complexity",
}: {
  value: string
  label?: string
}) {
  return (
    <span className="ui-complexity" aria-label={`${label}: ${value}`}>
      <span aria-hidden="true">{label}</span>
      <InlineCode>{value}</InlineCode>
    </span>
  )
}
