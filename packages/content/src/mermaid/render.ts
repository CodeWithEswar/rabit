import { mermaidOptions, type DiagramTheme } from "./config"
import { requestRestrictedSvg } from "./restricted"
import { safeSvgPaint, validateDiagram } from "./security"

type DiagramAsset = { svg: string; width: number; height: number }
let queue: Promise<void> = Promise.resolve()
let serial = 0

export async function sanitizeDiagramSvg(svg: string): Promise<DiagramAsset> {
  if (svg.length > 800_000)
    throw new Error("The rendered diagram is too large.")
  const { default: purifier } = await import("dompurify")
  const clean = purifier.sanitize(svg, {
    USE_PROFILES: { svg: true, svgFilters: true },
    ADD_TAGS: ["style"],
    FORBID_TAGS: [
      "foreignObject",
      "a",
      "image",
      "script",
      "iframe",
      "animate",
      "animateMotion",
      "animateTransform",
      "set",
    ],
    FORBID_ATTR: ["href", "xlink:href", "src", "srcset", "xml:base"],
    RETURN_DOM_FRAGMENT: true,
  })
  const root = clean.querySelector("svg")
  if (!root) throw new Error("No compatible diagram was generated.")
  for (const element of [root, ...root.querySelectorAll("*")]) {
    if (
      element.tagName.toLowerCase() === "style" &&
      !safeSvgPaint(element.textContent ?? "")
    )
      element.remove()
    for (const attribute of Array.from(element.attributes)) {
      if (/^on/i.test(attribute.name) || !safeSvgPaint(attribute.value))
        element.removeAttribute(attribute.name)
    }
  }
  const [, , width = 0, height = 0] = (root.getAttribute("viewBox") ?? "")
    .split(/[\s,]+/)
    .map(Number)
  if (
    !Number.isFinite(width + height) ||
    width <= 0 ||
    height <= 0 ||
    width > 20_000 ||
    height > 20_000
  ) {
    throw new Error("The diagram dimensions are unsupported.")
  }
  root.setAttribute("xmlns", "http://www.w3.org/2000/svg")
  root.setAttribute("width", String(width))
  root.setAttribute("height", String(height))
  return { svg: new XMLSerializer().serializeToString(root), width, height }
}

export function renderLocalDiagram(
  source: string,
  dark: boolean,
  restricted: boolean,
  signal: AbortSignal,
  palette: DiagramTheme = {},
) {
  const validation = validateDiagram(source, restricted)
  if (validation) return Promise.reject(new Error(validation))
  const run = queue.then(async () => {
    signal.throwIfAborted()
    const { default: mermaid } = await import("mermaid")
    signal.throwIfAborted()
    mermaid.initialize(mermaidOptions(dark, restricted, palette))
    const id = "rabit-diagram-" + ++serial
    const { svg } = await mermaid.render(id, source)
    signal.throwIfAborted()
    return await sanitizeDiagramSvg(svg)
  })
  queue = run.then(
    () => undefined,
    () => undefined,
  )
  return run
}

export async function renderDiagram(
  source: string,
  dark: boolean,
  restricted: boolean,
  signal: AbortSignal,
  palette: DiagramTheme = {},
) {
  if (!restricted)
    return renderLocalDiagram(source, dark, false, signal, palette)
  const validation = validateDiagram(source, true)
  if (validation) throw new Error(validation)
  const svg = await requestRestrictedSvg(source, dark, signal, palette)
  signal.throwIfAborted()
  return sanitizeDiagramSvg(svg)
}
