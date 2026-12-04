import type { SourceCodeDefinition } from "../../../core/contracts"

const TS_LOCATIONS = {
  "kadane.initialize": { startLine: 2, endLine: 7 },
  "kadane.read": { startLine: 9, endLine: 10 },
  "kadane.calculate-extension": { startLine: 10, endLine: 10 },
  "kadane.compare-transition": { startLine: 11, endLine: 11 },
  "kadane.restart": { startLine: 12, endLine: 14 },
  "kadane.extend": { startLine: 15, endLine: 16 },
  "kadane.compare-best": { startLine: 18, endLine: 18 },
  "kadane.update-best": { startLine: 19, endLine: 21 },
  "kadane.return": { startLine: 24, endLine: 24 },
  "dp.write-value": { startLine: 30, endLine: 36 },
  "dp.write-start": { startLine: 33, endLine: 36 },
  "circular.update-total": { startLine: 48, endLine: 49 },
  "circular.maximum-transition": { startLine: 50, endLine: 52 },
  "circular.minimum-transition": { startLine: 53, endLine: 55 },
  "circular.validate-complement": { startLine: 57, endLine: 57 },
  "circular.calculate-complement": { startLine: 58, endLine: 58 },
  "circular.select-result": { startLine: 59, endLine: 59 },
} as const

