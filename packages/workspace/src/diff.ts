export interface DiffLine {
  kind: "context" | "added" | "removed"
  lineNumberBefore: number | null
  lineNumberAfter: number | null
  text: string
}

export interface LineDiffSummary {
  lines: DiffLine[]
  addedCount: number
  removedCount: number
}

/** Deterministic Myers-style LCS line diff bounded cleanly for Markdown notes. */
export function computeLineDiff(before: string, after: string): LineDiffSummary {
  const a = before.replace(/\r\n/g, "\n").split("\n")
  const b = after.replace(/\r\n/g, "\n").split("\n")

  // Bound DP table on extremely large files by falling back to prefix/suffix trim.
  let start = 0
  while (start < a.length && start < b.length && a[start] === b[start]) {
    start += 1
  }
  let endA = a.length - 1
  let endB = b.length - 1
  while (endA >= start && endB >= start && a[endA] === b[endB]) {
    endA -= 1
    endB -= 1
  }

  const lines: DiffLine[] = []
  let addedCount = 0
  let removedCount = 0

  for (let i = 0; i < start; i++) {
    lines.push({
      kind: "context",
      lineNumberBefore: i + 1,
      lineNumberAfter: i + 1,
      text: a[i] ?? "",
    })
  }

  const sliceA = a.slice(start, endA + 1)
  const sliceB = b.slice(start, endB + 1)

  if (sliceA.length * sliceB.length > 40_000) {
    for (let i = 0; i < sliceA.length; i++) {
      removedCount += 1
      lines.push({
        kind: "removed",
        lineNumberBefore: start + i + 1,
        lineNumberAfter: null,
        text: sliceA[i] ?? "",
      })
    }
    for (let j = 0; j < sliceB.length; j++) {
      addedCount += 1
      lines.push({
        kind: "added",
        lineNumberBefore: null,
        lineNumberAfter: start + j + 1,
        text: sliceB[j] ?? "",
      })
    }
  } else {
    const m = sliceA.length
    const n = sliceB.length
    const dp: number[][] = Array.from({ length: m + 1 }, () =>
      new Array<number>(n + 1).fill(0),
    )

    for (let i = m - 1; i >= 0; i--) {
      for (let j = n - 1; j >= 0; j--) {
        dp[i]![j] =
          sliceA[i] === sliceB[j]
            ? (dp[i + 1]?.[j + 1] ?? 0) + 1
            : Math.max(dp[i + 1]?.[j] ?? 0, dp[i]?.[j + 1] ?? 0)
      }
    }

    let i = 0
    let j = 0
    while (i < m || j < n) {
      if (i < m && j < n && sliceA[i] === sliceB[j]) {
        lines.push({
          kind: "context",
          lineNumberBefore: start + i + 1,
          lineNumberAfter: start + j + 1,
          text: sliceA[i] ?? "",
        })
        i += 1
        j += 1
      } else if (
        j < n &&
        (i === m || (dp[i]?.[j + 1] ?? 0) >= (dp[i + 1]?.[j] ?? 0))
      ) {
        addedCount += 1
        lines.push({
          kind: "added",
          lineNumberBefore: null,
          lineNumberAfter: start + j + 1,
          text: sliceB[j] ?? "",
        })
        j += 1
      } else if (i < m) {
        removedCount += 1
        lines.push({
          kind: "removed",
          lineNumberBefore: start + i + 1,
          lineNumberAfter: null,
          text: sliceA[i] ?? "",
        })
        i += 1
      }
    }
  }

  for (let k = endA + 1; k < a.length; k++) {
    const offset = k - (endA + 1)
    lines.push({
      kind: "context",
      lineNumberBefore: k + 1,
      lineNumberAfter: endB + 1 + offset + 1,
      text: a[k] ?? "",
    })
  }

  return { lines, addedCount, removedCount }
}
