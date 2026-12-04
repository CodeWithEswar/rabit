import type {
  SourceCodeDefinition,
  SupportedLanguage,
} from "../../../core/contracts"

const SHARED_MARKERS = {
  "suffix.allocate": { startLine: 2, endLine: 2 },
  "suffix.sentinel": { startLine: 3, endLine: 3 },
  "suffix.read-input": { startLine: 5, endLine: 5 },
  "suffix.read-next": { startLine: 5, endLine: 5 },
  "suffix.add": { startLine: 6, endLine: 6 },
  "suffix.write": { startLine: 6, endLine: 6 },
  "suffix.complete": { startLine: 7, endLine: 7 },
  "query.read-left": { startLine: 10, endLine: 10 },
  "query.read-right": { startLine: 10, endLine: 10 },
  "query.subtract": { startLine: 11, endLine: 11 },
  "query.return": { startLine: 11, endLine: 11 },
  "equilibrium.total": { startLine: 14, endLine: 14 },
  "equilibrium.compute-right": { startLine: 17, endLine: 17 },
  "equilibrium.compare": { startLine: 18, endLine: 18 },
  "equilibrium.record": { startLine: 18, endLine: 18 },
  "equilibrium.update-left": { startLine: 19, endLine: 19 },
  "partition.compute-left": { startLine: 23, endLine: 23 },
  "partition.compute-right": { startLine: 24, endLine: 24 },
  "partition.compare": { startLine: 25, endLine: 25 },
  "partition.update-best": { startLine: 26, endLine: 26 },
  "product.prefix.initialize": { startLine: 29, endLine: 29 },
  "product.prefix.write": { startLine: 31, endLine: 31 },
  "product.prefix.multiply": { startLine: 32, endLine: 32 },
  "product.suffix.initialize": { startLine: 33, endLine: 33 },
  "product.combine": { startLine: 35, endLine: 35 },
  "product.suffix.multiply": { startLine: 36, endLine: 36 },
}

export const SUFFIX_SUM_SOURCE_CODE: Readonly<
  Record<SupportedLanguage, SourceCodeDefinition>
