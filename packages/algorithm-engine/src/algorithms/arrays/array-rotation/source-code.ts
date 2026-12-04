import type { SourceCodeDefinition } from "../../../core/contracts"

export const ARRAY_ROTATION_SOURCE_CODE: readonly SourceCodeDefinition[] = [
  {
    language: "pseudocode",
    version: 1,
    executionSupport: "canonical",
    source: `function rotateArray(A, n, distance, direction, strategy):
  if n < 2 then return NO_OP(A)
  k <- ((distance mod n) + n) mod n
  if k == 0 then return NO_OP(A)
  d <- (direction == "left") ? k : ((n - k) mod n)
  if strategy == "repeated-shift":
    for s <- 1 to k do
      temp <- captureEdge(A, direction)
      shiftInterior(A, direction)
      writeWraparound(A, direction, temp)
  else if strategy == "auxiliary-buffer":
    B <- allocateArray(capacity)
    for i <- 0 to n - 1 do
      src <- (i + d) mod n
      B[i] <- A[src]
    return B
  else if strategy == "reversal":
    if direction == "left":
      reverseRange(A, 0, k - 1); reverseRange(A, k, n - 1); reverseRange(A, 0, n - 1)
    else:
      reverseRange(A, 0, n - 1); reverseRange(A, 0, k - 1); reverseRange(A, k, n - 1)
  else: // juggling via Euclid GCD
    g <- gcd(n, d)
    for start <- 0 to g - 1 do
      temp <- A[start]; cur <- start
      loop:
        next <- (cur + d) mod n
        if next == start then break
        A[cur] <- A[next]; cur <- next
      A[cur] <- temp`,
    locations: {
      "validate.input": { startLine: 1, endLine: 2, label: "Validate array & inputs" },
      "check.no-op": { startLine: 2, endLine: 4, label: "Check trivial no-op" },
      "normalize.distance": { startLine: 3, endLine: 5, label: "Normalize k & effective left d" },
      "shift.capture": { startLine: 8, endLine: 8, label: "Capture edge into temp" },
      "shift.move": { startLine: 9, endLine: 9, label: "Shift interior elements" },
      "shift.wraparound": { startLine: 10, endLine: 10, label: "Restore temp at boundary" },
      "output.allocate": { startLine: 12, endLine: 12, label: "Allocate buffer B[C]" },
      "output.map-source": { startLine: 14, endLine: 14, label: "Compute src = (i + d) mod n" },
      "output.write": { startLine: 15, endLine: 15, label: "Write B[i] <- A[src]" },
      "reversal.phase.first": { startLine: 19, endLine: 21, label: "Reversal phase 1" },
      "reversal.phase.second": { startLine: 19, endLine: 21, label: "Reversal phase 2" },
      "reversal.phase.third": { startLine: 19, endLine: 21, label: "Reversal phase 3" },
      "reversal.swap.capture": { startLine: 19, endLine: 21, label: "Swap capture temp" },
      "reversal.swap.write-left": { startLine: 19, endLine: 21, label: "Write left slot" },
      "reversal.swap.write-right": { startLine: 19, endLine: 21, label: "Write right slot" },
      "gcd.initialize": { startLine: 23, endLine: 23, label: "Initialize Euclid GCD(n, d)" },
      "gcd.condition": { startLine: 23, endLine: 23, label: "Check b != 0" },
      "gcd.remainder": { startLine: 23, endLine: 23, label: "Compute a mod b" },
      "gcd.update": { startLine: 23, endLine: 23, label: "Advance (a, b)" },
      "gcd.return": { startLine: 23, endLine: 23, label: "Return GCD g" },
      "cycle.initialize": { startLine: 24, endLine: 24, label: "Start cycle [start]" },
      "cycle.capture": { startLine: 25, endLine: 25, label: "Capture A[start] into temp" },
      "cycle.next-index": { startLine: 27, endLine: 27, label: "Compute next = (cur + d) mod n" },
      "cycle.check-closure": { startLine: 28, endLine: 28, label: "Check next == start" },
      "cycle.copy": { startLine: 29, endLine: 29, label: "Copy A[next] into A[cur]" },
      "cycle.advance": { startLine: 29, endLine: 29, label: "Advance cur <- next" },
      "cycle.restore-temporary": { startLine: 30, endLine: 30, label: "Write closing temp to A[cur]" },
      "cycle.complete": { startLine: 30, endLine: 30, label: "Close cycle" },
      "return.result": { startLine: 16, endLine: 30, label: "Return rotated storage" },
    },
  },
  {
    language: "typescript",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `export function gcd(a: number, b: number): number {
  while (b !== 0) {
    const r = a % b;
    a = b;
    b = r;
  }
  return a;
}
export function positiveMod(value: number, n: number): number {
  return ((value % n) + n) % n;
}
export function rotateReversal(arr: number[], dist: number, dir: "left" | "right"): number[] {
  const n = arr.length;
  if (n < 2) return arr;
  const k = positiveMod(dist, n);
  if (k === 0) return arr;
  const rev = (l: number, r: number) => {
    while (l < r) { const t = arr[l]!; arr[l] = arr[r]!; arr[r] = t; l++; r--; }
  };
  if (dir === "left") { rev(0, k - 1); rev(k, n - 1); rev(0, n - 1); }
  else { rev(0, n - 1); rev(0, k - 1); rev(k, n - 1); }
  return arr;
}
export function rotateJuggling(arr: number[], d: number): number[] {
  const n = arr.length;
  if (n < 2 || d === 0) return arr;
  const g = gcd(n, d);
  for (let start = 0; start < g; start++) {
    const temp = arr[start]!; let cur = start;
    while (true) {
      const next = (cur + d) % n;
      if (next === start) break;
      arr[cur] = arr[next]!; cur = next;
    }
    arr[cur] = temp;
  }
  return arr;
}
export function rotateBuffer(arr: readonly number[], d: number): number[] {
  const n = arr.length; const out = new Array<number>(n);
  for (let i = 0; i < n; i++) out[i] = arr[(i + d) % n]!;
  return out;
}`,
    locations: {
      "validate.input": { startLine: 12, endLine: 13, label: "Validate array" },
      "check.no-op": { startLine: 14, endLine: 16, label: "Check no-op" },
      "normalize.distance": { startLine: 15, endLine: 15, label: "Normalize k" },
      "shift.capture": { startLine: 29, endLine: 29, label: "Capture temp" },
      "shift.move": { startLine: 33, endLine: 33, label: "Shift interior" },
      "shift.wraparound": { startLine: 35, endLine: 35, label: "Restore temp" },
      "output.allocate": { startLine: 40, endLine: 40, label: "Allocate out[]" },
      "output.map-source": { startLine: 41, endLine: 41, label: "Compute (i + d) % n" },
      "output.write": { startLine: 41, endLine: 41, label: "Write out[i]" },
      "reversal.phase.first": { startLine: 20, endLine: 21, label: "Reversal phase 1" },
      "reversal.phase.second": { startLine: 20, endLine: 21, label: "Reversal phase 2" },
      "reversal.phase.third": { startLine: 20, endLine: 21, label: "Reversal phase 3" },
      "reversal.swap.capture": { startLine: 18, endLine: 18, label: "Capture temp" },
      "reversal.swap.write-left": { startLine: 18, endLine: 18, label: "Write left" },
      "reversal.swap.write-right": { startLine: 18, endLine: 18, label: "Write right" },
      "gcd.initialize": { startLine: 1, endLine: 2, label: "Euclid init" },
      "gcd.condition": { startLine: 2, endLine: 2, label: "b !== 0" },
      "gcd.remainder": { startLine: 3, endLine: 3, label: "r = a % b" },
      "gcd.update": { startLine: 4, endLine: 5, label: "a = b; b = r" },
      "gcd.return": { startLine: 7, endLine: 7, label: "Return a" },
      "cycle.initialize": { startLine: 28, endLine: 28, label: "Loop cycle" },
      "cycle.capture": { startLine: 29, endLine: 29, label: "temp = arr[start]" },
      "cycle.next-index": { startLine: 31, endLine: 31, label: "next = (cur + d) % n" },
      "cycle.check-closure": { startLine: 32, endLine: 32, label: "if (next === start) break" },
      "cycle.copy": { startLine: 33, endLine: 33, label: "arr[cur] = arr[next]" },
      "cycle.advance": { startLine: 33, endLine: 33, label: "cur = next" },
      "cycle.restore-temporary": { startLine: 35, endLine: 35, label: "arr[cur] = temp" },
      "cycle.complete": { startLine: 35, endLine: 35, label: "Close cycle" },
      "return.result": { startLine: 22, endLine: 42, label: "Return result" },
    },
  },
  {
    language: "javascript",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `function gcd(a, b) {
  while (b !== 0) {
    const r = a % b; a = b; b = r;
  }
  return a;
}
function positiveMod(v, n) { return ((v % n) + n) % n; }
function rotateReversal(arr, dist, dir) {
  const n = arr.length;
  if (n < 2) return arr;
  const k = positiveMod(dist, n);
  if (k === 0) return arr;
  const rev = (l, r) => { while (l < r) { const t = arr[l]; arr[l] = arr[r]; arr[r] = t; l++; r--; } };
  if (dir === "left") { rev(0, k - 1); rev(k, n - 1); rev(0, n - 1); }
  else { rev(0, n - 1); rev(0, k - 1); rev(k, n - 1); }
  return arr;
}
function rotateJuggling(arr, d) {
  const n = arr.length;
  if (n < 2 || d === 0) return arr;
  const g = gcd(n, d);
  for (let start = 0; start < g; start++) {
    const temp = arr[start]; let cur = start;
    while (true) {
      const next = (cur + d) % n;
      if (next === start) break;
      arr[cur] = arr[next]; cur = next;
    }
    arr[cur] = temp;
  }
  return arr;
}`,
    locations: {
      "validate.input": { startLine: 8, endLine: 10, label: "Validate" },
      "check.no-op": { startLine: 10, endLine: 12, label: "No-op guard" },
      "normalize.distance": { startLine: 11, endLine: 11, label: "Normalize k" },
      "shift.capture": { startLine: 23, endLine: 23, label: "Capture" },
      "shift.move": { startLine: 27, endLine: 27, label: "Move" },
      "shift.wraparound": { startLine: 29, endLine: 29, label: "Wraparound" },
      "output.allocate": { startLine: 8, endLine: 8, label: "Buffer" },
      "output.map-source": { startLine: 25, endLine: 25, label: "Map index" },
      "output.write": { startLine: 27, endLine: 27, label: "Write" },
      "reversal.phase.first": { startLine: 14, endLine: 15, label: "Phase 1" },
      "reversal.phase.second": { startLine: 14, endLine: 15, label: "Phase 2" },
      "reversal.phase.third": { startLine: 14, endLine: 15, label: "Phase 3" },
      "reversal.swap.capture": { startLine: 13, endLine: 13, label: "Swap temp" },
      "reversal.swap.write-left": { startLine: 13, endLine: 13, label: "Write left" },
      "reversal.swap.write-right": { startLine: 13, endLine: 13, label: "Write right" },
      "gcd.initialize": { startLine: 1, endLine: 2, label: "GCD init" },
      "gcd.condition": { startLine: 2, endLine: 2, label: "b !== 0" },
      "gcd.remainder": { startLine: 3, endLine: 3, label: "Remainder" },
      "gcd.update": { startLine: 3, endLine: 3, label: "Update" },
      "gcd.return": { startLine: 5, endLine: 5, label: "Return g" },
      "cycle.initialize": { startLine: 22, endLine: 22, label: "Cycle loop" },
      "cycle.capture": { startLine: 23, endLine: 23, label: "Capture start" },
      "cycle.next-index": { startLine: 25, endLine: 25, label: "Next index" },
      "cycle.check-closure": { startLine: 26, endLine: 26, label: "Check closure" },
      "cycle.copy": { startLine: 27, endLine: 27, label: "Copy next" },
      "cycle.advance": { startLine: 27, endLine: 27, label: "Advance cur" },
      "cycle.restore-temporary": { startLine: 29, endLine: 29, label: "Restore temp" },
      "cycle.complete": { startLine: 29, endLine: 29, label: "Cycle closed" },
      "return.result": { startLine: 16, endLine: 31, label: "Return" },
    },
  },
  {
    language: "python",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `def gcd(a, b):
    while b != 0:
        a, b = b, a % b
    return a

# Canonical educational in-place kernels (unlike slicing arr[d:] + arr[:d] or collections.deque.rotate)
def rotate_reversal(arr, dist, direction="left"):
    n = len(arr)
    if n < 2:
        return arr
    k = ((dist % n) + n) % n
    if k == 0:
        return arr
    def rev(l, r):
        while l < r:
            arr[l], arr[r] = arr[r], arr[l]
            l += 1; r -= 1
    if direction == "left":
        rev(0, k - 1); rev(k, n - 1); rev(0, n - 1)
    else:
        rev(0, n - 1); rev(0, k - 1); rev(k, n - 1)
    return arr

def rotate_juggling(arr, d):
    n = len(arr)
    if n < 2 or d == 0:
        return arr
    g = gcd(n, d)
    for start in range(g):
        temp = arr[start]; cur = start
        while True:
            nxt = (cur + d) % n
            if nxt == start:
                break
            arr[cur] = arr[nxt]; cur = nxt
        arr[cur] = temp
    return arr`,
    locations: {
      "validate.input": { startLine: 7, endLine: 9, label: "Validate" },
      "check.no-op": { startLine: 9, endLine: 13, label: "No-op guard" },
      "normalize.distance": { startLine: 11, endLine: 11, label: "Normalize k" },
      "shift.capture": { startLine: 30, endLine: 30, label: "Capture" },
      "shift.move": { startLine: 35, endLine: 35, label: "Move" },
      "shift.wraparound": { startLine: 36, endLine: 36, label: "Restore" },
      "output.allocate": { startLine: 7, endLine: 7, label: "Alloc" },
      "output.map-source": { startLine: 32, endLine: 32, label: "Map" },
      "output.write": { startLine: 35, endLine: 35, label: "Write" },
      "reversal.phase.first": { startLine: 19, endLine: 21, label: "Phase 1" },
      "reversal.phase.second": { startLine: 19, endLine: 21, label: "Phase 2" },
      "reversal.phase.third": { startLine: 19, endLine: 21, label: "Phase 3" },
      "reversal.swap.capture": { startLine: 16, endLine: 16, label: "Swap" },
      "reversal.swap.write-left": { startLine: 16, endLine: 16, label: "Write left" },
      "reversal.swap.write-right": { startLine: 16, endLine: 16, label: "Write right" },
      "gcd.initialize": { startLine: 1, endLine: 2, label: "GCD init" },
      "gcd.condition": { startLine: 2, endLine: 2, label: "b != 0" },
      "gcd.remainder": { startLine: 3, endLine: 3, label: "Remainder" },
      "gcd.update": { startLine: 3, endLine: 3, label: "Update" },
      "gcd.return": { startLine: 4, endLine: 4, label: "Return a" },
      "cycle.initialize": { startLine: 29, endLine: 29, label: "Cycle loop" },
      "cycle.capture": { startLine: 30, endLine: 30, label: "Capture start" },
      "cycle.next-index": { startLine: 32, endLine: 32, label: "Next index" },
      "cycle.check-closure": { startLine: 33, endLine: 34, label: "Check closure" },
      "cycle.copy": { startLine: 35, endLine: 35, label: "Copy next" },
      "cycle.advance": { startLine: 35, endLine: 35, label: "Advance cur" },
      "cycle.restore-temporary": { startLine: 36, endLine: 36, label: "Restore temp" },
      "cycle.complete": { startLine: 36, endLine: 36, label: "Close cycle" },
      "return.result": { startLine: 22, endLine: 37, label: "Return" },
    },
  },
  {
    language: "c",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `int gcd(int a, int b) {
    while (b != 0) { int r = a % b; a = b; b = r; }
    return a;
}
void rev_range(int *arr, int l, int r) {
    while (l < r) { int t = arr[l]; arr[l] = arr[r]; arr[r] = t; l++; r--; }
}
void rotate_left_reversal(int *arr, int n, int dist) {
    if (n < 2) return;
    int k = ((dist % n) + n) % n;
    if (k == 0) return;
    rev_range(arr, 0, k - 1); rev_range(arr, k, n - 1); rev_range(arr, 0, n - 1);
}
void rotate_juggling(int *arr, int n, int d) {
    if (n < 2 || d == 0) return;
    int g = gcd(n, d);
    for (int start = 0; start < g; start++) {
        int temp = arr[start], cur = start;
        while (1) {
            int next = (cur + d) % n;
            if (next == start) break;
            arr[cur] = arr[next]; cur = next;
        }
        arr[cur] = temp;
    }
}`,
    locations: {
      "validate.input": { startLine: 8, endLine: 9, label: "Validate" },
      "check.no-op": { startLine: 9, endLine: 11, label: "No-op" },
      "normalize.distance": { startLine: 10, endLine: 10, label: "Normalize k" },
      "shift.capture": { startLine: 18, endLine: 18, label: "Capture" },
      "shift.move": { startLine: 22, endLine: 22, label: "Move" },
      "shift.wraparound": { startLine: 24, endLine: 24, label: "Restore" },
      "output.allocate": { startLine: 8, endLine: 8, label: "Buffer" },
      "output.map-source": { startLine: 20, endLine: 20, label: "Next" },
      "output.write": { startLine: 22, endLine: 22, label: "Write" },
      "reversal.phase.first": { startLine: 12, endLine: 12, label: "Phase 1" },
      "reversal.phase.second": { startLine: 12, endLine: 12, label: "Phase 2" },
      "reversal.phase.third": { startLine: 12, endLine: 12, label: "Phase 3" },
      "reversal.swap.capture": { startLine: 6, endLine: 6, label: "Swap" },
      "reversal.swap.write-left": { startLine: 6, endLine: 6, label: "Write left" },
      "reversal.swap.write-right": { startLine: 6, endLine: 6, label: "Write right" },
      "gcd.initialize": { startLine: 1, endLine: 2, label: "GCD init" },
      "gcd.condition": { startLine: 2, endLine: 2, label: "b != 0" },
      "gcd.remainder": { startLine: 2, endLine: 2, label: "Remainder" },
      "gcd.update": { startLine: 2, endLine: 2, label: "Update" },
      "gcd.return": { startLine: 3, endLine: 3, label: "Return a" },
      "cycle.initialize": { startLine: 17, endLine: 17, label: "Cycle loop" },
      "cycle.capture": { startLine: 18, endLine: 18, label: "temp = arr[start]" },
      "cycle.next-index": { startLine: 20, endLine: 20, label: "Next index" },
      "cycle.check-closure": { startLine: 21, endLine: 21, label: "Closure check" },
      "cycle.copy": { startLine: 22, endLine: 22, label: "Copy next" },
      "cycle.advance": { startLine: 22, endLine: 22, label: "Advance cur" },
      "cycle.restore-temporary": { startLine: 24, endLine: 24, label: "Restore temp" },
      "cycle.complete": { startLine: 24, endLine: 24, label: "Cycle closed" },
      "return.result": { startLine: 12, endLine: 26, label: "Done" },
    },
  },
  {
    language: "cpp",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `// Native shortcut: std::rotate(arr.begin(), arr.begin() + d, arr.end())
int gcdEuclid(int a, int b) {
    while (b != 0) { int r = a % b; a = b; b = r; }
    return a;
}
void rotateReversal(std::vector<int>& arr, int dist, bool left) {
    int n = static_cast<int>(arr.size());
    if (n < 2) return;
    int k = ((dist % n) + n) % n;
    if (k == 0) return;
    auto rev = [&](int l, int r) { while (l < r) std::swap(arr[l++], arr[r--]); };
    if (left) { rev(0, k - 1); rev(k, n - 1); rev(0, n - 1); }
    else { rev(0, n - 1); rev(0, k - 1); rev(k, n - 1); }
}
void rotateJuggling(std::vector<int>& arr, int d) {
    int n = static_cast<int>(arr.size());
    if (n < 2 || d == 0) return;
    int g = gcdEuclid(n, d);
    for (int start = 0; start < g; ++start) {
        int temp = arr[start], cur = start;
        while (true) {
            int next = (cur + d) % n;
            if (next == start) break;
            arr[cur] = arr[next]; cur = next;
        }
        arr[cur] = temp;
    }
}`,
    locations: {
      "validate.input": { startLine: 6, endLine: 8, label: "Validate" },
      "check.no-op": { startLine: 8, endLine: 10, label: "No-op" },
      "normalize.distance": { startLine: 9, endLine: 9, label: "Normalize" },
      "shift.capture": { startLine: 20, endLine: 20, label: "Capture" },
      "shift.move": { startLine: 24, endLine: 24, label: "Move" },
      "shift.wraparound": { startLine: 26, endLine: 26, label: "Restore" },
      "output.allocate": { startLine: 6, endLine: 6, label: "Buffer" },
      "output.map-source": { startLine: 22, endLine: 22, label: "Next" },
      "output.write": { startLine: 24, endLine: 24, label: "Write" },
      "reversal.phase.first": { startLine: 12, endLine: 13, label: "Phase 1" },
      "reversal.phase.second": { startLine: 12, endLine: 13, label: "Phase 2" },
      "reversal.phase.third": { startLine: 12, endLine: 13, label: "Phase 3" },
      "reversal.swap.capture": { startLine: 11, endLine: 11, label: "Swap" },
      "reversal.swap.write-left": { startLine: 11, endLine: 11, label: "Write left" },
      "reversal.swap.write-right": { startLine: 11, endLine: 11, label: "Write right" },
      "gcd.initialize": { startLine: 2, endLine: 3, label: "GCD init" },
      "gcd.condition": { startLine: 3, endLine: 3, label: "b != 0" },
      "gcd.remainder": { startLine: 3, endLine: 3, label: "Remainder" },
      "gcd.update": { startLine: 3, endLine: 3, label: "Update" },
      "gcd.return": { startLine: 4, endLine: 4, label: "Return a" },
      "cycle.initialize": { startLine: 19, endLine: 19, label: "Cycle loop" },
      "cycle.capture": { startLine: 20, endLine: 20, label: "Capture start" },
      "cycle.next-index": { startLine: 22, endLine: 22, label: "Next" },
      "cycle.check-closure": { startLine: 23, endLine: 23, label: "Closure check" },
      "cycle.copy": { startLine: 24, endLine: 24, label: "Copy next" },
      "cycle.advance": { startLine: 24, endLine: 24, label: "Advance cur" },
      "cycle.restore-temporary": { startLine: 26, endLine: 26, label: "Restore temp" },
      "cycle.complete": { startLine: 26, endLine: 26, label: "Cycle closed" },
      "return.result": { startLine: 12, endLine: 27, label: "Return" },
    },
  },
  {
    language: "java",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `// Standard library alternative: Collections.rotate(list, distance)
public static int gcd(int a, int b) {
    while (b != 0) { int r = a % b; a = b; b = r; }
    return a;
}
public static void rotateReversal(int[] arr, int dist, boolean left) {
    int n = arr.length;
    if (n < 2) return;
    int k = ((dist % n) + n) % n;
    if (k == 0) return;
    if (left) { reverse(arr, 0, k - 1); reverse(arr, k, n - 1); reverse(arr, 0, n - 1); }
    else { reverse(arr, 0, n - 1); reverse(arr, 0, k - 1); reverse(arr, k, n - 1); }
}
public static void rotateJuggling(int[] arr, int d) {
    int n = arr.length;
    if (n < 2 || d == 0) return;
    int g = gcd(n, d);
    for (int start = 0; start < g; start++) {
        int temp = arr[start], cur = start;
        while (true) {
            int next = (cur + d) % n;
            if (next == start) break;
            arr[cur] = arr[next]; cur = next;
        }
        arr[cur] = temp;
    }
}`,
    locations: {
      "validate.input": { startLine: 6, endLine: 8, label: "Validate" },
      "check.no-op": { startLine: 8, endLine: 10, label: "No-op" },
      "normalize.distance": { startLine: 9, endLine: 9, label: "Normalize" },
      "shift.capture": { startLine: 19, endLine: 19, label: "Capture" },
      "shift.move": { startLine: 23, endLine: 23, label: "Move" },
      "shift.wraparound": { startLine: 25, endLine: 25, label: "Restore" },
      "output.allocate": { startLine: 6, endLine: 6, label: "Alloc" },
      "output.map-source": { startLine: 21, endLine: 21, label: "Next" },
      "output.write": { startLine: 23, endLine: 23, label: "Write" },
      "reversal.phase.first": { startLine: 11, endLine: 12, label: "Phase 1" },
      "reversal.phase.second": { startLine: 11, endLine: 12, label: "Phase 2" },
      "reversal.phase.third": { startLine: 11, endLine: 12, label: "Phase 3" },
      "reversal.swap.capture": { startLine: 11, endLine: 11, label: "Swap" },
      "reversal.swap.write-left": { startLine: 11, endLine: 11, label: "Write left" },
      "reversal.swap.write-right": { startLine: 11, endLine: 11, label: "Write right" },
      "gcd.initialize": { startLine: 2, endLine: 3, label: "GCD init" },
      "gcd.condition": { startLine: 3, endLine: 3, label: "b != 0" },
      "gcd.remainder": { startLine: 3, endLine: 3, label: "Remainder" },
      "gcd.update": { startLine: 3, endLine: 3, label: "Update" },
      "gcd.return": { startLine: 4, endLine: 4, label: "Return a" },
      "cycle.initialize": { startLine: 18, endLine: 18, label: "Cycle loop" },
      "cycle.capture": { startLine: 19, endLine: 19, label: "Capture start" },
      "cycle.next-index": { startLine: 21, endLine: 21, label: "Next" },
      "cycle.check-closure": { startLine: 22, endLine: 22, label: "Closure check" },
      "cycle.copy": { startLine: 23, endLine: 23, label: "Copy next" },
      "cycle.advance": { startLine: 23, endLine: 23, label: "Advance cur" },
      "cycle.restore-temporary": { startLine: 25, endLine: 25, label: "Restore temp" },
      "cycle.complete": { startLine: 25, endLine: 25, label: "Cycle closed" },
      "return.result": { startLine: 11, endLine: 26, label: "Done" },
    },
  },
] as const
