import type { SourceCodeDefinition } from "../../../core/contracts"

const DNF_TS_LOCATIONS = {
  "dnf.initialize": { startLine: 2, endLine: 4 },
  "dnf.loop-condition": { startLine: 5, endLine: 5 },
  "dnf.inspect": { startLine: 6, endLine: 6 },
  "dnf.compare-less": { startLine: 7, endLine: 7 },
  "dnf.check-low-self-swap": { startLine: 8, endLine: 8 },
  "dnf.swap-low": { startLine: 8, endLine: 10 },
  "dnf.increment-low": { startLine: 11, endLine: 12 },
  "dnf.compare-equal": { startLine: 13, endLine: 13 },
  "dnf.increment-mid": { startLine: 14, endLine: 14 },
  "dnf.check-high-self-swap": { startLine: 16, endLine: 16 },
  "dnf.swap-high": { startLine: 16, endLine: 18 },
  "dnf.decrement-high": { startLine: 19, endLine: 19 },
  "dnf.return": { startLine: 22, endLine: 22 },
} as const

export const dnfSourceCode: readonly SourceCodeDefinition[] = [
  {
    language: "typescript",
    version: 1,
    executionSupport: "canonical",
    source: `export function partitionThreeWay(a: { id: string; value: number }[], pivot: number) {
  let low = 0;
  let mid = 0;
  let high = a.length - 1;
  while (mid <= high) {
    const value = a[mid]!.value;
    if (value < pivot) {
      if (low !== mid) {
        const temp = a[low]!; a[low] = a[mid]!; a[mid] = temp;
      }
      low++;
      mid++;
    } else if (value === pivot) {
      mid++;
    } else {
      if (mid !== high) {
        const temp = a[mid]!; a[mid] = a[high]!; a[high] = temp;
      }
      high--;
    }
  }
  return { lessEnd: low, equalStart: low, equalEnd: mid, greaterStart: mid };
}

export function quickSortThreeWay(a: { id: string; value: number }[], lo = 0, hi = a.length): void {
  if (hi - lo <= 1) return;
  const pivot = a[lo]!.value;
  let low = lo, mid = lo, high = hi - 1;
  while (mid <= high) {
    const v = a[mid]!.value;
    if (v < pivot) { if (low !== mid) [a[low], a[mid]] = [a[mid]!, a[low]!]; low++; mid++; }
    else if (v === pivot) mid++;
    else { if (mid !== high) [a[mid], a[high]] = [a[high]!, a[mid]!]; high--; }
  }
  quickSortThreeWay(a, lo, low);
  quickSortThreeWay(a, mid, hi);
}`,
    locations: DNF_TS_LOCATIONS,
  },
  {
    language: "pseudocode",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `algorithm DutchNationalFlag(A[0..n-1], pivot):
  low <- 0; mid <- 0; high <- n - 1
  while mid <= high:
    if A[mid] < pivot:
      if low != mid then swap(A[low], A[mid])
      low <- low + 1; mid <- mid + 1
    else if A[mid] = pivot:
      mid <- mid + 1
    else:
      if mid != high then swap(A[mid], A[high])
      high <- high - 1
  return (low, mid)`,
    locations: {
      "dnf.initialize": { startLine: 2, endLine: 2 },
      "dnf.loop-condition": { startLine: 3, endLine: 3 },
      "dnf.compare-less": { startLine: 4, endLine: 4 },
      "dnf.swap-low": { startLine: 5, endLine: 6 },
      "dnf.increment-mid": { startLine: 7, endLine: 8 },
      "dnf.swap-high": { startLine: 10, endLine: 11 },
      "dnf.return": { startLine: 12, endLine: 12 },
    },
  },
  {
    language: "javascript",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `function partitionThreeWay(a, pivot = 1) {
  let low = 0, mid = 0, high = a.length - 1;
  while (mid <= high) {
    const value = a[mid];
    if (value < pivot) {
      if (low !== mid) [a[low], a[mid]] = [a[mid], a[low]];
      low++;
      mid++;
    } else if (value === pivot) {
      mid++;
    } else {
      if (mid !== high) [a[mid], a[high]] = [a[high], a[mid]];
      high--;
    }
  }
  return { lessEnd: low, equalStart: low, equalEnd: mid, greaterStart: mid };
}`,
    locations: {
      "dnf.initialize": { startLine: 2, endLine: 2 },
      "dnf.loop-condition": { startLine: 3, endLine: 3 },
      "dnf.inspect": { startLine: 4, endLine: 4 },
      "dnf.swap-low": { startLine: 6, endLine: 8 },
      "dnf.increment-mid": { startLine: 10, endLine: 10 },
      "dnf.swap-high": { startLine: 12, endLine: 13 },
      "dnf.return": { startLine: 16, endLine: 16 },
    },
  },
  {
    language: "python",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `def partition_three_way(a: list[int], pivot: int = 1) -> tuple[int, int]:
    low, mid, high = 0, 0, len(a) - 1
    while mid <= high:
        value = a[mid]
        if value < pivot:
            if low != mid:
                a[low], a[mid] = a[mid], a[low]
            low += 1
            mid += 1
        elif value == pivot:
            mid += 1
        else:
            if mid != high:
                a[mid], a[high] = a[high], a[mid]
            high -= 1
    return low, mid`,
    locations: {
      "dnf.initialize": { startLine: 2, endLine: 2 },
      "dnf.loop-condition": { startLine: 3, endLine: 3 },
      "dnf.inspect": { startLine: 4, endLine: 4 },
      "dnf.swap-low": { startLine: 6, endLine: 9 },
      "dnf.increment-mid": { startLine: 11, endLine: 11 },
      "dnf.swap-high": { startLine: 13, endLine: 15 },
      "dnf.return": { startLine: 16, endLine: 16 },
    },
  },
  {
    language: "c",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `#include <stddef.h>

void partition_three_way(long long *a, size_t n, long long pivot, size_t *out_low, size_t *out_mid) {
  size_t low = 0, mid = 0;
  long long high = (long long)n - 1;
  while ((long long)mid <= high) {
    long long v = a[mid];
    if (v < pivot) {
      if (low != mid) { long long t = a[low]; a[low] = a[mid]; a[mid] = t; }
      low++; mid++;
    } else if (v == pivot) {
      mid++;
    } else {
      if ((long long)mid != high) { long long t = a[mid]; a[mid] = a[high]; a[high] = t; }
      high--;
    }
  }
  *out_low = low; *out_mid = mid;
}`,
    locations: {
      "dnf.initialize": { startLine: 4, endLine: 5 },
      "dnf.loop-condition": { startLine: 6, endLine: 6 },
      "dnf.swap-low": { startLine: 9, endLine: 10 },
      "dnf.increment-mid": { startLine: 12, endLine: 12 },
      "dnf.swap-high": { startLine: 14, endLine: 15 },
      "dnf.return": { startLine: 18, endLine: 18 },
    },
  },
  {
    language: "cpp",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `#include <utility>
#include <vector>

std::pair<size_t, size_t> partitionThreeWay(std::vector<long long>& a, long long pivot) {
  size_t low = 0, mid = 0;
  long long high = static_cast<long long>(a.size()) - 1;
  while (static_cast<long long>(mid) <= high) {
    if (a[mid] < pivot) {
      if (low != mid) std::swap(a[low], a[mid]);
      ++low; ++mid;
    } else if (a[mid] == pivot) {
      ++mid;
    } else {
      if (static_cast<long long>(mid) != high) std::swap(a[mid], a[high]);
      --high;
    }
  }
  return {low, mid};
}`,
    locations: {
      "dnf.initialize": { startLine: 5, endLine: 6 },
      "dnf.loop-condition": { startLine: 7, endLine: 7 },
      "dnf.swap-low": { startLine: 9, endLine: 10 },
      "dnf.increment-mid": { startLine: 12, endLine: 12 },
      "dnf.swap-high": { startLine: 14, endLine: 15 },
      "dnf.return": { startLine: 18, endLine: 18 },
    },
  },
  {
    language: "java",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `public final class DutchNationalFlag {
  public static int[] partitionThreeWay(int[] a, int pivot) {
    int low = 0, mid = 0, high = a.length - 1;
    while (mid <= high) {
      if (a[mid] < pivot) {
        if (low != mid) { int t = a[low]; a[low] = a[mid]; a[mid] = t; }
        low++; mid++;
      } else if (a[mid] == pivot) {
        mid++;
      } else {
        if (mid != high) { int t = a[mid]; a[mid] = a[high]; a[high] = t; }
        high--;
      }
    }
    return new int[]{low, mid};
  }
}`,
    locations: {
      "dnf.initialize": { startLine: 3, endLine: 3 },
      "dnf.loop-condition": { startLine: 4, endLine: 4 },
      "dnf.swap-low": { startLine: 6, endLine: 7 },
      "dnf.increment-mid": { startLine: 9, endLine: 9 },
      "dnf.swap-high": { startLine: 11, endLine: 12 },
      "dnf.return": { startLine: 15, endLine: 15 },
    },
  },
]