> = {
  pseudocode: {
    language: "pseudocode",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `function buildPaddedSuffix(A[0..n-1]):
  allocate S[0..n]
  S[n] = 0
  for i = n - 1 down to 0:
    aVal = A[i]; nextVal = S[i + 1]
    S[i] = aVal + nextVal
  return S

function rangeSumPadded(S, L, R):
  leftS = S[L]; rightS = S[R + 1]
  return leftS - rightS

function equilibriumOptimized(A[0..n-1]):
  total = sum(A); left = 0; res = []
  for i = 0 to n - 1:
    value = A[i]
    right = total - left - value
    if left == right: res.push(i)
    left = left + value
  return res

function minPartitionDiff(A[0..n-1]):
  left = 0; best = Infinity
  for k = 1 to n - 1:
    left = left + A[k - 1]; right = total - left
    diff = abs(left - right)
    if diff < best: update best
  return best

function productExceptSelf(A[0..n-1]):
  prefix = 1
  for i = 0 to n - 1:
    result[i] = prefix; prefix = prefix * A[i]
  suffix = 1
  for i = n - 1 down to 0:
    result[i] = result[i] * suffix
    suffix = suffix * A[i]
  return result`,
    locations: SHARED_MARKERS,
  },
  typescript: {
    language: "typescript",
    version: 1,
    executionSupport: "canonical",
    source: `export function buildPaddedSuffix(a: readonly number[]): number[] {
  const n = a.length;
  const s = new Array<number>(n + 1);
  s[n] = 0;
  for (let i = n - 1; i >= 0; i--) {
    s[i] = a[i]! + s[i + 1]!;
  }
  return s;
}

export function suffixRangeSum(s: readonly number[], left: number, right: number): number {
  return s[left]! - s[right + 1]!;
}

export function equilibriumOptimized(a: readonly number[]): number[] {
  const total = a.reduce((acc, v) => acc + v, 0);
  let left = 0;
  const res: number[] = [];
  for (let i = 0; i < a.length; i++) {
    const right = total - left - a[i]!;
    if (left === right) res.push(i);
    left += a[i]!;
  }
  return res;
}

export function productExceptSelf(a: readonly bigint[]): bigint[] {
  const n = a.length;
  const result = new Array<bigint>(n);
  let prefix = 1n;
  for (let i = 0; i < n; i++) {
    result[i] = prefix;
    prefix *= a[i]!;
  }
  let suffix = 1n;
  for (let i = n - 1; i >= 0; i--) {
    result[i] = result[i]! * suffix;
    suffix *= a[i]!;
  }
  return result;
}`,
    locations: SHARED_MARKERS,
  },
  javascript: {
    language: "javascript",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `export function buildPaddedSuffix(a) {
  const n = a.length;
  const s = new Array(n + 1);
  s[n] = 0;
  for (let i = n - 1; i >= 0; i--) {
    s[i] = a[i] + s[i + 1];
  }
  return s;
}

export function productExceptSelf(a) {
  const n = a.length;
  const result = new Array(n);
  let prefix = 1n;
  for (let i = 0; i < n; i++) {
    result[i] = prefix;
    prefix *= BigInt(a[i]);
  }
  let suffix = 1n;
  for (let i = n - 1; i >= 0; i--) {
    result[i] *= suffix;
    suffix *= BigInt(a[i]);
  }
  return result;
}`,
    locations: SHARED_MARKERS,
  },
  python: {
    language: "python",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `def build_padded_suffix(a: list[int]) -> list[int]:
    n = len(a)
    s = [0] * (n + 1)
    for i in range(n - 1, -1, -1):
        s[i] = a[i] + s[i + 1]
    return s

def suffix_range_sum(s: list[int], left: int, right: int) -> int:
    return s[left] - s[right + 1]

def equilibrium_optimized(a: list[int]) -> list[int]:
    total = sum(a)
    left = 0
    result = []
    for i, val in enumerate(a):
        right = total - left - val
        if left == right:
            result.append(i)
        left += val
    return result

def product_except_self(a: list[int]) -> list[int]:
    n = len(a)
    res = [1] * n
    prefix = 1
    for i in range(n):
        res[i] = prefix
        prefix *= a[i]
    suffix = 1
    for i in range(n - 1, -1, -1):
        res[i] *= suffix
        suffix *= a[i]
    return res`,
    locations: SHARED_MARKERS,
  },
  c: {
    language: "c",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `/* C reference uses overflow-checked signed 64-bit arithmetic;
   arbitrary-magnitude products require GMP mpz_t in production. */
void build_padded_suffix(const int* a, int n, long long* s) {
    s[n] = 0;
    for (int i = n - 1; i >= 0; i--) {
        s[i] = (long long)a[i] + s[i + 1];
    }
}

long long suffix_range_sum(const long long* s, int left, int right) {
    return s[left] - s[right + 1];
}

int product_except_self_checked(const int* a, int n, __int128* out) {
    __int128 prefix = 1;
    for (int i = 0; i < n; i++) {
        out[i] = prefix;
        if (__builtin_mul_overflow(prefix, (__int128)a[i], &prefix)) return 0;
    }
    __int128 suffix = 1;
    for (int i = n - 1; i >= 0; i--) {
        if (__builtin_mul_overflow(out[i], suffix, &out[i])) return 0;
        if (__builtin_mul_overflow(suffix, (__int128)a[i], &suffix)) return 0;
    }
    return 1;
}`,
    locations: SHARED_MARKERS,
  },
  cpp: {
    language: "cpp",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `#include <vector>
#include <numeric>

std::vector<long long> buildPaddedSuffix(const std::vector<int>& a) {
    int n = static_cast<int>(a.size());
    std::vector<long long> s(n + 1, 0);
    for (int i = n - 1; i >= 0; --i) {
        s[i] = static_cast<long long>(a[i]) + s[i + 1];
    }
    return s;
}

// Product Except Self using checked __int128; replace with Boost.Multiprecision cpp_int for >38 digits.
bool productExceptSelf(const std::vector<int>& a, std::vector<__int128>& res) {
    int n = static_cast<int>(a.size());
    res.assign(n, 1);
    __int128 prefix = 1;
    for (int i = 0; i < n; ++i) {
        res[i] = prefix;
        if (__builtin_mul_overflow(prefix, static_cast<__int128>(a[i]), &prefix)) return false;
    }
    __int128 suffix = 1;
    for (int i = n - 1; i >= 0; --i) {
        if (__builtin_mul_overflow(res[i], suffix, &res[i])) return false;
        if (__builtin_mul_overflow(suffix, static_cast<__int128>(a[i]), &suffix)) return false;
    }
    return true;
}`,
    locations: SHARED_MARKERS,
  },
  java: {
    language: "java",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `import java.math.BigInteger;

public class SuffixSumKernels {
    public static long[] buildPaddedSuffix(int[] a) {
        int n = a.length;
        long[] s = new long[n + 1];
        s[n] = 0L;
        for (int i = n - 1; i >= 0; i--) {
            s[i] = a[i] + s[i + 1];
        }
        return s;
    }

    public static BigInteger[] productExceptSelf(int[] a) {
        int n = a.length;
        BigInteger[] result = new BigInteger[n];
        BigInteger prefix = BigInteger.ONE;
        for (int i = 0; i < n; i++) {
            result[i] = prefix;
            prefix = prefix.multiply(BigInteger.valueOf(a[i]));
        }
        BigInteger suffix = BigInteger.ONE;
        for (int i = n - 1; i >= 0; i--) {
            result[i] = result[i].multiply(suffix);
            suffix = suffix.multiply(BigInteger.valueOf(a[i]));
        }
        return result;
    }
}`,
    locations: SHARED_MARKERS,
  },
}
