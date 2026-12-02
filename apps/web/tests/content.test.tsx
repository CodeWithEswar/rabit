// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"

import { MarkdownRenderer } from "@rabit/content/markdown"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, expect, it } from "vitest"
import { CodeBlock } from "../../../packages/content/src/code/code-block"
import { highlightCode } from "../../../packages/content/src/code/highlighter"
import {
  parseFence,
  safeFilename,
} from "../../../packages/content/src/code/metadata"
import { sanitizeDiagramSvg } from "../../../packages/content/src/mermaid/render"
import { validateDiagram } from "../../../packages/content/src/mermaid/security"
import { formatTable } from "../../../packages/content/src/tables/table-data"

afterEach(cleanup)

it("renders GFM, directive callouts, definitions, and stable duplicate headings", () => {
  const markdown = [
    "## Repeat",
    "",
    "## Repeat",
    "",
    "[Jump](#repeat-1)",
    "",
    "- [x] Ready",
    "",
    "| Item | Count |",
    "| --- | ---: |",
    "| Search | 4 |",
    "",
    ":::note",
    "A sorted sequence is required.",
    ":::",
    "",
    ":::definitions",
    "Invariant",
    ": A predicate preserved by the loop.",
    ":::",
    "",
    "Reference[^bounds].",
    "",
    "[^bounds]: Sorted intervals.",
  ].join("\n")
  const { container } = render(
    <MarkdownRenderer source={markdown} idPrefix="example-" />,
  )
  const headings = screen.getAllByRole("heading", { name: /Repeat/ })
  expect(headings[0]).toHaveTextContent(/^Repeat$/)
  expect(headings[0]).toHaveAttribute("id", "example-repeat")
  expect(headings[1]).toHaveAttribute("id", "example-repeat-1")
  expect(screen.getByRole("link", { name: "Jump" })).toHaveAttribute(
    "href",
    "#example-repeat-1",
  )
  expect(screen.getByRole("checkbox")).toBeChecked()
  expect(screen.getByRole("table")).toHaveTextContent("Search")
  expect(screen.getByText("A sorted sequence is required.")).toBeInTheDocument()
  expect(container.querySelector("dt")).toHaveTextContent("Invariant")
  const reference = container.querySelector("a[data-footnote-ref]")
  const target = reference?.getAttribute("href")?.slice(1)
  expect(target && document.getElementById(target)).toHaveTextContent(
    "Sorted intervals.",
  )
})

it("treats HTML and non-Markdown expressions as inert text and drops unsafe URLs", () => {
  const source = [
    "# Safe preview",
    "",
    "export const value = 42",
    "",
    "{1 + 2}",
    "",
    '<Component data-test="unsafe" />',
    "",
    '<img src="https://example.invalid/pixel" />',
    "",
    "[Unsafe link](javascript:alert%281%29) [Safe link](https://example.org)",
    "",
    "![Outside image](https://example.invalid/pixel.png)",
    "",
    "![Rabit](/assets/rabit/landing/documentation.svg)",
  ].join("\n")
  const { container } = render(<MarkdownRenderer source={source} />)
  expect(screen.getByText("export const value = 42")).toBeInTheDocument()
  expect(screen.getByText("{1 + 2}")).toBeInTheDocument()
  expect(
    container.querySelector("component,[data-test],script,iframe"),
  ).toBeNull()
  expect(
    screen.queryByRole("link", { name: "Unsafe link" }),
  ).not.toBeInTheDocument()
  expect(screen.getByRole("link", { name: "Safe link" })).toHaveAttribute(
    "rel",
    "noopener noreferrer nofollow ugc",
  )
  expect(
    screen.queryByRole("img", { name: "Outside image" }),
  ).not.toBeInTheDocument()
  expect(screen.getByRole("img", { name: "Rabit" })).toHaveAttribute(
    "src",
    "/assets/rabit/landing/documentation.svg",
  )
})

