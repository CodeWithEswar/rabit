import { CodeBlock, MarkdownRenderer } from "@rabit/content"
import { ScrollbarPlayground } from "./playground"
import "@rabit/content/styles.css"
import "./playground.css"

const chapters = [
  [
    "Native scrolling",
    "The thumb reflects the browser’s current scroll position. Try the wheel, arrow keys, and Page Down.",
  ],
  [
    "Pointer capture",
    "Drag the thumb across the track. Pointer capture keeps the drag active if the pointer leaves the control.",
  ],
  [
    "Reading markers",
    "Use the marker links to reach other headings. Each marker is placed at its actual anchor offset.",
  ],
  [
    "Content changes",
    "Add a section to the sample and notice how the thumb gets shorter when the content grows.",
  ],
  [
    "Reduced motion",
    "Enable reduced motion to see the static mascot pose and immediate thumb updates.",
  ],
  [
    "Native fallback",
    "Coarse pointers and forced-colors mode keep the browser’s scrollbar.",
  ],
] as const

export function ScrollbarWorkspace() {
  const source = chapters
    .map(
      ([heading, text]) =>
        `## ${heading}\n\n${text}\n\n> This sample uses the same scrollbar controller as the public site.`,
    )
    .join("\n\n")
  return (
    <ScrollbarPlayground
      article={<MarkdownRenderer source={source} idPrefix="scroll-demo-" />}
      code={
        <CodeBlock
          filename="scroll-metrics.ts"
          language="typescript"
          code={
            "const progress = Math.min(1, Math.max(0, (scrollTop - contentOffset) / Math.max(1, scrollHeight - clientHeight)))\nconst handleDistance = progress * (trackLength - thumbLength)"
          }
        />
      }
    />
  )
}
