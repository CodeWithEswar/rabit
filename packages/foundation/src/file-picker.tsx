"use client"

import { Button } from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import { useEffect, useRef, useState, type ReactNode } from "react"
import { formatFileSize } from "./browser"
import { fileKey, selectFiles, type FileRules } from "./files"

export function FilePicker({
  rules,
  files = [],
  onSelect,
  label = "Choose files",
  description,
  leading,
  disabled,
  showFiles = true,
}: {
  rules: FileRules
  files?: readonly File[]
  onSelect: (files: File[]) => void
  label?: string
  description?: ReactNode
  leading?: ReactNode
  disabled?: boolean
  showFiles?: boolean
}) {
  const input = useRef<HTMLInputElement>(null)
  const request = useRef<AbortController>(null)
  const [errors, setErrors] = useState<string[]>([])
  const [pending, setPending] = useState(false)
  useEffect(() => () => request.current?.abort(), [])

  async function choose(next: File[]) {
    if (disabled || !next.length) return
    request.current?.abort()
    const controller = new AbortController()
    request.current = controller
    setPending(true)
    setErrors([])
    try {
      const result = await selectFiles(next, rules, files, controller.signal)
      if (controller.signal.aborted) return
      setErrors(result.errors)
      if (result.accepted.length) onSelect([...files, ...result.accepted])
    } catch {
      if (!controller.signal.aborted)
        setErrors(["The selected files could not be checked."])
    } finally {
      if (!controller.signal.aborted) setPending(false)
    }
  }

  return (
    <div
      className="foundation-file-picker"
      onDragOver={(event) => {
        if (!event.dataTransfer.types.includes("Files")) return
        event.preventDefault()
        event.dataTransfer.dropEffect = disabled ? "none" : "copy"
      }}
      onDrop={(event) => {
        if (!event.dataTransfer.files.length) return
        event.preventDefault()
        void choose(Array.from(event.dataTransfer.files))
      }}
    >
      <input
        ref={input}
        hidden
        aria-label={label}
        type="file"
        multiple={rules.maxFiles > 1}
        accept={rules.extensions.join(",")}
        onChange={(event) => {
          const next = Array.from(event.currentTarget.files ?? [])
          event.currentTarget.value = ""
          void choose(next)
        }}
      />
      <Button
        variant="secondary"
        fullWidth
        disabled={disabled}
        aria-busy={pending || undefined}
        className="foundation-file-trigger"
        onClick={() => input.current?.click()}
        leading={leading ?? <Icon name="upload" size={18} />}
      >
        <span>
          <strong>{label}</strong>
          {description && <small>{description}</small>}
        </span>
      </Button>
      {pending && (
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            request.current?.abort()
            setPending(false)
          }}
        >
          Cancel file check
        </Button>
      )}
      {!!errors.length && (
        <ul className="foundation-field-error" role="alert">
          {errors.map((error, index) => (
            <li key={index}>{error}</li>
          ))}
        </ul>
      )}
      {showFiles && !!files.length && (
        <ul className="foundation-file-list">
          {files.map((file) => (
            <li key={fileKey(file)}>
              <span>
                <strong>{file.name}</strong>
                <small>{formatFileSize(file.size)}</small>
              </span>
              <Button
                variant="ghost"
                size="sm"
                disabled={pending || disabled}
                aria-label={"Remove " + file.name}
                onClick={() =>
                  onSelect(
                    files.filter((item) => fileKey(item) !== fileKey(file)),
                  )
                }
              >
                Remove
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
