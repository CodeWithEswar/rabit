import type { SourceCodeDefinition } from "../../../core/contracts"

export const ARRAY_REVERSAL_SOURCE_CODE: readonly SourceCodeDefinition[] = [
  {
    language: "pseudocode",
    version: 1,
    executionSupport: "canonical",
    source: `function reverseArray(A, n, start, end, strategy):
  if n == 0 or start >= end: return A
  if strategy == "iterative":
    left <- start
    right <- end
    while left < right do
      temp <- A[left]
      rightVal <- A[right]
      A[left] <- rightVal
      A[right] <- temp
      // pair {left, right} finalized
      left <- left + 1
      right <- right - 1
    end while
    return A
  else if strategy == "recursive":
    function reverseRange(left, right):
      if left >= right then return
      temp <- A[left]; rightVal <- A[right]
      A[left] <- rightVal; A[right] <- temp
      reverseRange(left + 1, right - 1)
    end function
    reverseRange(start, end); return A
  else: // out-of-place copy
    B <- allocateArray(capacity)
    for i <- 0 to n - 1 do
      src <- (i >= start and i <= end) ? (start + end - i) : i
      B[i] <- A[src]
    end for
    return B`,
    locations: {
      signature: { startLine: 1, endLine: 1, label: "Function signature" },
      "validate.range": { startLine: 1, endLine: 2, label: "Validate reversal range" },
      "initialize.left": { startLine: 4, endLine: 4, label: "Initialize left pointer" },
      "initialize.right": { startLine: 5, endLine: 5, label: "Initialize right pointer" },
      "check.condition": { startLine: 6, endLine: 6, label: "Evaluate left < right" },
      "swap.capture": { startLine: 7, endLine: 7, label: "Capture temp = A[left]" },
      "swap.read-right": { startLine: 8, endLine: 8, label: "Read A[right]" },
      "swap.write-left": { startLine: 9, endLine: 9, label: "Write A[left] = A[right]" },
      "swap.write-right": { startLine: 10, endLine: 10, label: "Write A[right] = temp" },
      "swap.complete": { startLine: 11, endLine: 11, label: "Finalize symmetric pair" },
      "pointer.advance-left": { startLine: 12, endLine: 12, label: "Increment left" },
      "pointer.advance-right": { startLine: 13, endLine: 13, label: "Decrement right" },
      "recursive.enter": { startLine: 17, endLine: 17, label: "Enter recursive frame" },
      "recursive.base-case": { startLine: 18, endLine: 18, label: "Check base case left >= right" },
      "recursive.call": { startLine: 21, endLine: 21, label: "Recurse on inner range" },
      "recursive.return": { startLine: 22, endLine: 23, label: "Unwind recursive frame" },
      "output.allocate": { startLine: 25, endLine: 25, label: "Allocate auxiliary buffer B" },
      "output.map-source": { startLine: 27, endLine: 27, label: "Compute reflected index" },
      "output.write": { startLine: 28, endLine: 28, label: "Write B[i] = A[src]" },
      "return.result": { startLine: 15, endLine: 30, label: "Return reversal result" },
    },
  },
  {
    language: "typescript",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `export function reverseRange(
  arr: number[],
  start = 0,
  end = arr.length - 1,
  strategy: "iterative" | "recursive" | "out-of-place" = "iterative",
): number[] {
  if (arr.length === 0 || start >= end) return arr;
  if (strategy === "iterative") {
    let left = start;
    let right = end;
    while (left < right) {
      const temp = arr[left];
      const rightVal = arr[right];
      arr[left] = rightVal;
      arr[right] = temp;
      left += 1;
      right -= 1;
    }
    return arr;
  }
  if (strategy === "recursive") {
    const step = (left: number, right: number): void => {
      if (left >= right) return;
      const temp = arr[left];
      arr[left] = arr[right];
      arr[right] = temp;
      step(left + 1, right - 1);
    };
    step(start, end);
    return arr;
  }
  const out = new Array<number>(arr.length);
  for (let i = 0; i < arr.length; i++) {
    const src = i >= start && i <= end ? start + end - i : i;
    out[i] = arr[src]!;
  }
  return out;
}`,
    locations: {
      signature: { startLine: 1, endLine: 6, label: "Signature" },
      "validate.range": { startLine: 7, endLine: 7, label: "Bounds guard" },
      "initialize.left": { startLine: 9, endLine: 9, label: "Init left" },
      "initialize.right": { startLine: 10, endLine: 10, label: "Init right" },
      "check.condition": { startLine: 11, endLine: 11, label: "While left < right" },
      "swap.capture": { startLine: 12, endLine: 12, label: "temp = arr[left]" },
      "swap.read-right": { startLine: 13, endLine: 13, label: "Read arr[right]" },
      "swap.write-left": { startLine: 14, endLine: 14, label: "arr[left] = arr[right]" },
      "swap.write-right": { startLine: 15, endLine: 15, label: "arr[right] = temp" },
      "swap.complete": { startLine: 15, endLine: 15, label: "Pair exchanged" },
      "pointer.advance-left": { startLine: 16, endLine: 16, label: "left++" },
      "pointer.advance-right": { startLine: 17, endLine: 17, label: "right--" },
      "recursive.enter": { startLine: 22, endLine: 22, label: "Enter frame" },
      "recursive.base-case": { startLine: 23, endLine: 23, label: "Base case" },
      "recursive.call": { startLine: 27, endLine: 27, label: "Recurse inward" },
      "recursive.return": { startLine: 28, endLine: 30, label: "Return" },
      "output.allocate": { startLine: 32, endLine: 32, label: "Allocate out[]" },
      "output.map-source": { startLine: 34, endLine: 34, label: "Map src index" },
      "output.write": { startLine: 35, endLine: 35, label: "out[i] = arr[src]" },
      "return.result": { startLine: 37, endLine: 37, label: "Return result" },
    },
  },
  {
    language: "javascript",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `function reverseRange(arr, start = 0, end = arr.length - 1, strategy = "iterative") {
  if (arr.length === 0 || start >= end) return arr;
  if (strategy === "iterative") {
    let left = start;
    let right = end;
    while (left < right) {
      const temp = arr[left];
      const rightVal = arr[right];
      arr[left] = rightVal;
      arr[right] = temp;
      left++;
      right--;
    }
    return arr;
  }
  if (strategy === "recursive") {
    function step(left, right) {
      if (left >= right) return;
      const temp = arr[left];
      arr[left] = arr[right];
      arr[right] = temp;
      step(left + 1, right - 1);
    }
    step(start, end);
    return arr;
  }
  const out = new Array(arr.length);
  for (let i = 0; i < arr.length; i++) {
    const src = i >= start && i <= end ? start + end - i : i;
    out[i] = arr[src];
  }
  return out;
}`,
    locations: {
      signature: { startLine: 1, endLine: 1, label: "Signature" },
      "validate.range": { startLine: 2, endLine: 2, label: "Validate range" },
      "initialize.left": { startLine: 4, endLine: 4, label: "Init left" },
      "initialize.right": { startLine: 5, endLine: 5, label: "Init right" },
      "check.condition": { startLine: 6, endLine: 6, label: "While condition" },
      "swap.capture": { startLine: 7, endLine: 7, label: "Capture temp" },
      "swap.read-right": { startLine: 8, endLine: 8, label: "Read right" },
      "swap.write-left": { startLine: 9, endLine: 9, label: "Write left" },
      "swap.write-right": { startLine: 10, endLine: 10, label: "Write right" },
      "swap.complete": { startLine: 10, endLine: 10, label: "Swap complete" },
      "pointer.advance-left": { startLine: 11, endLine: 11, label: "left++" },
      "pointer.advance-right": { startLine: 12, endLine: 12, label: "right--" },
      "recursive.enter": { startLine: 17, endLine: 17, label: "Enter recursive" },
      "recursive.base-case": { startLine: 18, endLine: 18, label: "Base case" },
      "recursive.call": { startLine: 22, endLine: 22, label: "Recurse" },
      "recursive.return": { startLine: 23, endLine: 25, label: "Return" },
      "output.allocate": { startLine: 27, endLine: 27, label: "Allocate out" },
      "output.map-source": { startLine: 29, endLine: 29, label: "Compute src" },
      "output.write": { startLine: 30, endLine: 30, label: "Copy to out" },
      "return.result": { startLine: 32, endLine: 32, label: "Return" },
    },
  },
  {
    language: "python",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `def reverse_range(arr, start, end, strategy="iterative"):
    if len(arr) == 0 or start >= end:
        return arr
    if strategy == "iterative":
        left = start
        right = end
        while left < right:
            temp = arr[left]
            right_val = arr[right]
            arr[left] = right_val
            arr[right] = temp
            left += 1
            right -= 1
        return arr
    if strategy == "recursive":
        def step(left, right):
            if left >= right:
                return
            arr[left], arr[right] = arr[right], arr[left]
            step(left + 1, right - 1)
        step(start, end)
        return arr
    out = [0] * len(arr)
    for i in range(len(arr)):
        src = start + end - i if start <= i <= end else i
        out[i] = arr[src]
    return out`,
    locations: {
      signature: { startLine: 1, endLine: 1, label: "Signature" },
      "validate.range": { startLine: 2, endLine: 3, label: "Validate bounds" },
      "initialize.left": { startLine: 5, endLine: 5, label: "Init left" },
      "initialize.right": { startLine: 6, endLine: 6, label: "Init right" },
      "check.condition": { startLine: 7, endLine: 7, label: "Loop condition" },
      "swap.capture": { startLine: 8, endLine: 8, label: "Capture temp" },
      "swap.read-right": { startLine: 9, endLine: 9, label: "Read right" },
      "swap.write-left": { startLine: 10, endLine: 10, label: "Write left" },
      "swap.write-right": { startLine: 11, endLine: 11, label: "Write right" },
      "swap.complete": { startLine: 11, endLine: 11, label: "Pair finalized" },
      "pointer.advance-left": { startLine: 12, endLine: 12, label: "left += 1" },
      "pointer.advance-right": { startLine: 13, endLine: 13, label: "right -= 1" },
      "recursive.enter": { startLine: 16, endLine: 16, label: "Enter recursion" },
      "recursive.base-case": { startLine: 17, endLine: 18, label: "Base case" },
      "recursive.call": { startLine: 20, endLine: 20, label: "Recursive call" },
      "recursive.return": { startLine: 21, endLine: 22, label: "Return" },
      "output.allocate": { startLine: 23, endLine: 23, label: "Allocate out" },
      "output.map-source": { startLine: 25, endLine: 25, label: "Reflect src" },
      "output.write": { startLine: 26, endLine: 26, label: "Write out[i]" },
      "return.result": { startLine: 27, endLine: 27, label: "Return out" },
    },
  },
  {
    language: "c",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `void reverse_range_iter(int *arr, int start, int end) {
    int left = start;
    int right = end;
    while (left < right) {
        int temp = arr[left];
        int right_val = arr[right];
        arr[left] = right_val;
        arr[right] = temp;
        left++;
        right--;
    }
}
void reverse_range_rec(int *arr, int left, int right) {
    if (left >= right) return;
    int temp = arr[left];
    arr[left] = arr[right];
    arr[right] = temp;
    reverse_range_rec(arr, left + 1, right - 1);
}
void reverse_out_of_place(const int *a, int *b, int n, int start, int end) {
    for (int i = 0; i < n; i++) {
        int src = (i >= start && i <= end) ? (start + end - i) : i;
        b[i] = a[src];
    }
}`,
    locations: {
      signature: { startLine: 1, endLine: 1, label: "Signature" },
      "validate.range": { startLine: 1, endLine: 2, label: "Bounds setup" },
      "initialize.left": { startLine: 2, endLine: 2, label: "Init left" },
      "initialize.right": { startLine: 3, endLine: 3, label: "Init right" },
      "check.condition": { startLine: 4, endLine: 4, label: "While left < right" },
      "swap.capture": { startLine: 5, endLine: 5, label: "Capture temp" },
      "swap.read-right": { startLine: 6, endLine: 6, label: "Read right" },
      "swap.write-left": { startLine: 7, endLine: 7, label: "Write left" },
      "swap.write-right": { startLine: 8, endLine: 8, label: "Write right" },
      "swap.complete": { startLine: 8, endLine: 8, label: "Pair complete" },
      "pointer.advance-left": { startLine: 9, endLine: 9, label: "left++" },
      "pointer.advance-right": { startLine: 10, endLine: 10, label: "right--" },
      "recursive.enter": { startLine: 13, endLine: 13, label: "Enter recursive" },
      "recursive.base-case": { startLine: 14, endLine: 14, label: "Base case" },
      "recursive.call": { startLine: 18, endLine: 18, label: "Recurse" },
      "recursive.return": { startLine: 19, endLine: 19, label: "Return" },
      "output.allocate": { startLine: 20, endLine: 20, label: "Output buffer b[]" },
      "output.map-source": { startLine: 22, endLine: 22, label: "Map src" },
      "output.write": { startLine: 23, endLine: 23, label: "b[i] = a[src]" },
      "return.result": { startLine: 11, endLine: 25, label: "Done" },
    },
  },
  {
    language: "cpp",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `void reverseRangeIterative(std::vector<int>& arr, int start, int end) {
    int left = start;
    int right = end;
    while (left < right) {
        int temp = arr[left];
        int rightVal = arr[right];
        arr[left] = rightVal;
        arr[right] = temp;
        ++left;
        --right;
    }
}
void reverseRangeRecursive(std::vector<int>& arr, int left, int right) {
    if (left >= right) return;
    std::swap(arr[left], arr[right]);
    reverseRangeRecursive(arr, left + 1, right - 1);
}
std::vector<int> reverseOutOfPlace(const std::vector<int>& a, int start, int end) {
    std::vector<int> b(a.size());
    for (int i = 0; i < static_cast<int>(a.size()); ++i) {
        int src = (i >= start && i <= end) ? (start + end - i) : i;
        b[i] = a[src];
    }
    return b;
}`,
    locations: {
      signature: { startLine: 1, endLine: 1, label: "Signature" },
      "validate.range": { startLine: 1, endLine: 2, label: "Bounds setup" },
      "initialize.left": { startLine: 2, endLine: 2, label: "Init left" },
      "initialize.right": { startLine: 3, endLine: 3, label: "Init right" },
      "check.condition": { startLine: 4, endLine: 4, label: "While left < right" },
      "swap.capture": { startLine: 5, endLine: 5, label: "Capture temp" },
      "swap.read-right": { startLine: 6, endLine: 6, label: "Read right" },
      "swap.write-left": { startLine: 7, endLine: 7, label: "Write left" },
      "swap.write-right": { startLine: 8, endLine: 8, label: "Write right" },
      "swap.complete": { startLine: 8, endLine: 8, label: "Swap complete" },
      "pointer.advance-left": { startLine: 9, endLine: 9, label: "++left" },
      "pointer.advance-right": { startLine: 10, endLine: 10, label: "--right" },
      "recursive.enter": { startLine: 13, endLine: 13, label: "Enter recursive" },
      "recursive.base-case": { startLine: 14, endLine: 14, label: "Base case" },
      "recursive.call": { startLine: 16, endLine: 16, label: "Recurse" },
      "recursive.return": { startLine: 17, endLine: 17, label: "Return" },
      "output.allocate": { startLine: 19, endLine: 19, label: "Allocate b" },
      "output.map-source": { startLine: 21, endLine: 21, label: "Map src" },
      "output.write": { startLine: 22, endLine: 22, label: "Copy b[i]" },
      "return.result": { startLine: 24, endLine: 24, label: "Return b" },
    },
  },
  {
    language: "java",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `public static void reverseIterative(int[] arr, int start, int end) {
    int left = start;
    int right = end;
    while (left < right) {
        int temp = arr[left];
        int rightVal = arr[right];
        arr[left] = rightVal;
        arr[right] = temp;
        left++;
        right--;
    }
}
public static void reverseRecursive(int[] arr, int left, int right) {
    if (left >= right) return;
    int temp = arr[left];
    arr[left] = arr[right];
    arr[right] = temp;
    reverseRecursive(arr, left + 1, right - 1);
}
public static int[] reverseOutOfPlace(int[] a, int start, int end) {
    int[] b = new int[a.length];
    for (int i = 0; i < a.length; i++) {
        int src = (i >= start && i <= end) ? (start + end - i) : i;
        b[i] = a[src];
    }
    return b;
}`,
    locations: {
      signature: { startLine: 1, endLine: 1, label: "Signature" },
      "validate.range": { startLine: 1, endLine: 2, label: "Bounds setup" },
      "initialize.left": { startLine: 2, endLine: 2, label: "Init left" },
      "initialize.right": { startLine: 3, endLine: 3, label: "Init right" },
      "check.condition": { startLine: 4, endLine: 4, label: "While left < right" },
      "swap.capture": { startLine: 5, endLine: 5, label: "Capture temp" },
      "swap.read-right": { startLine: 6, endLine: 6, label: "Read right" },
      "swap.write-left": { startLine: 7, endLine: 7, label: "Write left" },
      "swap.write-right": { startLine: 8, endLine: 8, label: "Write right" },
      "swap.complete": { startLine: 8, endLine: 8, label: "Swap complete" },
      "pointer.advance-left": { startLine: 9, endLine: 9, label: "left++" },
      "pointer.advance-right": { startLine: 10, endLine: 10, label: "right--" },
      "recursive.enter": { startLine: 13, endLine: 13, label: "Enter recursive" },
      "recursive.base-case": { startLine: 14, endLine: 14, label: "Base case" },
      "recursive.call": { startLine: 18, endLine: 18, label: "Recurse" },
      "recursive.return": { startLine: 19, endLine: 19, label: "Return" },
      "output.allocate": { startLine: 21, endLine: 21, label: "Allocate b[]" },
      "output.map-source": { startLine: 23, endLine: 23, label: "Map src" },
      "output.write": { startLine: 24, endLine: 24, label: "b[i] = a[src]" },
      "return.result": { startLine: 26, endLine: 26, label: "Return b" },
    },
  },
] as const
