export type CodeMetadata = {
  filename?: string
  start: number
  numbers?: boolean
  wrap?: boolean
  collapsed?: boolean
  highlight: Set<number>
  added: Set<number>
  removed: Set<number>
  focus: Set<number>
}

export function safeFilename(value: string | undefined, fallback: string) {
  if (!value || value.length > 96 || /[^\p{L}\p{N}._ ()+-]/u.test(value))
    return fallback
  const name = value.trim()
  return !name ||
    /^[.]+$/.test(name) ||
    /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(name)
    ? fallback
    : name
}

export function safeDisplayFilename(
  value: string | undefined,
  fallback: string,
) {
  if (
    !value ||
    value.length > 96 ||
    value.includes("..") ||
    /[^\p{L}\p{N}._ ()+/-]/u.test(value)
  ) {
    return fallback
  }
  const normalized = value.trim().replace(/^\/+|\/+$/g, "")
  if (!normalized || /^[.]+$/.test(normalized)) {
    return fallback
  }
  const base = normalized.split("/").pop() ?? normalized
  return /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(base)
    ? fallback
    : normalized
}

function ranges(value: string) {
  const lines = new Set<number>()
  for (const part of value.split(",").slice(0, 100)) {
    const match = /^(\d{1,5})(?:-(\d{1,5}))?$/.exec(part.trim())
    if (!match) continue
    const first = Number(match[1])
    const last = Math.min(Number(match[2] ?? first), first + 250)
    for (let line = Math.max(first, 1); line <= last; line++) lines.add(line)
  }
  return lines
}

export function parseFence(input = ""): CodeMetadata {
  const result: CodeMetadata = {
    start: 1,
    highlight: new Set(),
    added: new Set(),
    removed: new Set(),
    focus: new Set(),
  }
  for (const match of input
    .slice(0, 500)
    .matchAll(
      /(?:^|\s)(?:(\{[\d, -]+\})|([\w-]+)(?:=(?:"([^"]*)"|'([^']*)'|([^\s]+)))?)/g,
    )) {
    const [, range, key, quoted, single, bare] = match
    const value = quoted ?? single ?? bare ?? ""
    if (range) result.highlight = ranges(range.slice(1, -1))
    if ((key === "title" || key === "filename") && value)
      result.filename = safeFilename(value, "") || undefined
    if (key === "start" && /^\d{1,5}$/.test(value))
      result.start = Math.max(1, Number(value))
    if (key === "showLineNumbers" || key === "numbers")
      result.numbers = value !== "false"
    if (key === "wrap") result.wrap = value !== "false"
    if (key === "collapsed") result.collapsed = value !== "false"
    if (
      key === "highlight" ||
      key === "added" ||
      key === "removed" ||
      key === "focus"
    )
      result[key] = ranges(value.replace(/^\{|\}$/g, ""))
  }
  return result
}
