export async function copyText(value: string) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value)
      return
    }
  } catch {
    // Continue with the compatible selection-based fallback.
  }
  const previous = document.activeElement
  const selection = document.getSelection()
  const ranges = selection
    ? Array.from({ length: selection.rangeCount }, (_, index) =>
        selection.getRangeAt(index),
      )
    : []
  const field = document.createElement("textarea")
  field.value = value
  field.readOnly = true
  field.tabIndex = -1
  field.style.position = "fixed"
  field.style.opacity = "0"
  document.body.append(field)
  try {
    field.select()
    if (!document.execCommand("copy")) throw new Error("Clipboard unavailable")
  } finally {
    field.remove()
    if (previous instanceof HTMLElement) previous.focus({ preventScroll: true })
    selection?.removeAllRanges()
    for (const range of ranges) selection?.addRange(range)
  }
}

export function downloadFile(
  content: string | Blob,
  name: string,
  type: string,
) {
  const blob =
    typeof content === "string" ? new Blob([content], { type }) : content
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = Array.from(name, (character) =>
    character === "/" || character === "\\" || character.charCodeAt(0) < 32
      ? "_"
      : character,
  ).join("")
  try {
    document.body.append(link)
    link.click()
  } finally {
    link.remove()
    // Give the browser time to begin the download before releasing the URL.
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
}

export function formatFileSize(bytes: number, locale?: string) {
  const unit =
    bytes >= 1024 * 1024 ? "megabyte" : bytes >= 1024 ? "kilobyte" : "byte"
  const scale =
    unit === "megabyte" ? 1024 * 1024 : unit === "kilobyte" ? 1024 : 1
  return new Intl.NumberFormat(locale, {
    style: "unit",
    unit,
    unitDisplay: "short",
    maximumFractionDigits: 1,
  }).format(bytes / scale)
}

export function csv(
  rows: readonly (readonly (string | number | boolean | null | undefined)[])[],
) {
  return rows
    .map((row) =>
      row
        .map((value) => {
          const text = String(value ?? "")
          return (
            '"' +
            (/^[\s\uFEFF]*[=+@-]|^[\t\r\n]/.test(text) &&
            typeof value === "string"
              ? "'"
              : "") +
            text.replaceAll('"', '""') +
            '"'
          )
        })
        .join(","),
    )
    .join("\r\n")
}