it("keeps accessible math without enabling trusted KaTeX commands", () => {
  const { container } = render(
    <MarkdownRenderer
      source={"Inline $x^2$ and $\\frac{1}{n}$.\n\n$$\n\\sum_{k=0}^4 k\n$$"}
    />,
  )
  expect(container.querySelectorAll(".katex math")).toHaveLength(3)
  expect(container.querySelector(".katex-display")).toBeInTheDocument()
})

it("validates fence metadata and uses Shiki with both themes and a plain fallback", async () => {
  const metadata = parseFence(
    'filename="search example.ts" start=8 {8,10-12} added=9 focus=10 wrap numbers=false',
  )
  expect(metadata.filename).toBe("search example.ts")
  expect(metadata.start).toBe(8)
  expect([...metadata.highlight]).toEqual([8, 10, 11, 12])
  expect([...metadata.added]).toEqual([9])
  expect(metadata.numbers).toBe(false)
  expect(safeFilename("../unsafe", "example.txt")).toBe("example.txt")
  expect(safeFilename("NUL.txt", "example.txt")).toBe("example.txt")
  const code = "const result = 42"
  const lines = await highlightCode(code, "ts")
  expect(lines?.[0]?.map((token) => token.text).join("")).toBe(code)
  expect(
    lines?.[0]?.some(
      (token) => token.dark && token.light && token.dark !== token.light,
    ),
  ).toBe(true)
  expect(await highlightCode(code, "made-up-language")).toBeUndefined()
})

it("restricts unsafe diagrams and strips executable and external SVG content", async () => {
  expect(validateDiagram("flowchart LR\nA --> B", true)).toBeUndefined()
  expect(validateDiagram("gantt\nA: task, 2014-01-01, 1d", true)).toMatch(
    /flowchart/,
  )
  expect(validateDiagram("flowchart LR\nclick A example", true)).toMatch(
    /disabled/,
  )
  expect(validateDiagram("flowchart LR\n" + "x".repeat(4100), true)).toMatch(
    /smaller/,
  )
  const { svg, width } = await sanitizeDiagramSvg(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 80" onload="ignored"><style>@import "https://example.invalid"</style><foreignObject/><image href="https://example.invalid/pixel"/><rect width="50" height="30" fill="url(https://example.invalid/paint)"/><text x="1" y="2">Safe</text></svg>',
  )
  expect(width).toBe(120)
  expect(svg).toContain("Safe")
  expect(svg).not.toMatch(
    /onload|foreignObject|https:\/\/example.invalid|<image|@import/,
  )
  const themed = await sanitizeDiagramSvg(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 80"><style>.node{fill:#fff} @keyframes dash {to {stroke-dashoffset:0}}</style><rect class="node" width="50" height="30"/></svg>',
  )
  expect(themed.svg).toContain(".node{fill:#fff}")
})

it("quotes CSV values and neutralizes spreadsheet formulas", () => {
  const columns = [
    { key: "label", label: "Algorithm" },
    { key: "size", label: "Size", numeric: true },
  ]
  const rows = [{ label: ' =SUM(1,2)\n"a"|pipe', size: -1 }]
  const csv = formatTable(columns, rows, "csv")
  expect(csv).toContain('"\' =SUM(1,2)\n""a""|pipe","-1"')
  expect(formatTable(columns, rows, "markdown")).toContain("\\|pipe")
})

it("renders centered expand/collapse toggle with arrow icon on long code blocks", () => {
  const code = Array.from(
    { length: 19 },
    (_, index) => `x_${index} = ${index}`,
  ).join("\n")
  const { container } = render(
    <CodeBlock code={code} language="python" meta="collapse" />,
  )

  const toggle = screen.getByRole("button", { name: "Show all 19 lines" })
  expect(toggle).toHaveAttribute("aria-expanded", "false")
  expect(toggle.closest(".rc-code-more")).toBeTruthy()
  expect(toggle.querySelector("svg")).toBeTruthy()

  fireEvent.click(toggle)
  const collapse = screen.getByRole("button", { name: "Show less" })
  expect(collapse).toHaveAttribute("aria-expanded", "true")
  expect(container.querySelector(".rc-code-more > button svg")).toBeTruthy()
})
