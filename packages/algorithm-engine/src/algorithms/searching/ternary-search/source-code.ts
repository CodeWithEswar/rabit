import type { SourceCodeDefinition } from "../../../core/contracts"

export const TERNARY_SEARCH_SOURCE_CODE: readonly SourceCodeDefinition[] = [
  {
    language: "pseudocode",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `function ternarySearch(array, target, mode = "any-match"):
  low <- 0
  high <- length(array) - 1
  result <- -1
  while low <= high do
    third <- floor((high - low) / 3)
    mid1 <- low + third
    mid2 <- high - third
    value1 <- array[mid1]
    if value1 == target then
      result <- mid1
      if mode == "any-match" then return result
      high <- mid1 - 1
      continue
    if mid1 == mid2 then break
    value2 <- array[mid2]
    if value2 == target then
      result <- mid2
      if mode == "any-match" then return result
      high <- mid2 - 1
      continue
    if target < value1 then
      high <- mid1 - 1
    else if target > value2 then
      low <- mid2 + 1
    else
      low <- mid1 + 1
      high <- mid2 - 1
  return result`,
    locations: {
      init: { startLine: 2, endLine: 4, label: "Initialize bounds" },
      midpoints: { startLine: 6, endLine: 8, label: "Dual midpoints" },
      probeMid1: { startLine: 9, endLine: 14, label: "First midpoint check" },
      coincideGuard: { startLine: 15, endLine: 15, label: "Coinciding check" },
      probeMid2: { startLine: 16, endLine: 21, label: "Second midpoint check" },
      leftBranch: { startLine: 22, endLine: 23, label: "Left partition" },
      rightBranch: { startLine: 24, endLine: 25, label: "Right partition" },
      middleBranch: { startLine: 26, endLine: 28, label: "Middle partition" },
      returnResult: { startLine: 29, endLine: 29, label: "Return result" },
    },
  },
  {
    language: "typescript",
    version: 1,
    executionSupport: "canonical",
    source: `export type SearchMode = "any-match" | "first-occurrence"

export function ternarySearch(
  array: readonly number[],
  target: number,
  mode: SearchMode = "any-match",
): number {
  let low = 0
  let high = array.length - 1
  let result = -1

  while (low <= high) {
    const third = Math.floor((high - low) / 3)
    const mid1 = low + third
    const mid2 = high - third

    const value1 = array[mid1]!
    if (value1 === target) {
      result = mid1
      if (mode === "any-match") return result
      high = mid1 - 1
      continue
    }

    if (mid1 === mid2) break

    const value2 = array[mid2]!
    if (value2 === target) {
      result = mid2
      if (mode === "any-match") return result
      high = mid2 - 1
      continue
    }

    if (target < value1) {
      high = mid1 - 1
    } else if (target > value2) {
      low = mid2 + 1
    } else {
      low = mid1 + 1
      high = mid2 - 1
    }
  }

  return result
}`,
    locations: {
      init: { startLine: 8, endLine: 10, label: "Initialize bounds" },
      midpoints: {
        startLine: 13,
        endLine: 15,
        label: "Compute third & midpoints",
      },
      probeMid1: {
        startLine: 17,
        endLine: 23,
        label: "Evaluate first midpoint",
      },
      coincideGuard: {
        startLine: 25,
        endLine: 25,
        label: "Coinciding midpoint guard",
      },
      probeMid2: {
        startLine: 27,
        endLine: 33,
        label: "Evaluate second midpoint",
      },
      leftBranch: {
        startLine: 35,
        endLine: 36,
        label: "Select left partition",
      },
      rightBranch: {
        startLine: 37,
        endLine: 38,
        label: "Select right partition",
      },
      middleBranch: {
        startLine: 39,
        endLine: 42,
        label: "Select middle partition",
      },
      returnResult: { startLine: 45, endLine: 45, label: "Return result" },
    },
  },
  {
    language: "javascript",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `export function ternarySearch(array, target, mode = "any-match") {
  let low = 0;
  let high = array.length - 1;
  let result = -1;

  while (low <= high) {
    const third = Math.floor((high - low) / 3);
    const mid1 = low + third;
    const mid2 = high - third;

    const value1 = array[mid1];
    if (value1 === target) {
      result = mid1;
      if (mode === "any-match") return result;
      high = mid1 - 1;
      continue;
    }

    if (mid1 === mid2) break;

    const value2 = array[mid2];
    if (value2 === target) {
      result = mid2;
      if (mode === "any-match") return result;
      high = mid2 - 1;
      continue;
    }

    if (target < value1) {
      high = mid1 - 1;
    } else if (target > value2) {
      low = mid2 + 1;
    } else {
      low = mid1 + 1;
      high = mid2 - 1;
    }
  }

  return result;
}`,
    locations: {
      init: { startLine: 2, endLine: 4, label: "Initialize bounds" },
      midpoints: { startLine: 7, endLine: 9, label: "Compute dual midpoints" },
      probeMid1: { startLine: 11, endLine: 17, label: "Check first midpoint" },
      coincideGuard: { startLine: 19, endLine: 19, label: "Coinciding guard" },
      probeMid2: { startLine: 21, endLine: 27, label: "Check second midpoint" },
      leftBranch: { startLine: 29, endLine: 30, label: "Left partition" },
      rightBranch: { startLine: 31, endLine: 32, label: "Right partition" },
      middleBranch: { startLine: 33, endLine: 36, label: "Middle partition" },
      returnResult: { startLine: 39, endLine: 39, label: "Return result" },
    },
  },
  {
    language: "python",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `def ternary_search(array: list[int], target: int, mode: str = "any-match") -> int:
    low = 0
    high = len(array) - 1
    result = -1

    while low <= high:
        third = (high - low) // 3
        mid1 = low + third
        mid2 = high - third

        value1 = array[mid1]
        if value1 == target:
            result = mid1
            if mode == "any-match":
                return result
            high = mid1 - 1
            continue

        if mid1 == mid2:
            break

        value2 = array[mid2]
        if value2 == target:
            result = mid2
            if mode == "any-match":
                return result
            high = mid2 - 1
            continue

        if target < value1:
            high = mid1 - 1
        elif target > value2:
            low = mid2 + 1
        else:
            low = mid1 + 1
            high = mid2 - 1

    return result`,
    locations: {
      init: { startLine: 2, endLine: 4, label: "Initialize bounds" },
      midpoints: {
        startLine: 7,
        endLine: 9,
        label: "Calculate third & midpoints",
      },
      probeMid1: {
        startLine: 11,
        endLine: 17,
        label: "Compare first midpoint",
      },
      coincideGuard: { startLine: 19, endLine: 20, label: "Coinciding exit" },
      probeMid2: {
        startLine: 22,
        endLine: 28,
        label: "Compare second midpoint",
      },
      leftBranch: { startLine: 30, endLine: 31, label: "Left partition" },
      rightBranch: { startLine: 32, endLine: 33, label: "Right partition" },
      middleBranch: { startLine: 34, endLine: 36, label: "Middle partition" },
      returnResult: { startLine: 38, endLine: 38, label: "Return result" },
    },
  },
  {
    language: "c",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `int ternary_search(const int *array, int length, int target, int first_occurrence) {
    int low = 0;
    int high = length - 1;
    int result = -1;

    while (low <= high) {
        int third = (high - low) / 3;
        int mid1 = low + third;
        int mid2 = high - third;

        int value1 = array[mid1];
        if (value1 == target) {
            result = mid1;
            if (!first_occurrence) return result;
            high = mid1 - 1;
            continue;
        }

        if (mid1 == mid2) break;

        int value2 = array[mid2];
        if (value2 == target) {
            result = mid2;
            if (!first_occurrence) return result;
            high = mid2 - 1;
            continue;
        }

        if (target < value1) {
            high = mid1 - 1;
        } else if (target > value2) {
            low = mid2 + 1;
        } else {
            low = mid1 + 1;
            high = mid2 - 1;
        }
    }

    return result;
}`,
    locations: {
      init: { startLine: 2, endLine: 4, label: "Initialize bounds" },
      midpoints: {
        startLine: 7,
        endLine: 9,
        label: "Compute third & midpoints",
      },
      probeMid1: { startLine: 11, endLine: 17, label: "First midpoint check" },
      coincideGuard: { startLine: 19, endLine: 19, label: "Coinciding check" },
      probeMid2: { startLine: 21, endLine: 27, label: "Second midpoint check" },
      leftBranch: { startLine: 29, endLine: 30, label: "Left partition" },
      rightBranch: { startLine: 31, endLine: 32, label: "Right partition" },
      middleBranch: { startLine: 33, endLine: 36, label: "Middle partition" },
      returnResult: { startLine: 39, endLine: 39, label: "Return result" },
    },
  },
  {
    language: "cpp",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `#include <vector>

int ternarySearch(const std::vector<int>& arr, int target, bool firstOccurrence = false) {
    int low = 0;
    int high = static_cast<int>(arr.size()) - 1;
    int result = -1;

    while (low <= high) {
        int third = (high - low) / 3;
        int mid1 = low + third;
        int mid2 = high - third;

        int value1 = arr[mid1];
        if (value1 == target) {
            result = mid1;
            if (!firstOccurrence) return result;
            high = mid1 - 1;
            continue;
        }

        if (mid1 == mid2) break;

        int value2 = arr[mid2];
        if (value2 == target) {
            result = mid2;
            if (!firstOccurrence) return result;
            high = mid2 - 1;
            continue;
        }

        if (target < value1) {
            high = mid1 - 1;
        } else if (target > value2) {
            low = mid2 + 1;
        } else {
            low = mid1 + 1;
            high = mid2 - 1;
        }
    }

    return result;
}`,
    locations: {
      init: { startLine: 4, endLine: 6, label: "Initialize bounds" },
      midpoints: { startLine: 9, endLine: 11, label: "Compute midpoints" },
      probeMid1: { startLine: 13, endLine: 19, label: "First midpoint check" },
      coincideGuard: { startLine: 21, endLine: 21, label: "Coinciding guard" },
      probeMid2: { startLine: 23, endLine: 29, label: "Second midpoint check" },
      leftBranch: { startLine: 31, endLine: 32, label: "Left partition" },
      rightBranch: { startLine: 33, endLine: 34, label: "Right partition" },
      middleBranch: { startLine: 35, endLine: 38, label: "Middle partition" },
      returnResult: { startLine: 41, endLine: 41, label: "Return result" },
    },
  },
  {
    language: "java",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `public final class TernarySearch {
    public static int search(int[] array, int target, boolean firstOccurrence) {
        int low = 0;
        int high = array.length - 1;
        int result = -1;

        while (low <= high) {
            int third = (high - low) / 3;
            int mid1 = low + third;
            int mid2 = high - third;

            int value1 = array[mid1];
            if (value1 == target) {
                result = mid1;
                if (!firstOccurrence) return result;
                high = mid1 - 1;
                continue;
            }

            if (mid1 == mid2) break;

            int value2 = array[mid2];
            if (value2 == target) {
                result = mid2;
                if (!firstOccurrence) return result;
                high = mid2 - 1;
                continue;
            }

            if (target < value1) {
                high = mid1 - 1;
            } else if (target > value2) {
                low = mid2 + 1;
            } else {
                low = mid1 + 1;
                high = mid2 - 1;
            }
        }

        return result;
    }
}`,
    locations: {
      init: { startLine: 3, endLine: 5, label: "Initialize bounds" },
      midpoints: { startLine: 8, endLine: 10, label: "Compute dual midpoints" },
      probeMid1: { startLine: 12, endLine: 18, label: "Check first midpoint" },
      coincideGuard: { startLine: 20, endLine: 20, label: "Coinciding check" },
      probeMid2: { startLine: 22, endLine: 28, label: "Check second midpoint" },
      leftBranch: {
        startLine: 30,
        endLine: 31,
        label: "Select left partition",
      },
      rightBranch: {
        startLine: 32,
        endLine: 33,
        label: "Select right partition",
      },
      middleBranch: {
        startLine: 34,
        endLine: 37,
        label: "Select middle partition",
      },
      returnResult: { startLine: 40, endLine: 40, label: "Return result" },
    },
  },
] as const
