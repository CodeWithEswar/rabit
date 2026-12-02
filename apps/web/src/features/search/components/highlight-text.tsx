"use client"

import { extractHighlightSegments } from "@/features/search/engine"

/**
 * Safely renders matched query terms using plain React text nodes and <mark>
 * elements—never injects raw HTML strings.
 */
export function HighlightText({
  text,
  query,
  maxLength,
}: {
  text: string
  query: string
  maxLength?: number
}) {
  const segments = extractHighlightSegments(text, query, maxLength)

  return (
    <>
      {segments.map((segment, index) =>
        segment.match ? (
          <mark key={index} className="rabit-cmd-mark">
            {segment.text}
          </mark>
        ) : (
          <span key={index}>{segment.text}</span>
        ),
      )}
    </>
  )
}
