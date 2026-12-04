import type { SourceCodeDefinition } from "../../../core/contracts"

export const FIBONACCI_SEARCH_SOURCE_CODE: readonly SourceCodeDefinition[] = [
  {
    language: "pseudocode",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `function fibonacciSearch(array, target, mode = "any-match"):
  n <- length(array)
  if n == 0 then return -1
  fibM2 <- 0; fibM1 <- 1; fibM <- 1
  while fibM < n do
    fibM2 <- fibM1
    fibM1 <- fibM
    fibM <- fibM1 + fibM2
  offset <- -1; result <- -1
  while fibM > 1 do
    i <- min(offset + fibM2, n - 1)
    value <- array[i]
    if value < target then
      fibM <- fibM1; fibM1 <- fibM2; fibM2 <- fibM - fibM1
      offset <- i
    else
      if value == target then
        result <- i
        if mode == "any-match" then return result
      fibM <- fibM2; fibM1 <- fibM1 - fibM2; fibM2 <- fibM - fibM1
  finalIndex <- offset + 1
  if fibM1 == 1 and finalIndex >= 0 and finalIndex < n then
    if array[finalIndex] == target and (result == -1 or finalIndex < result) then
      result <- finalIndex
  return result`,
    locations: {
      emptyCheck: { startLine: 2, endLine: 3, label: "Empty array guard" },
      initTriple: {
        startLine: 4,
        endLine: 8,
        label: "Generate covering Fibonacci triple",
      },
      initOffset: {
        startLine: 9,
        endLine: 9,
        label: "Initialize offset = -1 and result",
      },
      calcProbe: {
        startLine: 10,
        endLine: 12,
        label: "Compute clamped probe index i",
      },
      rightReduce: {
        startLine: 13,
        endLine: 15,
        label: "Right transition & offset update",
      },
      handleMatch: {
        startLine: 17,
        endLine: 19,
        label: "Handle match / any-match exit",
      },
      leftReduce: {
        startLine: 20,
        endLine: 20,
        label: "Left transition (offset unchanged)",
      },
      finalCandidate: {
        startLine: 21,
        endLine: 24,
        label: "Verify offset + 1 final candidate",
      },
      returnResult: {
        startLine: 25,
        endLine: 25,
        label: "Return search result",
      },
    },
  },
  {
    language: "typescript",
    version: 1,
    executionSupport: "canonical",
    source: `export type SearchMode = "any-match" | "first-occurrence"

export function fibonacciSearch(
  array: readonly number[],
  target: number,
  mode: SearchMode = "any-match",
): number {
  const n = array.length
  if (n === 0) return -1

  let fibM2 = 0
  let fibM1 = 1
  let fibM = 1
  while (fibM < n) {
    fibM2 = fibM1
    fibM1 = fibM
    fibM = fibM1 + fibM2
  }

  let offset = -1
  let result = -1
  while (fibM > 1) {
    const i = Math.min(offset + fibM2, n - 1)
    const value = array[i]!
    if (value < target) {
      fibM = fibM1
      fibM1 = fibM2
      fibM2 = fibM - fibM1
      offset = i
    } else {
      if (value === target) {
        result = i
        if (mode === "any-match") return result
      }
      fibM = fibM2
      fibM1 = fibM1 - fibM2
      fibM2 = fibM - fibM1
    }
  }

  const finalIndex = offset + 1
  if (fibM1 === 1 && finalIndex >= 0 && finalIndex < n) {
    if (array[finalIndex] === target && (result === -1 || finalIndex < result)) {
      result = finalIndex
    }
  }
  return result
}`,
    locations: {
      emptyCheck: { startLine: 8, endLine: 9, label: "Empty array guard" },
      initTriple: {
        startLine: 11,
        endLine: 18,
        label: "Generate covering Fibonacci triple",
      },
      initOffset: {
        startLine: 20,
        endLine: 21,
        label: "Initialize offset = -1",
      },
      calcProbe: {
        startLine: 22,
        endLine: 24,
        label: "Compute clamped probe index",
      },
      rightReduce: {
        startLine: 25,
        endLine: 30,
        label: "Right transition & offset update",
      },
      handleMatch: { startLine: 31, endLine: 34, label: "Match handling" },
      leftReduce: { startLine: 35, endLine: 38, label: "Left transition" },
      finalCandidate: {
        startLine: 41,
        endLine: 46,
        label: "Final candidate check",
      },
      returnResult: { startLine: 47, endLine: 47, label: "Return result" },
    },
  },
  {
    language: "javascript",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `export function fibonacciSearch(array, target, mode = "any-match") {
  const n = array.length;
  if (n === 0) return -1;

  let fibM2 = 0, fibM1 = 1, fibM = 1;
  while (fibM < n) {
    fibM2 = fibM1;
    fibM1 = fibM;
    fibM = fibM1 + fibM2;
  }

  let offset = -1;
  let result = -1;
  while (fibM > 1) {
    const i = Math.min(offset + fibM2, n - 1);
    const value = array[i];
    if (value < target) {
      fibM = fibM1;
      fibM1 = fibM2;
      fibM2 = fibM - fibM1;
      offset = i;
    } else {
      if (value === target) {
        result = i;
        if (mode === "any-match") return result;
      }
      fibM = fibM2;
      fibM1 = fibM1 - fibM2;
      fibM2 = fibM - fibM1;
    }
  }

  const finalIndex = offset + 1;
  if (fibM1 === 1 && finalIndex >= 0 && finalIndex < n) {
    if (array[finalIndex] === target && (result === -1 || finalIndex < result)) {
      result = finalIndex;
    }
  }
  return result;
}`,
    locations: {
      emptyCheck: { startLine: 2, endLine: 3 },
      initTriple: { startLine: 5, endLine: 10 },
      initOffset: { startLine: 12, endLine: 13 },
      calcProbe: { startLine: 14, endLine: 16 },
      rightReduce: { startLine: 17, endLine: 22 },
      handleMatch: { startLine: 23, endLine: 26 },
      leftReduce: { startLine: 27, endLine: 30 },
      finalCandidate: { startLine: 33, endLine: 38 },
      returnResult: { startLine: 39, endLine: 39 },
    },
  },
  {
    language: "python",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `def fibonacci_search(array: list[int], target: int, mode: str = "any-match") -> int:
    n = len(array)
    if n == 0:
        return -1

    fib_m2, fib_m1, fib_m = 0, 1, 1
    while fib_m < n:
        fib_m2, fib_m1 = fib_m1, fib_m
        fib_m = fib_m1 + fib_m2

    offset = -1
    result = -1
    while fib_m > 1:
        i = min(offset + fib_m2, n - 1)
        value = array[i]
        if value < target:
            fib_m = fib_m1
            fib_m1 = fib_m2
            fib_m2 = fib_m - fib_m1
            offset = i
        else:
            if value == target:
                result = i
                if mode == "any-match":
                    return result
            fib_m = fib_m2
            fib_m1 = fib_m1 - fib_m2
            fib_m2 = fib_m - fib_m1

    final_index = offset + 1
    if fib_m1 == 1 and 0 <= final_index < n:
        if array[final_index] == target and (result == -1 or final_index < result):
            result = final_index
    return result`,
    locations: {
      emptyCheck: { startLine: 2, endLine: 4 },
      initTriple: { startLine: 6, endLine: 9 },
      initOffset: { startLine: 11, endLine: 12 },
      calcProbe: { startLine: 13, endLine: 15 },
      rightReduce: { startLine: 16, endLine: 20 },
      handleMatch: { startLine: 22, endLine: 25 },
      leftReduce: { startLine: 26, endLine: 28 },
      finalCandidate: { startLine: 30, endLine: 33 },
      returnResult: { startLine: 34, endLine: 34 },
    },
  },
  {
    language: "c",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `#include <stddef.h>
#include <stdbool.h>

long fibonacci_search(const long *array, size_t n, long target, bool first_occurrence) {
    if (n == 0) return -1;

    long fib_m2 = 0, fib_m1 = 1, fib_m = 1;
    while (fib_m < (long)n) {
        fib_m2 = fib_m1;
        fib_m1 = fib_m;
        fib_m = fib_m1 + fib_m2;
    }

    long offset = -1;
    long result = -1;
    while (fib_m > 1) {
        long raw = offset + fib_m2;
        long i = raw < (long)n - 1 ? raw : (long)n - 1;
        long value = array[i];
        if (value < target) {
            fib_m = fib_m1;
            fib_m1 = fib_m2;
            fib_m2 = fib_m - fib_m1;
            offset = i;
        } else {
            if (value == target) {
                result = i;
                if (!first_occurrence) return result;
            }
            fib_m = fib_m2;
            fib_m1 = fib_m1 - fib_m2;
            fib_m2 = fib_m - fib_m1;
        }
    }

    long final_index = offset + 1;
    if (fib_m1 == 1 && final_index >= 0 && final_index < (long)n) {
        if (array[final_index] == target && (result == -1 || final_index < result)) {
            result = final_index;
        }
    }
    return result;
}`,
    locations: {
      emptyCheck: { startLine: 5, endLine: 5 },
      initTriple: { startLine: 7, endLine: 12 },
      initOffset: { startLine: 14, endLine: 15 },
      calcProbe: { startLine: 16, endLine: 19 },
      rightReduce: { startLine: 20, endLine: 24 },
      handleMatch: { startLine: 26, endLine: 29 },
      leftReduce: { startLine: 30, endLine: 32 },
      finalCandidate: { startLine: 36, endLine: 41 },
      returnResult: { startLine: 42, endLine: 42 },
    },
  },
  {
    language: "cpp",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `#include <algorithm>
#include <cstddef>
#include <string_view>
#include <vector>

std::ptrdiff_t fibonacciSearch(const std::vector<long long>& array,
                               long long target,
                               std::string_view mode = "any-match") {
    const auto n = static_cast<std::ptrdiff_t>(array.size());
    if (n == 0) return -1;

    long long fibM2 = 0, fibM1 = 1, fibM = 1;
    while (fibM < n) {
        fibM2 = fibM1;
        fibM1 = fibM;
        fibM = fibM1 + fibM2;
    }

    std::ptrdiff_t offset = -1;
    std::ptrdiff_t result = -1;
    while (fibM > 1) {
        const std::ptrdiff_t i = std::min(offset + static_cast<std::ptrdiff_t>(fibM2), n - 1);
        const long long value = array[static_cast<std::size_t>(i)];
        if (value < target) {
            fibM = fibM1;
            fibM1 = fibM2;
            fibM2 = fibM - fibM1;
            offset = i;
        } else {
            if (value == target) {
                result = i;
                if (mode == "any-match") return result;
            }
            fibM = fibM2;
            fibM1 = fibM1 - fibM2;
            fibM2 = fibM - fibM1;
        }
    }

    const std::ptrdiff_t finalIndex = offset + 1;
    if (fibM1 == 1 && finalIndex >= 0 && finalIndex < n) {
        if (array[static_cast<std::size_t>(finalIndex)] == target &&
            (result == -1 || finalIndex < result)) {
            result = finalIndex;
        }
    }
    return result;
}`,
    locations: {
      emptyCheck: { startLine: 9, endLine: 10 },
      initTriple: { startLine: 12, endLine: 17 },
      initOffset: { startLine: 19, endLine: 20 },
      calcProbe: { startLine: 21, endLine: 23 },
      rightReduce: { startLine: 24, endLine: 28 },
      handleMatch: { startLine: 30, endLine: 33 },
      leftReduce: { startLine: 34, endLine: 36 },
      finalCandidate: { startLine: 40, endLine: 46 },
      returnResult: { startLine: 47, endLine: 47 },
    },
  },
  {
    language: "java",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `public final class FibonacciSearch {
    public static int search(int[] array, int target, String mode) {
        int n = array.length;
        if (n == 0) return -1;

        long fibM2 = 0, fibM1 = 1, fibM = 1;
        while (fibM < n) {
            fibM2 = fibM1;
            fibM1 = fibM;
            fibM = fibM1 + fibM2;
        }

        int offset = -1;
        int result = -1;
        while (fibM > 1) {
            int i = (int) Math.min(offset + fibM2, n - 1);
            int value = array[i];
            if (value < target) {
                fibM = fibM1;
                fibM1 = fibM2;
                fibM2 = fibM - fibM1;
                offset = i;
            } else {
                if (value == target) {
                    result = i;
                    if ("any-match".equals(mode)) return result;
                }
                fibM = fibM2;
                fibM1 = fibM1 - fibM2;
                fibM2 = fibM - fibM1;
            }
        }

        int finalIndex = offset + 1;
        if (fibM1 == 1 && finalIndex >= 0 && finalIndex < n) {
            if (array[finalIndex] == target && (result == -1 || finalIndex < result)) {
                result = finalIndex;
            }
        }
        return result;
    }
}`,
    locations: {
      emptyCheck: { startLine: 3, endLine: 4 },
      initTriple: { startLine: 6, endLine: 11 },
      initOffset: { startLine: 13, endLine: 14 },
      calcProbe: { startLine: 15, endLine: 17 },
      rightReduce: { startLine: 18, endLine: 22 },
      handleMatch: { startLine: 24, endLine: 27 },
      leftReduce: { startLine: 28, endLine: 30 },
      finalCandidate: { startLine: 34, endLine: 39 },
      returnResult: { startLine: 40, endLine: 40 },
    },
  },
]