export const kadaneSourceCode: readonly SourceCodeDefinition[] = [
  {
    language: "typescript",
    version: 1,
    executionSupport: "canonical",
    source: `export function maximumSubarray(a: readonly number[]) {
  if (a.length === 0) return null;
  let current = a[0]!;
  let currentStart = 0;
  let best = current;
  let bestStart = 0;
  let bestEnd = 1;
  for (let i = 1; i < a.length; i++) {
    const value = a[i]!;
    const extended = current + value;
    if (value > extended) {
      current = value;
      currentStart = i;
    } else {
      current = extended;
    }
    if (current > best) {
      best = current;
      bestStart = currentStart;
      bestEnd = i + 1;
    }
  }
  return { sum: best, start: bestStart, endExclusive: bestEnd, length: bestEnd - bestStart };
}

export function kadaneDpTable(a: readonly number[]) {
  if (a.length === 0) return null;
  const dp = new Array<number>(a.length);
  const starts = new Array<number>(a.length);
  dp[0] = a[0]!; starts[0] = 0;
  let best = dp[0]!, bestStart = 0, bestEnd = 1;
  for (let i = 1; i < a.length; i++) {
    const ext = dp[i - 1]! + a[i]!;
    if (a[i]! > ext) { dp[i] = a[i]!; starts[i] = i; }
    else { dp[i] = ext; starts[i] = starts[i - 1]!; }
    if (dp[i]! > best) { best = dp[i]!; bestStart = starts[i]!; bestEnd = i + 1; }
  }
  return { sum: best, start: bestStart, endExclusive: bestEnd };
}

export function maxCircularSubarray(a: readonly number[]): number | null {
  if (a.length === 0) return null;
  let total = a[0]!, curMax = a[0]!, bestMax = a[0]!;
  let curMin = a[0]!, bestMin = a[0]!, minLen = 1, curMinLen = 1;
  for (let i = 1; i < a.length; i++) {
    const v = a[i]!;
    total += v;
    if (v > curMax + v) curMax = v; else curMax += v;
    if (curMax > bestMax) bestMax = curMax;
    if (v < curMin + v) { curMin = v; curMinLen = 1; } else { curMin += v; curMinLen++; }
    if (curMin < bestMin) { bestMin = curMin; minLen = curMinLen; }
  }
  if (minLen === a.length) return bestMax;
  const complement = total - bestMin;
  return complement > bestMax ? complement : bestMax;
}`,
    locations: TS_LOCATIONS,
  },
  {
    language: "pseudocode",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `algorithm KadaneMaximum(A[0..n-1]):
  if n = 0 then return null
  current <- A[0]; currentStart <- 0
  best <- current; bestStart <- 0; bestEnd <- 1
  for i <- 1 to n - 1:
    extended <- current + A[i]
    if A[i] > extended:
      current <- A[i]; currentStart <- i
    else:
      current <- extended
    if current > best:
      best <- current; bestStart <- currentStart; bestEnd <- i + 1
  return (best, [bestStart, bestEnd))`,
    locations: {
      "kadane.initialize": { startLine: 2, endLine: 4 },
      "kadane.read": { startLine: 5, endLine: 6 },
      "kadane.restart": { startLine: 7, endLine: 8 },
      "kadane.extend": { startLine: 9, endLine: 10 },
      "kadane.update-best": { startLine: 11, endLine: 12 },
      "kadane.return": { startLine: 13, endLine: 13 },
    },
  },
  {
    language: "javascript",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `function maximumSubarray(a) {
  if (a.length === 0) return null;
  let current = a[0], currentStart = 0;
  let best = current, bestStart = 0, bestEnd = 1;
  for (let i = 1; i < a.length; i++) {
    const value = a[i], extended = current + value;
    if (value > extended) {
      current = value;
      currentStart = i;
    } else {
      current = extended;
    }
    if (current > best) {
      best = current;
      bestStart = currentStart;
      bestEnd = i + 1;
    }
  }
  return { sum: best, start: bestStart, endExclusive: bestEnd, length: bestEnd - bestStart };
}`,
    locations: {
      "kadane.initialize": { startLine: 2, endLine: 4 },
      "kadane.restart": { startLine: 7, endLine: 9 },
      "kadane.extend": { startLine: 10, endLine: 12 },
      "kadane.update-best": { startLine: 13, endLine: 16 },
      "kadane.return": { startLine: 19, endLine: 19 },
    },
  },
  {
    language: "python",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `def maximum_subarray(a: list[int]):
    if not a:
        return None
    current = a[0]
    current_start = 0
    best = current
    best_start, best_end = 0, 1
    for i in range(1, len(a)):
        value = a[i]
        extended = current + value
        if value > extended:
            current = value
            current_start = i
        else:
            current = extended
        if current > best:
            best = current
            best_start = current_start
            best_end = i + 1
    return (best, best_start, best_end)`,
    locations: {
      "kadane.initialize": { startLine: 2, endLine: 7 },
      "kadane.restart": { startLine: 11, endLine: 13 },
      "kadane.extend": { startLine: 14, endLine: 15 },
      "kadane.update-best": { startLine: 16, endLine: 19 },
      "kadane.return": { startLine: 20, endLine: 20 },
    },
  },
  {
    language: "c",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `#include <stddef.h>

typedef struct {
  long long sum;
  size_t start;
  size_t end_exclusive;
} SubarrayResult;

int maximum_subarray(const long long *a, size_t n, SubarrayResult *out) {
  if (n == 0) return 0;
  long long current = a[0], best = a[0];
  size_t current_start = 0, best_start = 0, best_end = 1;
  for (size_t i = 1; i < n; i++) {
    long long ext = current + a[i];
    if (a[i] > ext) { current = a[i]; current_start = i; }
    else { current = ext; }
    if (current > best) { best = current; best_start = current_start; best_end = i + 1; }
  }
  out->sum = best; out->start = best_start; out->end_exclusive = best_end;
  return 1;
}`,
    locations: {
      "kadane.initialize": { startLine: 10, endLine: 12 },
      "kadane.restart": { startLine: 15, endLine: 15 },
      "kadane.extend": { startLine: 16, endLine: 16 },
      "kadane.update-best": { startLine: 17, endLine: 17 },
      "kadane.return": { startLine: 19, endLine: 20 },
    },
  },
  {
    language: "cpp",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `#include <optional>
#include <tuple>
#include <vector>

std::optional<std::tuple<long long, size_t, size_t>> maximumSubarray(const std::vector<long long>& a) {
  if (a.empty()) return std::nullopt;
  long long current = a[0], best = a[0];
  size_t curStart = 0, bestStart = 0, bestEnd = 1;
  for (size_t i = 1; i < a.size(); ++i) {
    long long ext = current + a[i];
    if (a[i] > ext) { current = a[i]; curStart = i; }
    else { current = ext; }
    if (current > best) { best = current; bestStart = curStart; bestEnd = i + 1; }
  }
  return std::make_tuple(best, bestStart, bestEnd);
}`,
    locations: {
      "kadane.initialize": { startLine: 6, endLine: 8 },
      "kadane.restart": { startLine: 11, endLine: 11 },
      "kadane.extend": { startLine: 12, endLine: 12 },
      "kadane.update-best": { startLine: 13, endLine: 13 },
      "kadane.return": { startLine: 15, endLine: 15 },
    },
  },
  {
    language: "java",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `public final class Kadane {
  public record SubarrayResult(long sum, int start, int endExclusive) {}

  public static SubarrayResult maximumSubarray(int[] a) {
    if (a.length == 0) return null;
    long current = a[0], best = a[0];
    int curStart = 0, bestStart = 0, bestEnd = 1;
    for (int i = 1; i < a.length; i++) {
      long ext = current + a[i];
      if (a[i] > ext) { current = a[i]; curStart = i; }
      else { current = ext; }
      if (current > best) { best = current; bestStart = curStart; bestEnd = i + 1; }
    }
    return new SubarrayResult(best, bestStart, bestEnd);
  }
}`,
    locations: {
      "kadane.initialize": { startLine: 5, endLine: 7 },
      "kadane.restart": { startLine: 10, endLine: 10 },
      "kadane.extend": { startLine: 11, endLine: 11 },
      "kadane.update-best": { startLine: 12, endLine: 12 },
      "kadane.return": { startLine: 14, endLine: 14 },
    },
  },
]
