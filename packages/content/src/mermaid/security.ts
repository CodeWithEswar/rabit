export const maxDiagramLength = 12_000
export const maxRestrictedDiagramLength = 4_000

const diagrams = [
  [/^(?:flowchart|graph)\b/i, "Flowchart"],
  [/^sequenceDiagram\b/i, "Sequence"],
  [/^classDiagram\b/i, "Class diagram"],
  [/^erDiagram\b/i, "Entity relationship"],
  [/^stateDiagram(?:-v2)?\b/i, "State diagram"],
  [/^architecture-beta\b/i, "Architecture"],
  [/^gitGraph\b/i, "Git graph"],
  [/^gantt\b/i, "Gantt"],
  [/^journey\b/i, "User journey"],
  [/^mindmap\b/i, "Mind map"],
  [/^timeline\b/i, "Timeline"],
  [/^pie\b/i, "Pie chart"],
  [/^block(?:-beta)?\b/i, "Block diagram"],
] as const

export function diagramType(source: string) {
  const first =
    source
      .split(/\r?\n/)
      .find((line) => line.trim() && !line.trimStart().startsWith("%%"))
      ?.trim() ?? ""
  return diagrams.find(([pattern]) => pattern.test(first))?.[1]
}

export function validateDiagram(source: string, restricted: boolean) {
  const limit = restricted ? maxRestrictedDiagramLength : maxDiagramLength
  if (
    !source.trim() ||
    source.length > limit ||
    source.split(/[\n;]/).length > (restricted ? 80 : 220)
  ) {
    return "Use a smaller diagram with fewer statements."
  }
  if (
    // Reject invisible controls before passing source to Mermaid.
    // eslint-disable-next-line no-control-regex
    /^\s*---|%%\s*\{|<\s*\/?[a-z]|\b(?:https?|data|javascript|file)\s*:|\burl\s*\(|[\u0000-\u0008\u000b\u000c\u000e-\u001f]/i.test(
      source,
    ) ||
    /(?:^|[\n;])\s*(?:click|style|classDef|linkStyle|links?|callback)\b|@\{|\b(?:img|icon)\s*:/i.test(
      source,
    )
  ) {
    return "Diagram configuration, links, HTML, and external resources are disabled."
  }
  const type = diagramType(source)
  if (
    !type ||
    (restricted &&
      !diagrams.slice(0, 5).some(([, allowed]) => allowed === type))
  ) {
    return restricted
      ? "Use a flowchart, sequence, class, ER, or state diagram."
      : "This diagram type is unsupported."
  }
}

export function safeSvgPaint(value: string) {
  if (
    /@(?:import|font-face|namespace)\b|\\|(?:expression|image-set)\s*\(|javascript|data\s*:/i.test(
      value,
    )
  )
    return false
  return !/url\s*\(/i.test(
    value.replace(/url\(\s*(["']?)#[\w:.-]+\1\s*\)/gi, ""),
  )
}
