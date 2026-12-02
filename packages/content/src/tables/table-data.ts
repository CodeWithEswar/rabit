export type CellValue = string | number
export type Column = {
  key: string
  label: string
  numeric?: boolean
  sort?: "text" | "number"
  compare?: (left: CellValue, right: CellValue) => number
}
export type Row = Readonly<Record<string, CellValue>>

function csvCell(value: CellValue) {
  const text = String(value)
  const guarded =
    // Spreadsheet parsers can remove leading ASCII whitespace and controls.
    // eslint-disable-next-line no-control-regex
    typeof value === "string" && /^[\u0000-\u0020]*[=+\-@\t\r\n]/.test(text)
      ? "'" + text
      : text
  return '"' + guarded.replaceAll('"', '""') + '"'
}

function markdownCell(value: CellValue) {
  return String(value)
    .replace(/\\/g, "\\\\")
    .replace(/\|/g, "\\|")
    .replace(/[\r\n]+/g, " ")
    .replace(/[<>]/g, (char) => (char === "<" ? "&lt;" : "&gt;"))
}

export function formatTable(
  columns: readonly Column[],
  rows: readonly Row[],
  format: "csv" | "markdown",
) {
  const cells = [
    columns.map((column) => column.label),
    ...rows.map((row) => columns.map((column) => row[column.key] ?? "")),
  ]
  if (format === "csv")
    return cells.map((row) => row.map(csvCell).join(",")).join("\r\n")
  const line = (row: readonly CellValue[]) =>
    "| " + row.map(markdownCell).join(" | ") + " |"
  return [
    line(cells[0] ?? []),
    line(columns.map((column) => (column.numeric ? "---:" : "---"))),
    ...cells.slice(1).map(line),
  ].join("\n")
}
