import type { SourceCodeDefinition } from "../../../core/contracts"

export const twoPointersSourceCode: readonly SourceCodeDefinition[] = [
  {
    language: "typescript",
    version: 1,
    executionSupport: "canonical",
    source: `export function twoSumSorted(a: readonly number[], target: number): [number, number] | null {
  let left = 0, right = a.length - 1;
  while (left < right) {
    const sum = a[left]! + a[right]!;
    if (sum === target) return [left, right];
    if (sum < target) left++;
    else right--;
  }
  return null;
}

export function trapRainWater(height: readonly number[]): number {
  let left = 0, right = height.length - 1;
  let leftMax = 0, rightMax = 0, water = 0;
  while (left <= right) {
    if (height[left]! <= height[right]!) {
      leftMax = Math.max(leftMax, height[left]!);
      water += leftMax - height[left]!;
      left++;
    } else {
      rightMax = Math.max(rightMax, height[right]!);
      water += rightMax - height[right]!;
      right--;
    }
  }
  return water;
}

export function detectCycleFloyd(next: readonly number[], start = 0): { entry: number; length: number } | null {
  if (next.length === 0) return null;
  let slow = start, fast = start;
  while (true) {
    const f1 = next[fast]!;
    if (f1 === -1 || next[f1] === -1) return null;
    slow = next[slow]!;
    fast = next[f1]!;
    if (slow === fast) break;
  }
  slow = start;
  while (slow !== fast) {
    slow = next[slow]!;
    fast = next[fast]!;
  }
  let length = 1, probe = next[slow]!;
  while (probe !== slow) {
    probe = next[probe]!;
    length++;
  }
  return { entry: slow, length };
}`,
    locations: {
      "tp.init": { startLine: 1, endLine: 2 },
      "tp.pair.compare": { startLine: 4, endLine: 7 },
      "tp.pair.match": { startLine: 5, endLine: 5 },
      "tp.pair.inc-left": { startLine: 6, endLine: 6 },
      "tp.pair.dec-right": { startLine: 7, endLine: 7 },
      "tp.rain.compare-left": { startLine: 15, endLine: 18 },
      "tp.rain.compare-right": { startLine: 20, endLine: 23 },
      "tp.cycle.search-step": { startLine: 30, endLine: 35 },
      "tp.cycle.entry-step": { startLine: 38, endLine: 41 },
      "tp.cycle.length-step": { startLine: 43, endLine: 46 },
    },
  },
  {
    language: "pseudocode",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `function twoSumSorted(A, target):
  left <- 0
  right <- length(A) - 1
  while left < right:
    sum <- A[left] + A[right]
    if sum = target:
      return (left, right)
    if sum < target:
      left <- left + 1
    else:
      right <- right - 1
  return NONE`,
    locations: {
      "tp.init": { startLine: 2, endLine: 3 },
      "tp.pair.compare": { startLine: 5, endLine: 11 },
      "tp.pair.match": { startLine: 6, endLine: 7 },
      "tp.pair.inc-left": { startLine: 9, endLine: 9 },
      "tp.pair.dec-right": { startLine: 11, endLine: 11 },
    },
  },
  {
    language: "javascript",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `function twoSumSorted(a, target) {
  let left = 0, right = a.length - 1;
  while (left < right) {
    const sum = a[left] + a[right];
    if (sum === target) return [left, right];
    if (sum < target) left++;
    else right--;
  }
  return null;
}

function moveZeroes(a) {
  let write = 0;
  for (let read = 0; read < a.length; read++) {
    if (a[read] !== 0) {
      if (read !== write) [a[write], a[read]] = [a[read], a[write]];
      write++;
    }
  }
  return write;
}`,
    locations: {
      "tp.init": { startLine: 2, endLine: 2 },
      "tp.pair.compare": { startLine: 4, endLine: 7 },
      "tp.pair.match": { startLine: 5, endLine: 5 },
      "tp.pair.inc-left": { startLine: 6, endLine: 6 },
      "tp.pair.dec-right": { startLine: 7, endLine: 7 },
    },
  },
  {
    language: "python",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `def two_sum_sorted(a: list[int], target: int) -> tuple[int, int] | None:
    left, right = 0, len(a) - 1
    while left < right:
        cur = a[left] + a[right]
        if cur == target:
            return (left, right)
        if cur < target:
            left += 1
        else:
            right -= 1
    return None

def trap_rain_water(height: list[int]) -> int:
    left, right = 0, len(height) - 1
    left_max = right_max = water = 0
    while left <= right:
        if height[left] <= height[right]:
            left_max = max(left_max, height[left])
            water += left_max - height[left]
            left += 1
        else:
            right_max = max(right_max, height[right])
            water += right_max - height[right]
            right -= 1
    return water`,
    locations: {
      "tp.init": { startLine: 2, endLine: 2 },
      "tp.pair.compare": { startLine: 4, endLine: 10 },
      "tp.pair.match": { startLine: 5, endLine: 6 },
      "tp.pair.inc-left": { startLine: 8, endLine: 8 },
      "tp.pair.dec-right": { startLine: 10, endLine: 10 },
    },
  },
  {
    language: "c",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `#include <stdbool.h>

bool two_sum_sorted(const int *a, int n, long long target, int *out_l, int *out_r) {
    int left = 0, right = n - 1;
    while (left < right) {
        long long sum = (long long)a[left] + a[right];
        if (sum == target) {
            *out_l = left;
            *out_r = right;
            return true;
        }
        if (sum < target) left++;
        else right--;
    }
    return false;
}`,
    locations: {
      "tp.init": { startLine: 4, endLine: 4 },
      "tp.pair.compare": { startLine: 6, endLine: 13 },
      "tp.pair.match": { startLine: 7, endLine: 10 },
      "tp.pair.inc-left": { startLine: 12, endLine: 12 },
      "tp.pair.dec-right": { startLine: 13, endLine: 13 },
    },
  },
  {
    language: "cpp",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `#include <vector>
#include <optional>
#include <utility>

std::optional<std::pair<int, int>> twoSumSorted(const std::vector<int>& a, long long target) {
    int left = 0, right = static_cast<int>(a.size()) - 1;
    while (left < right) {
        long long sum = static_cast<long long>(a[left]) + a[right];
        if (sum == target) return std::make_pair(left, right);
        if (sum < target) ++left;
        else --right;
    }
    return std::nullopt;
}

long long trapRainWater(const std::vector<int>& h) {
    int left = 0, right = static_cast<int>(h.size()) - 1;
    int leftMax = 0, rightMax = 0;
    long long water = 0;
    while (left <= right) {
        if (h[left] <= h[right]) {
            leftMax = std::max(leftMax, h[left]);
            water += static_cast<long long>(leftMax) - h[left];
            ++left;
        } else {
            rightMax = std::max(rightMax, h[right]);
            water += static_cast<long long>(rightMax) - h[right];
            --right;
        }
    }
    return water;
}`,
    locations: {
      "tp.init": { startLine: 6, endLine: 6 },
      "tp.pair.compare": { startLine: 8, endLine: 11 },
      "tp.pair.match": { startLine: 9, endLine: 9 },
      "tp.pair.inc-left": { startLine: 10, endLine: 10 },
      "tp.pair.dec-right": { startLine: 11, endLine: 11 },
    },
  },
  {
    language: "java",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `public final class TwoPointers {
    public static int[] twoSumSorted(int[] a, long target) {
        int left = 0, right = a.length - 1;
        while (left < right) {
            long sum = (long) a[left] + a[right];
            if (sum == target) return new int[] { left, right };
            if (sum < target) left++;
            else right--;
        }
        return new int[0];
    }

    public static long maxArea(int[] h) {
        int left = 0, right = h.length - 1;
        long best = 0;
        while (left < right) {
            long area = (long) (right - left) * Math.min(h[left], h[right]);
            if (area > best) best = area;
            if (h[left] <= h[right]) left++;
            else right--;
        }
        return best;
    }
}`,
    locations: {
      "tp.init": { startLine: 3, endLine: 3 },
      "tp.pair.compare": { startLine: 5, endLine: 8 },
      "tp.pair.match": { startLine: 6, endLine: 6 },
      "tp.pair.inc-left": { startLine: 7, endLine: 7 },
      "tp.pair.dec-right": { startLine: 8, endLine: 8 },
    },
  },
]
