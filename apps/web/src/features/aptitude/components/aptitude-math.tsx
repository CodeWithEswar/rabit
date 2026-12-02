"use client"

import katex from "katex"
import { useMemo } from "react"

export function KatexMath({
  latex,
  display = false,
  className,
}: {
  latex: string
  display?: boolean
  className?: string
}) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(latex, {
        displayMode: display,
        throwOnError: false,
        trust: false,
        strict: "ignore",
      })
    } catch {
      return ""
    }
  }, [latex, display])

  if (!html) {
    return (
      <code className={className} style={{ fontFamily: "var(--font-mono)" }}>
        {latex}
      </code>
    )
  }

  return (
    <span
      className={display ? `rabit-apt-math-box ${className ?? ""}` : className}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}
