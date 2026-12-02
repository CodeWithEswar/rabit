export const sortedValues = [3, 7, 11, 18, 24, 31, 42, 58, 73] as const

type SearchFrame = {
  left: number
  right: number
  middle: number | null
  comparisons: number
  outcome: "ready" | "higher" | "lower" | "found" | "missing"
}

export function binarySearchFrames(values: readonly number[], target: number) {
  let left = 0
  let right = values.length - 1
  let comparisons = 0
  const frames: SearchFrame[] = [
    { left, right, middle: null, comparisons, outcome: "ready" },
  ]
  while (left <= right) {
    const middle = left + Math.floor((right - left) / 2)
    const value = values[middle]!
    const outcome =
      value === target ? "found" : value < target ? "higher" : "lower"
    frames.push({ left, right, middle, comparisons: ++comparisons, outcome })
    if (outcome === "found") return frames
    if (outcome === "higher") left = middle + 1
    else right = middle - 1
  }
  frames.push({ left, right, middle: null, comparisons, outcome: "missing" })
  return frames
}

export const requestNodes = {
  client: {
    title: "Client",
    detail: "Requests a published article using its public URL.",
  },
  gateway: {
    title: "API gateway",
    detail: "Routes the request to the article service.",
  },
  service: {
    title: "Article service",
    detail:
      "Checks the cache before reading the database and returns the article.",
  },
  cache: {
    title: "Cache",
    detail:
      "Returns the article immediately on a hit. A miss requires a database lookup.",
  },
  database: {
    title: "Database",
    detail:
      "Loads the published article. The service can cache the result for the next reader.",
  },
  queue: {
    title: "Background queue",
    detail: "Accepts a background job while the service returns the article.",
  },
} as const

export type RequestNode = keyof typeof requestNodes

export function requestFlow(cacheHit: boolean): RequestNode[] {
  return [
    "client",
    "gateway",
    "service",
    "cache",
    ...(cacheHit ? [] : (["database"] as const)),
    "service",
    "queue",
  ]
}
