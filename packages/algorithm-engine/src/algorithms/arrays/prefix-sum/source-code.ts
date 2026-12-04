import type {
  SourceCodeDefinition,
  SupportedLanguage,
} from "../../../core/contracts"

export const PREFIX_SUM_SOURCE_CODE: Readonly<
  Record<SupportedLanguage, SourceCodeDefinition>
> = {
  pseudocode: {
    language: "pseudocode",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `function buildExclusive(A[0..n-1]):
  allocate P[0..n]
  P[0] = 0
  for i = 0 to n - 1:
    P[i + 1] = P[i] + A[i]
  return P

function rangeSumExclusive(P, L, R):
  validate 0 <= L <= R < n
  rightVal = P[R + 1]
  leftVal = P[L]
  return rightVal - leftVal

function countSubarraysEqualsK(A, K):
  freq = empty map; freq[0] = 1
  prefix = 0; count = 0
  for x in A:
    prefix = prefix + x
    required = prefix - K
    count = count + (freq[required] ?? 0)
    freq[prefix] = (freq[prefix] ?? 0) + 1
  return count

function buildAndQueryMatrix(M[r][c], t, l, b, rightCol):
  allocate zero-filled P[r+1][c+1]
  for i = 0 to r - 1:
    for j = 0 to c - 1:
      P[i+1][j+1] = M[i][j] + P[i][j+1] + P[i+1][j] - P[i][j]
  return P[b+1][rightCol+1] - P[t][rightCol+1] - P[b+1][l] + P[t][l]`,
    locations: {
      "prefix.allocate": { startLine: 2, endLine: 2 },
      "prefix.sentinel": { startLine: 3, endLine: 3 },
      "prefix.read-input": { startLine: 4, endLine: 5 },
      "prefix.read-previous": { startLine: 5, endLine: 5 },
      "prefix.add": { startLine: 5, endLine: 5 },
      "prefix.write": { startLine: 5, endLine: 5 },
      "prefix.complete": { startLine: 6, endLine: 6 },
      "query.validate": { startLine: 9, endLine: 9 },
      "query.read-right": { startLine: 10, endLine: 10 },
      "query.read-left": { startLine: 11, endLine: 11 },
      "query.subtract": { startLine: 12, endLine: 12 },
      "query.return": { startLine: 12, endLine: 12 },
      "subarray.initialize-map": { startLine: 15, endLine: 15 },
      "subarray.update-prefix": { startLine: 18, endLine: 18 },
      "subarray.required-prefix": { startLine: 19, endLine: 19 },
      "subarray.lookup": { startLine: 20, endLine: 20 },
      "subarray.add-matches": { startLine: 20, endLine: 20 },
      "subarray.update-frequency": { startLine: 21, endLine: 21 },
      "subarray.return": { startLine: 22, endLine: 22 },
      "matrix.allocate": { startLine: 25, endLine: 25 },
      "matrix.read-above": { startLine: 28, endLine: 28 },
      "matrix.read-left": { startLine: 28, endLine: 28 },
      "matrix.read-overlap": { startLine: 28, endLine: 28 },
      "matrix.compute": { startLine: 28, endLine: 28 },
      "matrix.write": { startLine: 28, endLine: 28 },
      "matrix.query": { startLine: 29, endLine: 29 },
    },
  },
  typescript: {
    language: "typescript",
    version: 1,
    executionSupport: "canonical",
    source: `export function buildExclusive(a: readonly number[]): number[] {
  const p = new Array<number>(a.length + 1);
  p[0] = 0;
  for (let i = 0; i < a.length; i++) {
    p[i + 1] = p[i]! + a[i]!;
  }
  return p;
}

export function exclusiveRangeSum(p: readonly number[], l: number, r: number): number {
  const rightVal = p[r + 1]!;
  const leftVal = p[l]!;
  return rightVal - leftVal;
}

export function countSubarrays(a: readonly number[], k: number): number {
  const freq = new Map<number, number>([[0, 1]]);
  let prefix = 0;
  let count = 0;
  for (const val of a) {
    prefix += val;
    const required = prefix - k;
    count += freq.get(required) ?? 0;
    freq.set(prefix, (freq.get(prefix) ?? 0) + 1);
  }
  return count;
}

export function matrixPrefixSum(
  m: readonly (readonly number[])[],
  t: number, l: number, b: number, r: number,
): number {
  const rows = m.length;
  const cols = rows === 0 ? 0 : m[0]!.length;
  const p = Array.from({ length: rows + 1 }, () => new Array<number>(cols + 1).fill(0));
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      p[i + 1]![j + 1] = m[i]![j]! + p[i]![j + 1]! + p[i + 1]![j]! - p[i]![j]!;
    }
  }
  return p[b + 1]![r + 1]! - p[t]![r + 1]! - p[b + 1]![l]! + p[t]![l]!;
}`,
    locations: {
      "prefix.allocate": { startLine: 2, endLine: 2 },
      "prefix.sentinel": { startLine: 3, endLine: 3 },
      "prefix.read-input": { startLine: 5, endLine: 5 },
      "prefix.read-previous": { startLine: 5, endLine: 5 },
      "prefix.add": { startLine: 5, endLine: 5 },
      "prefix.write": { startLine: 5, endLine: 5 },
      "prefix.complete": { startLine: 7, endLine: 7 },
      "query.validate": { startLine: 10, endLine: 10 },
      "query.read-right": { startLine: 11, endLine: 11 },
      "query.read-left": { startLine: 12, endLine: 12 },
      "query.subtract": { startLine: 13, endLine: 13 },
      "query.return": { startLine: 13, endLine: 13 },
      "subarray.initialize-map": { startLine: 17, endLine: 17 },
      "subarray.update-prefix": { startLine: 21, endLine: 21 },
      "subarray.required-prefix": { startLine: 22, endLine: 22 },
      "subarray.lookup": { startLine: 23, endLine: 23 },
      "subarray.add-matches": { startLine: 23, endLine: 23 },
      "subarray.update-frequency": { startLine: 24, endLine: 24 },
      "subarray.return": { startLine: 26, endLine: 26 },
      "matrix.allocate": { startLine: 35, endLine: 35 },
      "matrix.read-above": { startLine: 38, endLine: 38 },
      "matrix.read-left": { startLine: 38, endLine: 38 },
      "matrix.read-overlap": { startLine: 38, endLine: 38 },
      "matrix.compute": { startLine: 38, endLine: 38 },
      "matrix.write": { startLine: 38, endLine: 38 },
      "matrix.query": { startLine: 41, endLine: 41 },
    },
  },
  javascript: {
    language: "javascript",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `export function buildExclusive(a) {
  const p = new Array(a.length + 1);
  p[0] = 0;
  for (let i = 0; i < a.length; i++) {
    p[i + 1] = p[i] + a[i];
  }
  return p;
}

export function rangeSum(p, left, right) {
  const rightVal = p[right + 1];
  const leftVal = p[left];
  return rightVal - leftVal;
}

export function countSubarrays(a, k) {
  const freq = new Map([[0, 1]]);
  let prefix = 0, count = 0;
  for (const val of a) {
    prefix += val;
    const required = prefix - k;
    count += freq.get(required) ?? 0;
    freq.set(prefix, (freq.get(prefix) ?? 0) + 1);
  }
  return count;
}

export function rectangleSum(m, t, l, b, r) {
  const rows = m.length, cols = rows ? m[0].length : 0;
  const p = Array.from({ length: rows + 1 }, () => new Array(cols + 1).fill(0));
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      p[i + 1][j + 1] = m[i][j] + p[i][j + 1] + p[i + 1][j] - p[i][j];
    }
  }
  return p[b + 1][r + 1] - p[t][r + 1] - p[b + 1][l] + p[t][l];
}`,
    locations: {
      "prefix.allocate": { startLine: 2, endLine: 2 },
      "prefix.sentinel": { startLine: 3, endLine: 3 },
      "prefix.read-input": { startLine: 5, endLine: 5 },
      "prefix.read-previous": { startLine: 5, endLine: 5 },
      "prefix.add": { startLine: 5, endLine: 5 },
      "prefix.write": { startLine: 5, endLine: 5 },
      "prefix.complete": { startLine: 7, endLine: 7 },
      "query.validate": { startLine: 10, endLine: 10 },
      "query.read-right": { startLine: 11, endLine: 11 },
      "query.read-left": { startLine: 12, endLine: 12 },
      "query.subtract": { startLine: 13, endLine: 13 },
      "query.return": { startLine: 13, endLine: 13 },
      "subarray.initialize-map": { startLine: 17, endLine: 17 },
      "subarray.update-prefix": { startLine: 20, endLine: 20 },
      "subarray.required-prefix": { startLine: 21, endLine: 21 },
      "subarray.lookup": { startLine: 22, endLine: 22 },
      "subarray.add-matches": { startLine: 22, endLine: 22 },
      "subarray.update-frequency": { startLine: 23, endLine: 23 },
      "subarray.return": { startLine: 25, endLine: 25 },
      "matrix.allocate": { startLine: 30, endLine: 30 },
      "matrix.read-above": { startLine: 33, endLine: 33 },
      "matrix.read-left": { startLine: 33, endLine: 33 },
      "matrix.read-overlap": { startLine: 33, endLine: 33 },
      "matrix.compute": { startLine: 33, endLine: 33 },
      "matrix.write": { startLine: 33, endLine: 33 },
      "matrix.query": { startLine: 36, endLine: 36 },
    },
  },
  python: {
    language: "python",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `def build_exclusive(a: list[int]) -> list[int]:
    p = [0] * (len(a) + 1)
    p[0] = 0
    for i, val in enumerate(a):
        p[i + 1] = p[i] + val
    return p

def range_sum(p: list[int], left: int, right: int) -> int:
    right_val = p[right + 1]
    left_val = p[left]
    return right_val - left_val

def count_subarrays(a: list[int], k: int) -> int:
    freq: dict[int, int] = {0: 1}
    prefix = 0
    count = 0
    for val in a:
        prefix += val
        required = prefix - k
        count += freq.get(required, 0)
        freq[prefix] = freq.get(prefix, 0) + 1
    return count

def rectangle_sum(m: list[list[int]], t: int, l: int, b: int, r: int) -> int:
    rows, cols = len(m), len(m[0]) if m else 0
    p = [[0] * (cols + 1) for _ in range(rows + 1)]
    for i in range(rows):
        for j in range(cols):
            p[i + 1][j + 1] = m[i][j] + p[i][j + 1] + p[i + 1][j] - p[i][j]
    return p[b + 1][r + 1] - p[t][r + 1] - p[b + 1][l] + p[t][l]`,
    locations: {
      "prefix.allocate": { startLine: 2, endLine: 2 },
      "prefix.sentinel": { startLine: 3, endLine: 3 },
      "prefix.read-input": { startLine: 4, endLine: 5 },
      "prefix.read-previous": { startLine: 5, endLine: 5 },
      "prefix.add": { startLine: 5, endLine: 5 },
      "prefix.write": { startLine: 5, endLine: 5 },
      "prefix.complete": { startLine: 6, endLine: 6 },
      "query.validate": { startLine: 8, endLine: 8 },
      "query.read-right": { startLine: 9, endLine: 9 },
      "query.read-left": { startLine: 10, endLine: 10 },
      "query.subtract": { startLine: 11, endLine: 11 },
      "query.return": { startLine: 11, endLine: 11 },
      "subarray.initialize-map": { startLine: 14, endLine: 14 },
      "subarray.update-prefix": { startLine: 18, endLine: 18 },
      "subarray.required-prefix": { startLine: 19, endLine: 19 },
      "subarray.lookup": { startLine: 20, endLine: 20 },
      "subarray.add-matches": { startLine: 20, endLine: 20 },
      "subarray.update-frequency": { startLine: 21, endLine: 21 },
      "subarray.return": { startLine: 22, endLine: 22 },
      "matrix.allocate": { startLine: 26, endLine: 26 },
      "matrix.read-above": { startLine: 29, endLine: 29 },
      "matrix.read-left": { startLine: 29, endLine: 29 },
      "matrix.read-overlap": { startLine: 29, endLine: 29 },
      "matrix.compute": { startLine: 29, endLine: 29 },
      "matrix.write": { startLine: 29, endLine: 29 },
      "matrix.query": { startLine: 30, endLine: 30 },
    },
  },
  c: {
    language: "c",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `#include <stddef.h>
#include <stdint.h>

void build_exclusive(const int64_t *a, size_t n, int64_t *p) {
    p[0] = 0;
    for (size_t i = 0; i < n; i++) {
        p[i + 1] = p[i] + a[i];
    }
}

int64_t range_sum(const int64_t *p, size_t left, size_t right) {
    int64_t right_val = p[right + 1];
    int64_t left_val = p[left];
    return right_val - left_val;
}

/* Open-addressed hash-map interface expected for subarray_sum_equals_k */
typedef struct { int64_t key; int64_t count; int used; } PrefixBucket;
int64_t freq_get(const PrefixBucket *tbl, size_t cap, int64_t key);
void freq_inc(PrefixBucket *tbl, size_t cap, int64_t key);

int64_t count_subarrays(const int64_t *a, size_t n, int64_t k, PrefixBucket *tbl, size_t cap) {
    freq_inc(tbl, cap, 0);
    int64_t prefix = 0, total = 0;
    for (size_t i = 0; i < n; i++) {
        prefix += a[i];
        int64_t required = prefix - k;
        total += freq_get(tbl, cap, required);
        freq_inc(tbl, cap, prefix);
    }
    return total;
}

int64_t matrix_rect(size_t rows, size_t cols, int64_t p[rows + 1][cols + 1],
                    size_t t, size_t l, size_t b, size_t r) {
    return p[b + 1][r + 1] - p[t][r + 1] - p[b + 1][l] + p[t][l];
}`,
    locations: {
      "prefix.allocate": { startLine: 4, endLine: 4 },
      "prefix.sentinel": { startLine: 5, endLine: 5 },
      "prefix.read-input": { startLine: 7, endLine: 7 },
      "prefix.read-previous": { startLine: 7, endLine: 7 },
      "prefix.add": { startLine: 7, endLine: 7 },
      "prefix.write": { startLine: 7, endLine: 7 },
      "prefix.complete": { startLine: 9, endLine: 9 },
      "query.validate": { startLine: 11, endLine: 11 },
      "query.read-right": { startLine: 12, endLine: 12 },
      "query.read-left": { startLine: 13, endLine: 13 },
      "query.subtract": { startLine: 14, endLine: 14 },
      "query.return": { startLine: 14, endLine: 14 },
      "subarray.initialize-map": { startLine: 23, endLine: 23 },
      "subarray.update-prefix": { startLine: 26, endLine: 26 },
      "subarray.required-prefix": { startLine: 27, endLine: 27 },
      "subarray.lookup": { startLine: 28, endLine: 28 },
      "subarray.add-matches": { startLine: 28, endLine: 28 },
      "subarray.update-frequency": { startLine: 29, endLine: 29 },
      "subarray.return": { startLine: 31, endLine: 31 },
      "matrix.allocate": { startLine: 34, endLine: 34 },
      "matrix.read-above": { startLine: 36, endLine: 36 },
      "matrix.read-left": { startLine: 36, endLine: 36 },
      "matrix.read-overlap": { startLine: 36, endLine: 36 },
      "matrix.compute": { startLine: 36, endLine: 36 },
      "matrix.write": { startLine: 36, endLine: 36 },
      "matrix.query": { startLine: 36, endLine: 36 },
    },
  },
  cpp: {
    language: "cpp",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `#include <cstddef>
#include <cstdint>
#include <unordered_map>
#include <vector>

std::vector<long long> buildExclusive(const std::vector<int>& a) {
    std::vector<long long> p(a.size() + 1, 0);
    p[0] = 0;
    for (std::size_t i = 0; i < a.size(); ++i) {
        p[i + 1] = p[i] + a[i];
    }
    return p;
}

long long rangeSum(const std::vector<long long>& p, std::size_t l, std::size_t r) {
    long long rightVal = p[r + 1];
    long long leftVal = p[l];
    return rightVal - leftVal;
}

long long countSubarrays(const std::vector<int>& a, long long k) {
    std::unordered_map<long long, long long> freq{{0, 1}};
    long long prefix = 0, count = 0;
    for (int val : a) {
        prefix += val;
        long long required = prefix - k;
        if (auto it = freq.find(required); it != freq.end()) count += it->second;
        ++freq[prefix];
    }
    return count;
}

long long rectangleSum(const std::vector<std::vector<int>>& m, int t, int l, int b, int r) {
    int rows = static_cast<int>(m.size()), cols = rows ? static_cast<int>(m[0].size()) : 0;
    std::vector<std::vector<long long>> p(rows + 1, std::vector<long long>(cols + 1, 0));
    for (int i = 0; i < rows; ++i)
        for (int j = 0; j < cols; ++j)
            p[i + 1][j + 1] = m[i][j] + p[i][j + 1] + p[i + 1][j] - p[i][j];
    return p[b + 1][r + 1] - p[t][r + 1] - p[b + 1][l] + p[t][l];
}`,
    locations: {
      "prefix.allocate": { startLine: 7, endLine: 7 },
      "prefix.sentinel": { startLine: 8, endLine: 8 },
      "prefix.read-input": { startLine: 10, endLine: 10 },
      "prefix.read-previous": { startLine: 10, endLine: 10 },
      "prefix.add": { startLine: 10, endLine: 10 },
      "prefix.write": { startLine: 10, endLine: 10 },
      "prefix.complete": { startLine: 12, endLine: 12 },
      "query.validate": { startLine: 15, endLine: 15 },
      "query.read-right": { startLine: 16, endLine: 16 },
      "query.read-left": { startLine: 17, endLine: 17 },
      "query.subtract": { startLine: 18, endLine: 18 },
      "query.return": { startLine: 18, endLine: 18 },
      "subarray.initialize-map": { startLine: 22, endLine: 22 },
      "subarray.update-prefix": { startLine: 25, endLine: 25 },
      "subarray.required-prefix": { startLine: 26, endLine: 26 },
      "subarray.lookup": { startLine: 27, endLine: 27 },
      "subarray.add-matches": { startLine: 27, endLine: 27 },
      "subarray.update-frequency": { startLine: 28, endLine: 28 },
      "subarray.return": { startLine: 30, endLine: 30 },
      "matrix.allocate": { startLine: 35, endLine: 35 },
      "matrix.read-above": { startLine: 38, endLine: 38 },
      "matrix.read-left": { startLine: 38, endLine: 38 },
      "matrix.read-overlap": { startLine: 38, endLine: 38 },
      "matrix.compute": { startLine: 38, endLine: 38 },
      "matrix.write": { startLine: 38, endLine: 38 },
      "matrix.query": { startLine: 39, endLine: 39 },
    },
  },
  java: {
    language: "java",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `import java.util.HashMap;
import java.util.Map;

public final class PrefixSum {
    public static long[] buildExclusive(int[] a) {
        long[] p = new long[a.length + 1];
        p[0] = 0L;
        for (int i = 0; i < a.length; i++) {
            p[i + 1] = p[i] + a[i];
        }
        return p;
    }

    public static long rangeSum(long[] p, int left, int right) {
        long rightVal = p[right + 1];
        long leftVal = p[left];
        return rightVal - leftVal;
    }

    public static long countSubarrays(int[] a, long k) {
        Map<Long, Long> freq = new HashMap<>();
        freq.put(0L, 1L);
        long prefix = 0L, count = 0L;
        for (int val : a) {
            prefix += val;
            long required = prefix - k;
            count += freq.getOrDefault(required, 0L);
            freq.put(prefix, freq.getOrDefault(prefix, 0L) + 1L);
        }
        return count;
    }

    public static long rectangleSum(int[][] m, int t, int l, int b, int r) {
        int rows = m.length, cols = rows == 0 ? 0 : m[0].length;
        long[][] p = new long[rows + 1][cols + 1];
        for (int i = 0; i < rows; i++) {
            for (int j = 0; j < cols; j++) {
                p[i + 1][j + 1] = m[i][j] + p[i][j + 1] + p[i + 1][j] - p[i][j];
            }
        }
        return p[b + 1][r + 1] - p[t][r + 1] - p[b + 1][l] + p[t][l];
    }
}`,
    locations: {
      "prefix.allocate": { startLine: 6, endLine: 6 },
      "prefix.sentinel": { startLine: 7, endLine: 7 },
      "prefix.read-input": { startLine: 9, endLine: 9 },
      "prefix.read-previous": { startLine: 9, endLine: 9 },
      "prefix.add": { startLine: 9, endLine: 9 },
      "prefix.write": { startLine: 9, endLine: 9 },
      "prefix.complete": { startLine: 11, endLine: 11 },
      "query.validate": { startLine: 14, endLine: 14 },
      "query.read-right": { startLine: 15, endLine: 15 },
      "query.read-left": { startLine: 16, endLine: 16 },
      "query.subtract": { startLine: 17, endLine: 17 },
      "query.return": { startLine: 17, endLine: 17 },
      "subarray.initialize-map": { startLine: 22, endLine: 22 },
      "subarray.update-prefix": { startLine: 25, endLine: 25 },
      "subarray.required-prefix": { startLine: 26, endLine: 26 },
      "subarray.lookup": { startLine: 27, endLine: 27 },
      "subarray.add-matches": { startLine: 27, endLine: 27 },
      "subarray.update-frequency": { startLine: 28, endLine: 28 },
      "subarray.return": { startLine: 30, endLine: 30 },
      "matrix.allocate": { startLine: 35, endLine: 35 },
      "matrix.read-above": { startLine: 38, endLine: 38 },
      "matrix.read-left": { startLine: 38, endLine: 38 },
      "matrix.read-overlap": { startLine: 38, endLine: 38 },
      "matrix.compute": { startLine: 38, endLine: 38 },
      "matrix.write": { startLine: 38, endLine: 38 },
      "matrix.query": { startLine: 41, endLine: 41 },
    },
  },
}
