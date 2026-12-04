import type { SourceCodeDefinition } from "../../../core/contracts"

export const slidingWindowSourceCode: readonly SourceCodeDefinition[] = [
  {
    language: "typescript",
    version: 1,
    executionSupport: "canonical",
    source: `export function maxFixedWindowSum(a: readonly number[], k: number): number {
  let sum = 0;
  for (let i = 0; i < k; i++) sum += a[i]!;
  let best = sum;
  for (let right = k; right < a.length; right++) {
    sum = sum - a[right - k]! + a[right]!;
    if (sum > best) best = sum;
  }
  return best;
}

export function longestUniqueSubstring(input: string): number {
  const symbols = Array.from(input);
  const lastSeen = new Map<string, number>();
  let left = 0, best = 0;
  for (let right = 0; right < symbols.length; right++) {
    const ch = symbols[right]!;
    const prev = lastSeen.get(ch);
    if (prev !== undefined && prev >= left) left = prev + 1;
    lastSeen.set(ch, right);
    best = Math.max(best, right - left + 1);
  }
  return best;
}

export function slidingWindowMax(a: readonly number[], k: number): number[] {
  const out: number[] = [];
  const q = new Int32Array(k);
  let head = 0, count = 0;
  for (let right = 0; right < a.length; right++) {
    const left = right - k + 1;
    while (count > 0 && q[head]! < left) {
      head = (head + 1) % k;
      count--;
    }
    while (count > 0 && a[q[(head + count - 1) % k]!]! <= a[right]!) {
      count--;
    }
    q[(head + count) % k] = right;
    count++;
    if (right >= k - 1) out.push(a[q[head]!]!);
  }
  return out;
}`,
    locations: {
      "window.initialize": { startLine: 1, endLine: 2 },
      "sum.initialize": { startLine: 3, endLine: 3 },
      "sum.subtract": { startLine: 6, endLine: 6 },
      "sum.add": { startLine: 6, endLine: 7 },
      "window.evaluate": { startLine: 7, endLine: 8 },
      "substring.jump-left": { startLine: 19, endLine: 19 },
      "substring.update-last-seen": { startLine: 20, endLine: 21 },
      "deque.expire": { startLine: 31, endLine: 34 },
      "deque.pop-back": { startLine: 35, endLine: 37 },
      "deque.push": { startLine: 38, endLine: 39 },
      "deque.emit-front": { startLine: 40, endLine: 40 },
    },
  },
  {
    language: "pseudocode",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `function maxFixedWindowSum(A, k):
  sum <- 0
  for i <- 0 to k - 1:
    sum <- sum + A[i]
  best <- sum
  for right <- k to length(A) - 1:
    sum <- sum - A[right - k] + A[right]
    best <- max(best, sum)
  return best`,
    locations: {
      "window.initialize": { startLine: 1, endLine: 2 },
      "sum.initialize": { startLine: 3, endLine: 4 },
      "sum.add": { startLine: 6, endLine: 8 },
      "window.evaluate": { startLine: 8, endLine: 9 },
    },
  },
  {
    language: "javascript",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `function maxFixedWindowSum(a, k) {
  let sum = 0;
  for (let i = 0; i < k; i++) sum += a[i];
  let best = sum;
  for (let right = k; right < a.length; right++) {
    sum = sum - a[right - k] + a[right];
    if (sum > best) best = sum;
  }
  return best;
}`,
    locations: {
      "window.initialize": { startLine: 1, endLine: 2 },
      "sum.initialize": { startLine: 3, endLine: 3 },
      "sum.add": { startLine: 5, endLine: 7 },
      "window.evaluate": { startLine: 7, endLine: 8 },
    },
  },
  {
    language: "python",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `from collections import deque

def max_fixed_window_sum(a: list[int], k: int) -> int:
    window_sum = sum(a[:k])
    best = window_sum
    for right in range(k, len(a)):
        window_sum = window_sum - a[right - k] + a[right]
        if window_sum > best:
            best = window_sum
    return best

def sliding_window_max(a: list[int], k: int) -> list[int]:
    dq: deque[int] = deque()
    out: list[int] = []
    for right, incoming in enumerate(a):
        left = right - k + 1
        while dq and dq[0] < left:
            dq.popleft()
        while dq and a[dq[-1]] <= incoming:
            dq.pop()
        dq.append(right)
        if right >= k - 1:
            out.append(a[dq[0]])
    return out`,
    locations: {
      "window.initialize": { startLine: 3, endLine: 4 },
      "sum.initialize": { startLine: 4, endLine: 4 },
      "sum.add": { startLine: 6, endLine: 9 },
      "deque.expire": { startLine: 17, endLine: 18 },
      "deque.pop-back": { startLine: 19, endLine: 20 },
      "deque.push": { startLine: 21, endLine: 21 },
      "deque.emit-front": { startLine: 22, endLine: 23 },
    },
  },
  {
    language: "c",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `/* ASCII / byte-stream C reference implementation */
long long max_fixed_window_sum(const int *a, int n, int k) {
    long long sum = 0;
    for (int i = 0; i < k; i++) sum += a[i];
    long long best = sum;
    for (int right = k; right < n; right++) {
        sum = sum - a[right - k] + a[right];
        if (sum > best) best = sum;
    }
    return best;
}`,
    locations: {
      "window.initialize": { startLine: 2, endLine: 3 },
      "sum.initialize": { startLine: 4, endLine: 4 },
      "sum.add": { startLine: 6, endLine: 8 },
      "window.evaluate": { startLine: 8, endLine: 9 },
    },
  },
  {
    language: "cpp",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `// ASCII byte reference; UTF-8 strings should decode code points explicitly.
#include <vector>
#include <deque>
#include <algorithm>

long long maxFixedWindowSum(const std::vector<int>& a, int k) {
    long long sum = 0;
    for (int i = 0; i < k; ++i) sum += a[i];
    long long best = sum;
    for (int right = k; right < static_cast<int>(a.size()); ++right) {
        sum = sum - a[right - k] + a[right];
        best = std::max(best, sum);
    }
    return best;
}

std::vector<int> slidingWindowMax(const std::vector<int>& a, int k) {
    std::deque<int> dq;
    std::vector<int> out;
    for (int right = 0; right < static_cast<int>(a.size()); ++right) {
        while (!dq.empty() && dq.front() < right - k + 1) dq.pop_front();
        while (!dq.empty() && a[dq.back()] <= a[right]) dq.pop_back();
        dq.push_back(right);
        if (right >= k - 1) out.push_back(a[dq.front()]);
    }
    return out;
}`,
    locations: {
      "window.initialize": { startLine: 6, endLine: 7 },
      "sum.initialize": { startLine: 8, endLine: 8 },
      "sum.add": { startLine: 10, endLine: 13 },
      "deque.expire": { startLine: 21, endLine: 21 },
      "deque.pop-back": { startLine: 22, endLine: 22 },
      "deque.push": { startLine: 23, endLine: 23 },
      "deque.emit-front": { startLine: 24, endLine: 24 },
    },
  },
  {
    language: "java",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `import java.util.ArrayDeque;
import java.util.Deque;

public final class SlidingWindow {
    public static long maxFixedSum(int[] a, int k) {
        long sum = 0;
        for (int i = 0; i < k; i++) sum += a[i];
        long best = sum;
        for (int right = k; right < a.length; right++) {
            sum = sum - a[right - k] + a[right];
            if (sum > best) best = sum;
        }
        return best;
    }

    public static int[] maxSlidingWindow(int[] a, int k) {
        int[] out = new int[a.length - k + 1];
        Deque<Integer> dq = new ArrayDeque<>(k);
        for (int right = 0; right < a.length; right++) {
            while (!dq.isEmpty() && dq.peekFirst() < right - k + 1) dq.pollFirst();
            while (!dq.isEmpty() && a[dq.peekLast()] <= a[right]) dq.pollLast();
            dq.offerLast(right);
            if (right >= k - 1) out[right - k + 1] = a[dq.peekFirst()];
        }
        return out;
    }
}`,
    locations: {
      "window.initialize": { startLine: 5, endLine: 6 },
      "sum.initialize": { startLine: 7, endLine: 7 },
      "sum.add": { startLine: 9, endLine: 11 },
      "deque.expire": { startLine: 20, endLine: 20 },
      "deque.pop-back": { startLine: 21, endLine: 21 },
      "deque.push": { startLine: 22, endLine: 22 },
      "deque.emit-front": { startLine: 23, endLine: 23 },
    },
  },
]
