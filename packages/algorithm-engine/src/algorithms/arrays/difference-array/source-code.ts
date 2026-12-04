import type { SourceCodeDefinition } from "../../../core/contracts"

export const differenceArraySourceCode: readonly SourceCodeDefinition[] = [
  {
    language: "typescript",
    version: 1,
    executionSupport: "canonical",
    source: `export function buildPaddedDifference(a: readonly number[]): number[] {
  const n = a.length;
  const d = new Array<number>(n + 1);
  if (n === 0) {
    d[0] = 0;
    return d;
  }
  d[0] = a[0]!;
  for (let i = 1; i < n; i++) {
    const cur = a[i]!;
    const prev = a[i - 1]!;
    d[i] = cur - prev;
  }
  d[n] = -a[n - 1]!;
  return d;
}

export function paddedRangeAdd(
  d: number[],
  left: number,
  right: number,
  delta: number,
): void {
  if (left < 0 || right < left || right + 1 >= d.length) return;
  d[left] = d[left]! + delta;
  d[right + 1] = d[right + 1]! - delta;
}

export function reconstructFromDifference(
  d: readonly number[],
  n: number,
): number[] {
  const output = new Array<number>(n);
  let running = 0;
  for (let i = 0; i < n; i++) {
    running += d[i]!;
    output[i] = running;
  }
  return output;
}

export function buildMatrixDifference(a: readonly (readonly number[])[]): number[][] {
  const rows = a.length, cols = a[0]!.length;
  const d = Array.from({ length: rows + 1 }, () => new Array<number>(cols + 1));
  const get = (r: number, c: number) =>
    r >= 0 && r < rows && c >= 0 && c < cols ? a[r]![c]! : 0;
  for (let r = 0; r <= rows; r++) {
    for (let c = 0; c <= cols; c++) {
      d[r]![c] = get(r, c) - get(r - 1, c) - get(r, c - 1) + get(r - 1, c - 1);
    }
  }
  return d;
}

export function rectangleAdd(
  d: number[][],
  r1: number, c1: number, r2: number, c2: number, delta: number,
): void {
  d[r1]![c1]! += delta;
  d[r1]![c2 + 1]! -= delta;
  d[r2 + 1]![c1]! -= delta;
  d[r2 + 1]![c2 + 1]! += delta;
}

export function reconstructMatrix(
  d: readonly (readonly number[])[],
  rows: number,
  cols: number,
): number[][] {
  const res = Array.from({ length: rows }, () => new Array<number>(cols));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const top = r > 0 ? res[r - 1]![c]! : 0;
      const left = c > 0 ? res[r]![c - 1]! : 0;
      const diag = r > 0 && c > 0 ? res[r - 1]![c - 1]! : 0;
      res[r]![c] = d[r]![c]! + top + left - diag;
    }
  }
  return res;
}`,
    locations: {
      "difference.allocate": { startLine: 1, endLine: 3 },
      "difference.initialize": { startLine: 4, endLine: 8 },
      "difference.read-current": { startLine: 8, endLine: 10 },
      "difference.read-previous": { startLine: 10, endLine: 11 },
      "difference.subtract": { startLine: 12, endLine: 12 },
      "difference.write": { startLine: 12, endLine: 15 },
      "difference.sentinel": { startLine: 14, endLine: 14 },
      "update.validate": { startLine: 18, endLine: 24 },
      "update.start-boundary": { startLine: 25, endLine: 25 },
      "update.cancel-boundary": { startLine: 26, endLine: 26 },
      "update.commit": { startLine: 25, endLine: 27 },
      "reconstruction.initialize": { startLine: 29, endLine: 34 },
      "reconstruction.read": { startLine: 36, endLine: 36 },
      "reconstruction.accumulate": { startLine: 36, endLine: 36 },
      "reconstruction.write": { startLine: 37, endLine: 37 },
      "matrix.read-current": { startLine: 44, endLine: 45 },
      "matrix.read-top": { startLine: 47, endLine: 47 },
      "matrix.read-left": { startLine: 47, endLine: 47 },
      "matrix.read-diagonal": { startLine: 47, endLine: 47 },
      "matrix.compute-difference": { startLine: 47, endLine: 47 },
      "rectangle.top-left": { startLine: 56, endLine: 56 },
      "rectangle.top-right": { startLine: 57, endLine: 57 },
      "rectangle.bottom-left": { startLine: 58, endLine: 58 },
      "rectangle.bottom-right": { startLine: 59, endLine: 59 },
      "matrix.reconstruct-cell": { startLine: 72, endLine: 75 },
    },
  },
  {
    language: "pseudocode",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `PROCEDURE BUILD_PADDED_DIFFERENCE(A, n)
  ALLOCATE D[0..n]
  IF n = 0 THEN D[0] <- 0; RETURN D
  D[0] <- A[0]
  FOR i <- 1 TO n - 1 DO
    D[i] <- A[i] - A[i - 1]
  D[n] <- -A[n - 1]
  RETURN D

PROCEDURE RANGE_ADD(D, L, R, delta)
  VALIDATE 0 <= L <= R < n
  D[L] <- D[L] + delta
  D[R + 1] <- D[R + 1] - delta

PROCEDURE RECONSTRUCT(D, n)
  running <- 0
  FOR i <- 0 TO n - 1 DO
    running <- running + D[i]
    OUTPUT[i] <- running

PROCEDURE MATRIX_DIFF_AND_RECT(A, m, n, r1, c1, r2, c2, delta)
  FOR r <- 0 TO m, c <- 0 TO n DO
    D[r][c] <- GET(r,c) - GET(r-1,c) - GET(r,c-1) + GET(r-1,c-1)
  D[r1][c1] += delta; D[r1][c2+1] -= delta
  D[r2+1][c1] -= delta; D[r2+1][c2+1] += delta
  FOR r <- 0 TO m - 1, c <- 0 TO n - 1 DO
    OUT[r][c] <- D[r][c] + TOP - DIAG + LEFT`,
    locations: {
      "difference.allocate": { startLine: 1, endLine: 2 },
      "difference.initialize": { startLine: 3, endLine: 4 },
      "difference.read-current": { startLine: 5, endLine: 6 },
      "difference.read-previous": { startLine: 6, endLine: 6 },
      "difference.subtract": { startLine: 6, endLine: 6 },
      "difference.write": { startLine: 6, endLine: 8 },
      "difference.sentinel": { startLine: 7, endLine: 7 },
      "update.validate": { startLine: 10, endLine: 11 },
      "update.start-boundary": { startLine: 12, endLine: 12 },
      "update.cancel-boundary": { startLine: 13, endLine: 13 },
      "update.commit": { startLine: 12, endLine: 13 },
      "reconstruction.initialize": { startLine: 15, endLine: 17 },
      "reconstruction.read": { startLine: 18, endLine: 18 },
      "reconstruction.accumulate": { startLine: 18, endLine: 18 },
      "reconstruction.write": { startLine: 19, endLine: 19 },
      "matrix.read-current": { startLine: 22, endLine: 23 },
      "matrix.read-top": { startLine: 23, endLine: 23 },
      "matrix.read-left": { startLine: 23, endLine: 23 },
      "matrix.read-diagonal": { startLine: 23, endLine: 23 },
      "matrix.compute-difference": { startLine: 23, endLine: 23 },
      "rectangle.top-left": { startLine: 24, endLine: 24 },
      "rectangle.top-right": { startLine: 24, endLine: 24 },
      "rectangle.bottom-left": { startLine: 25, endLine: 25 },
      "rectangle.bottom-right": { startLine: 25, endLine: 25 },
      "matrix.reconstruct-cell": { startLine: 26, endLine: 27 },
    },
  },
  {
    language: "javascript",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `export function buildPaddedDifference(a) {
  const n = a.length;
  const d = new Array(n + 1);
  if (n === 0) { d[0] = 0; return d; }
  d[0] = a[0];
  for (let i = 1; i < n; i++) d[i] = a[i] - a[i - 1];
  d[n] = -a[n - 1];
  return d;
}

export function paddedRangeAdd(d, left, right, delta) {
  d[left] += delta;
  d[right + 1] -= delta;
}

export function reconstructFromDifference(d, n) {
  const out = new Array(n);
  let running = 0;
  for (let i = 0; i < n; i++) {
    running += d[i];
    out[i] = running;
  }
  return out;
}`,
    locations: {
      "difference.allocate": { startLine: 1, endLine: 3 },
      "difference.initialize": { startLine: 4, endLine: 5 },
      "difference.read-current": { startLine: 6, endLine: 6 },
      "difference.read-previous": { startLine: 6, endLine: 6 },
      "difference.subtract": { startLine: 6, endLine: 6 },
      "difference.write": { startLine: 6, endLine: 8 },
      "difference.sentinel": { startLine: 7, endLine: 7 },
      "update.validate": { startLine: 11, endLine: 11 },
      "update.start-boundary": { startLine: 12, endLine: 12 },
      "update.cancel-boundary": { startLine: 13, endLine: 13 },
      "update.commit": { startLine: 12, endLine: 14 },
      "reconstruction.initialize": { startLine: 16, endLine: 18 },
      "reconstruction.read": { startLine: 20, endLine: 20 },
      "reconstruction.accumulate": { startLine: 20, endLine: 20 },
      "reconstruction.write": { startLine: 21, endLine: 21 },
    },
  },
  {
    language: "python",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `def build_padded_difference(a: list[int]) -> list[int]:
    n = len(a)
    d = [0] * (n + 1)
    if n == 0:
        return d
    d[0] = a[0]
    for i in range(1, n):
        d[i] = a[i] - a[i - 1]
    d[n] = -a[n - 1]
    return d

def padded_range_add(d: list[int], left: int, right: int, delta: int) -> None:
    d[left] += delta
    d[right + 1] -= delta

def reconstruct_from_difference(d: list[int], n: int) -> list[int]:
    out = [0] * n
    running = 0
    for i in range(n):
        running += d[i]
        out[i] = running
    return out

def rectangle_add(d: list[list[int]], r1: int, c1: int, r2: int, c2: int, delta: int) -> None:
    d[r1][c1] += delta
    d[r1][c2 + 1] -= delta
    d[r2 + 1][c1] -= delta
    d[r2 + 1][c2 + 1] += delta`,
    locations: {
      "difference.allocate": { startLine: 1, endLine: 3 },
      "difference.initialize": { startLine: 4, endLine: 6 },
      "difference.read-current": { startLine: 7, endLine: 8 },
      "difference.read-previous": { startLine: 8, endLine: 8 },
      "difference.subtract": { startLine: 8, endLine: 8 },
      "difference.write": { startLine: 8, endLine: 10 },
      "difference.sentinel": { startLine: 9, endLine: 9 },
      "update.validate": { startLine: 12, endLine: 12 },
      "update.start-boundary": { startLine: 13, endLine: 13 },
      "update.cancel-boundary": { startLine: 14, endLine: 14 },
      "update.commit": { startLine: 13, endLine: 14 },
      "reconstruction.initialize": { startLine: 16, endLine: 18 },
      "reconstruction.read": { startLine: 20, endLine: 20 },
      "reconstruction.accumulate": { startLine: 20, endLine: 20 },
      "reconstruction.write": { startLine: 21, endLine: 21 },
      "rectangle.top-left": { startLine: 25, endLine: 25 },
      "rectangle.top-right": { startLine: 26, endLine: 26 },
      "rectangle.bottom-left": { startLine: 27, endLine: 27 },
      "rectangle.bottom-right": { startLine: 28, endLine: 28 },
    },
  },
  {
    language: "c",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `#include <stddef.h>
#include <stdint.h>

void build_padded_difference(const int64_t *a, size_t n, int64_t *d) {
    if (n == 0) { d[0] = 0; return; }
    d[0] = a[0];
    for (size_t i = 1; i < n; i++) {
        d[i] = a[i] - a[i - 1];
    }
    d[n] = -a[n - 1];
}

void padded_range_add(int64_t *d, size_t left, size_t right, int64_t delta) {
    d[left] += delta;
    d[right + 1] -= delta;
}

void reconstruct_difference(const int64_t *d, size_t n, int64_t *out) {
    int64_t running = 0;
    for (size_t i = 0; i < n; i++) {
        running += d[i];
        out[i] = running;
    }
}`,
    locations: {
      "difference.allocate": { startLine: 4, endLine: 5 },
      "difference.initialize": { startLine: 5, endLine: 6 },
      "difference.read-current": { startLine: 7, endLine: 8 },
      "difference.read-previous": { startLine: 8, endLine: 8 },
      "difference.subtract": { startLine: 8, endLine: 8 },
      "difference.write": { startLine: 8, endLine: 11 },
      "difference.sentinel": { startLine: 10, endLine: 10 },
      "update.validate": { startLine: 13, endLine: 13 },
      "update.start-boundary": { startLine: 14, endLine: 14 },
      "update.cancel-boundary": { startLine: 15, endLine: 15 },
      "update.commit": { startLine: 14, endLine: 16 },
      "reconstruction.initialize": { startLine: 18, endLine: 19 },
      "reconstruction.read": { startLine: 21, endLine: 21 },
      "reconstruction.accumulate": { startLine: 21, endLine: 21 },
      "reconstruction.write": { startLine: 22, endLine: 22 },
    },
  },
  {
    language: "cpp",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `#include <cstdint>
#include <vector>

std::vector<int64_t> buildPaddedDifference(const std::vector<int64_t>& a) {
    size_t n = a.size();
    std::vector<int64_t> d(n + 1, 0);
    if (n == 0) return d;
    d[0] = a[0];
    for (size_t i = 1; i < n; ++i) d[i] = a[i] - a[i - 1];
    d[n] = -a[n - 1];
    return d;
}

void paddedRangeAdd(std::vector<int64_t>& d, size_t left, size_t right, int64_t delta) {
    d[left] += delta;
    d[right + 1] -= delta;
}

std::vector<int64_t> reconstructDifference(const std::vector<int64_t>& d, size_t n) {
    std::vector<int64_t> out(n);
    int64_t running = 0;
    for (size_t i = 0; i < n; ++i) {
        running += d[i];
        out[i] = running;
    }
    return out;
}`,
    locations: {
      "difference.allocate": { startLine: 4, endLine: 6 },
      "difference.initialize": { startLine: 7, endLine: 8 },
      "difference.read-current": { startLine: 9, endLine: 9 },
      "difference.read-previous": { startLine: 9, endLine: 9 },
      "difference.subtract": { startLine: 9, endLine: 9 },
      "difference.write": { startLine: 9, endLine: 11 },
      "difference.sentinel": { startLine: 10, endLine: 10 },
      "update.validate": { startLine: 14, endLine: 14 },
      "update.start-boundary": { startLine: 15, endLine: 15 },
      "update.cancel-boundary": { startLine: 16, endLine: 16 },
      "update.commit": { startLine: 15, endLine: 17 },
      "reconstruction.initialize": { startLine: 19, endLine: 21 },
      "reconstruction.read": { startLine: 23, endLine: 23 },
      "reconstruction.accumulate": { startLine: 23, endLine: 23 },
      "reconstruction.write": { startLine: 24, endLine: 24 },
    },
  },
  {
    language: "java",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `public final class DifferenceArray {
    public static long[] buildPaddedDifference(long[] a) {
        int n = a.length;
        long[] d = new long[n + 1];
        if (n == 0) return d;
        d[0] = a[0];
        for (int i = 1; i < n; i++) d[i] = a[i] - a[i - 1];
        d[n] = -a[n - 1];
        return d;
    }

    public static void paddedRangeAdd(long[] d, int left, int right, long delta) {
        d[left] += delta;
        d[right + 1] -= delta;
    }

    public static long[] reconstruct(long[] d, int n) {
        long[] out = new long[n];
        long running = 0;
        for (int i = 0; i < n; i++) {
            running += d[i];
            out[i] = running;
        }
        return out;
    }
}`,
    locations: {
      "difference.allocate": { startLine: 2, endLine: 4 },
      "difference.initialize": { startLine: 5, endLine: 6 },
      "difference.read-current": { startLine: 7, endLine: 7 },
      "difference.read-previous": { startLine: 7, endLine: 7 },
      "difference.subtract": { startLine: 7, endLine: 7 },
      "difference.write": { startLine: 7, endLine: 9 },
      "difference.sentinel": { startLine: 8, endLine: 8 },
      "update.validate": { startLine: 12, endLine: 12 },
      "update.start-boundary": { startLine: 13, endLine: 13 },
      "update.cancel-boundary": { startLine: 14, endLine: 14 },
      "update.commit": { startLine: 13, endLine: 15 },
      "reconstruction.initialize": { startLine: 17, endLine: 19 },
      "reconstruction.read": { startLine: 21, endLine: 21 },
      "reconstruction.accumulate": { startLine: 21, endLine: 21 },
      "reconstruction.write": { startLine: 22, endLine: 22 },
    },
  },
] as const
