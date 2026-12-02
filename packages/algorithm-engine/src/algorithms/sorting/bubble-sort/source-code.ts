import type { SourceCodeDefinition } from "../../../core/contracts"

export type BubbleSortVariant = "optimized" | "standard"

export function getBubbleSortSourceCode(
  variant: BubbleSortVariant = "optimized",
): readonly SourceCodeDefinition[] {
  const isOpt = variant === "optimized"

  return [
    {
      language: "typescript",
      version: 1,
      executionSupport: "canonical",
      source: isOpt
        ? `export function bubbleSortOptimized(input: readonly number[]): number[] {
  const a = [...input]
  for (let i = 0; i < a.length - 1; i++) {
    let swapped = false
    for (let j = 0; j < a.length - i - 1; j++) {
      if (a[j]! > a[j + 1]!) {
        ;[a[j], a[j + 1]] = [a[j + 1]!, a[j]!]
        swapped = true
      }
    }
    // Pass completed: element at a.length - i - 1 is settled
    if (!swapped) {
      break
    }
  }
  return a
}`
        : `export function bubbleSortStandard(input: readonly number[]): number[] {
  const a = [...input]
  for (let i = 0; i < a.length - 1; i++) {
    for (let j = 0; j < a.length - i - 1; j++) {
      if (a[j]! > a[j + 1]!) {
        ;[a[j], a[j + 1]] = [a[j + 1]!, a[j]!]
      }
    }
    // Pass completed: element at a.length - i - 1 is settled
  }
  return a
}`,
      locations: isOpt
        ? {
            initialize: { startLine: 1, endLine: 2, label: "Copy input array" },
            outer_loop: { startLine: 3, endLine: 3, label: "Outer pass loop" },
            reset_swapped: { startLine: 4, endLine: 4, label: "Reset swapped = false" },
            inner_loop: { startLine: 5, endLine: 5, label: "Inner adjacent loop" },
            compare: { startLine: 6, endLine: 6, label: "Compare a[j] > a[j + 1]" },
            swap: { startLine: 7, endLine: 7, label: "Swap adjacent elements" },
            set_swapped: { startLine: 8, endLine: 8, label: "Mark swapped = true" },
            complete_pass: { startLine: 11, endLine: 11, label: "Settle boundary & finish pass" },
            check_early_exit: { startLine: 12, endLine: 12, label: "Check early exit (!swapped)" },
            break: { startLine: 13, endLine: 13, label: "Terminate early" },
            return: { startLine: 16, endLine: 16, label: "Return sorted output" },
          }
        : {
            initialize: { startLine: 1, endLine: 2, label: "Copy input array" },
            outer_loop: { startLine: 3, endLine: 3, label: "Outer pass loop" },
            inner_loop: { startLine: 4, endLine: 4, label: "Inner adjacent loop" },
            compare: { startLine: 5, endLine: 5, label: "Compare a[j] > a[j + 1]" },
            swap: { startLine: 6, endLine: 6, label: "Swap adjacent elements" },
            complete_pass: { startLine: 9, endLine: 9, label: "Settle boundary & finish pass" },
            return: { startLine: 11, endLine: 11, label: "Return sorted output" },
          },
    },
    {
      language: "pseudocode",
      version: 1,
      executionSupport: "synchronized-reference",
      source: isOpt
        ? `PROCEDURE BubbleSortOptimized(input)
  a ← COPY(input)
  FOR i ← 0 TO length(a) - 2 DO
    swapped ← FALSE
    FOR j ← 0 TO length(a) - i - 2 DO
      IF a[j] > a[j + 1] THEN
        SWAP a[j] ↔ a[j + 1]
        swapped ← TRUE
      END IF
    END FOR
    MARK a[length(a) - i - 1] AS SETTLED
    IF NOT swapped THEN
      BREAK
    END IF
  END FOR
  RETURN a
END PROCEDURE`
        : `PROCEDURE BubbleSortStandard(input)
  a ← COPY(input)
  FOR i ← 0 TO length(a) - 2 DO
    FOR j ← 0 TO length(a) - i - 2 DO
      IF a[j] > a[j + 1] THEN
        SWAP a[j] ↔ a[j + 1]
      END IF
    END FOR
    MARK a[length(a) - i - 1] AS SETTLED
  END FOR
  RETURN a
END PROCEDURE`,
      locations: isOpt
        ? {
            initialize: { startLine: 1, endLine: 2 },
            outer_loop: { startLine: 3, endLine: 3 },
            reset_swapped: { startLine: 4, endLine: 4 },
            inner_loop: { startLine: 5, endLine: 5 },
            compare: { startLine: 6, endLine: 6 },
            swap: { startLine: 7, endLine: 7 },
            set_swapped: { startLine: 8, endLine: 8 },
            complete_pass: { startLine: 11, endLine: 11 },
            check_early_exit: { startLine: 12, endLine: 12 },
            break: { startLine: 13, endLine: 13 },
            return: { startLine: 16, endLine: 16 },
          }
        : {
            initialize: { startLine: 1, endLine: 2 },
            outer_loop: { startLine: 3, endLine: 3 },
            inner_loop: { startLine: 4, endLine: 4 },
            compare: { startLine: 5, endLine: 5 },
            swap: { startLine: 6, endLine: 6 },
            complete_pass: { startLine: 9, endLine: 9 },
            return: { startLine: 11, endLine: 11 },
          },
    },
    {
      language: "python",
      version: 1,
      executionSupport: "synchronized-reference",
      source: isOpt
        ? `def bubble_sort_optimized(nums: list[int]) -> list[int]:
    a = list(nums)
    n = len(a)
    for i in range(max(0, n - 1)):
        swapped = False
        for j in range(n - i - 1):
            if a[j] > a[j + 1]:
                a[j], a[j + 1] = a[j + 1], a[j]
                swapped = True
        # Element at n - i - 1 settled
        if not swapped:
            break
    return a`
        : `def bubble_sort_standard(nums: list[int]) -> list[int]:
    a = list(nums)
    n = len(a)
    for i in range(max(0, n - 1)):
        for j in range(n - i - 1):
            if a[j] > a[j + 1]:
                a[j], a[j + 1] = a[j + 1], a[j]
        # Element at n - i - 1 settled
    return a`,
      locations: isOpt
        ? {
            initialize: { startLine: 1, endLine: 3 },
            outer_loop: { startLine: 4, endLine: 4 },
            reset_swapped: { startLine: 5, endLine: 5 },
            inner_loop: { startLine: 6, endLine: 6 },
            compare: { startLine: 7, endLine: 7 },
            swap: { startLine: 8, endLine: 8 },
            set_swapped: { startLine: 9, endLine: 9 },
            complete_pass: { startLine: 10, endLine: 10 },
            check_early_exit: { startLine: 11, endLine: 11 },
            break: { startLine: 12, endLine: 12 },
            return: { startLine: 13, endLine: 13 },
          }
        : {
            initialize: { startLine: 1, endLine: 3 },
            outer_loop: { startLine: 4, endLine: 4 },
            inner_loop: { startLine: 5, endLine: 5 },
            compare: { startLine: 6, endLine: 6 },
            swap: { startLine: 7, endLine: 7 },
            complete_pass: { startLine: 8, endLine: 8 },
            return: { startLine: 9, endLine: 9 },
          },
    },
    {
      language: "javascript",
      version: 1,
      executionSupport: "synchronized-reference",
      source: isOpt
        ? `export function bubbleSortOptimized(input) {
  const a = [...input]
  for (let i = 0; i < a.length - 1; i++) {
    let swapped = false
    for (let j = 0; j < a.length - i - 1; j++) {
      if (a[j] > a[j + 1]) {
        ;[a[j], a[j + 1]] = [a[j + 1], a[j]]
        swapped = true
      }
    }
    // Element settled at a.length - i - 1
    if (!swapped) {
      break
    }
  }
  return a
}`
        : `export function bubbleSortStandard(input) {
  const a = [...input]
  for (let i = 0; i < a.length - 1; i++) {
    for (let j = 0; j < a.length - i - 1; j++) {
      if (a[j] > a[j + 1]) {
        ;[a[j], a[j + 1]] = [a[j + 1], a[j]]
      }
    }
    // Element settled at a.length - i - 1
  }
  return a
}`,
      locations: isOpt
        ? {
            initialize: { startLine: 1, endLine: 2 },
            outer_loop: { startLine: 3, endLine: 3 },
            reset_swapped: { startLine: 4, endLine: 4 },
            inner_loop: { startLine: 5, endLine: 5 },
            compare: { startLine: 6, endLine: 6 },
            swap: { startLine: 7, endLine: 7 },
            set_swapped: { startLine: 8, endLine: 8 },
            complete_pass: { startLine: 11, endLine: 11 },
            check_early_exit: { startLine: 12, endLine: 12 },
            break: { startLine: 13, endLine: 13 },
            return: { startLine: 16, endLine: 16 },
          }
        : {
            initialize: { startLine: 1, endLine: 2 },
            outer_loop: { startLine: 3, endLine: 3 },
            inner_loop: { startLine: 4, endLine: 4 },
            compare: { startLine: 5, endLine: 5 },
            swap: { startLine: 6, endLine: 6 },
            complete_pass: { startLine: 9, endLine: 9 },
            return: { startLine: 11, endLine: 11 },
          },
    },
    {
      language: "c",
      version: 1,
      executionSupport: "synchronized-reference",
      source: isOpt
        ? `void bubble_sort_optimized(int a[], int n) {
  for (int i = 0; i < n - 1; i++) {
    bool swapped = false;
    for (int j = 0; j < n - i - 1; j++) {
      if (a[j] > a[j + 1]) {
        int tmp = a[j]; a[j] = a[j + 1]; a[j + 1] = tmp;
        swapped = true;
      }
    }
    /* a[n - i - 1] settled */
    if (!swapped) {
      break;
    }
  }
}`
        : `void bubble_sort_standard(int a[], int n) {
  for (int i = 0; i < n - 1; i++) {
    for (int j = 0; j < n - i - 1; j++) {
      if (a[j] > a[j + 1]) {
        int tmp = a[j]; a[j] = a[j + 1]; a[j + 1] = tmp;
      }
    }
    /* a[n - i - 1] settled */
  }
}`,
      locations: isOpt
        ? {
            initialize: { startLine: 1, endLine: 1 },
            outer_loop: { startLine: 2, endLine: 2 },
            reset_swapped: { startLine: 3, endLine: 3 },
            inner_loop: { startLine: 4, endLine: 4 },
            compare: { startLine: 5, endLine: 5 },
            swap: { startLine: 6, endLine: 6 },
            set_swapped: { startLine: 7, endLine: 7 },
            complete_pass: { startLine: 10, endLine: 10 },
            check_early_exit: { startLine: 11, endLine: 11 },
            break: { startLine: 12, endLine: 12 },
            return: { startLine: 15, endLine: 15 },
          }
        : {
            initialize: { startLine: 1, endLine: 1 },
            outer_loop: { startLine: 2, endLine: 2 },
            inner_loop: { startLine: 3, endLine: 3 },
            compare: { startLine: 4, endLine: 4 },
            swap: { startLine: 5, endLine: 5 },
            complete_pass: { startLine: 8, endLine: 8 },
            return: { startLine: 10, endLine: 10 },
          },
    },
    {
      language: "cpp",
      version: 1,
      executionSupport: "synchronized-reference",
      source: isOpt
        ? `void bubbleSortOptimized(std::vector<int>& a) {
  const int n = static_cast<int>(a.size());
  for (int i = 0; i < n - 1; ++i) {
    bool swapped = false;
    for (int j = 0; j < n - i - 1; ++j) {
      if (a[j] > a[j + 1]) {
        std::swap(a[j], a[j + 1]);
        swapped = true;
      }
    }
    // a[n - i - 1] settled
    if (!swapped) {
      break;
    }
  }
}`
        : `void bubbleSortStandard(std::vector<int>& a) {
  const int n = static_cast<int>(a.size());
  for (int i = 0; i < n - 1; ++i) {
    for (int j = 0; j < n - i - 1; ++j) {
      if (a[j] > a[j + 1]) {
        std::swap(a[j], a[j + 1]);
      }
    }
    // a[n - i - 1] settled
  }
}`,
      locations: isOpt
        ? {
            initialize: { startLine: 1, endLine: 2 },
            outer_loop: { startLine: 3, endLine: 3 },
            reset_swapped: { startLine: 4, endLine: 4 },
            inner_loop: { startLine: 5, endLine: 5 },
            compare: { startLine: 6, endLine: 6 },
            swap: { startLine: 7, endLine: 7 },
            set_swapped: { startLine: 8, endLine: 8 },
            complete_pass: { startLine: 11, endLine: 11 },
            check_early_exit: { startLine: 12, endLine: 12 },
            break: { startLine: 13, endLine: 13 },
            return: { startLine: 16, endLine: 16 },
          }
        : {
            initialize: { startLine: 1, endLine: 2 },
            outer_loop: { startLine: 3, endLine: 3 },
            inner_loop: { startLine: 4, endLine: 4 },
            compare: { startLine: 5, endLine: 5 },
            swap: { startLine: 6, endLine: 6 },
            complete_pass: { startLine: 9, endLine: 9 },
            return: { startLine: 11, endLine: 11 },
          },
    },
    {
      language: "java",
      version: 1,
      executionSupport: "synchronized-reference",
      source: isOpt
        ? `public static void bubbleSortOptimized(int[] a) {
  int n = a.length;
  for (int i = 0; i < n - 1; i++) {
    boolean swapped = false;
    for (int j = 0; j < n - i - 1; j++) {
      if (a[j] > a[j + 1]) {
        int tmp = a[j]; a[j] = a[j + 1]; a[j + 1] = tmp;
        swapped = true;
      }
    }
    // a[n - i - 1] settled
    if (!swapped) {
      break;
    }
  }
}`
        : `public static void bubbleSortStandard(int[] a) {
  int n = a.length;
  for (int i = 0; i < n - 1; i++) {
    for (int j = 0; j < n - i - 1; j++) {
      if (a[j] > a[j + 1]) {
        int tmp = a[j]; a[j] = a[j + 1]; a[j + 1] = tmp;
      }
    }
    // a[n - i - 1] settled
  }
}`,
      locations: isOpt
        ? {
            initialize: { startLine: 1, endLine: 2 },
            outer_loop: { startLine: 3, endLine: 3 },
            reset_swapped: { startLine: 4, endLine: 4 },
            inner_loop: { startLine: 5, endLine: 5 },
            compare: { startLine: 6, endLine: 6 },
            swap: { startLine: 7, endLine: 7 },
            set_swapped: { startLine: 8, endLine: 8 },
            complete_pass: { startLine: 11, endLine: 11 },
            check_early_exit: { startLine: 12, endLine: 12 },
            break: { startLine: 13, endLine: 13 },
            return: { startLine: 16, endLine: 16 },
          }
        : {
            initialize: { startLine: 1, endLine: 2 },
            outer_loop: { startLine: 3, endLine: 3 },
            inner_loop: { startLine: 4, endLine: 4 },
            compare: { startLine: 5, endLine: 5 },
            swap: { startLine: 6, endLine: 6 },
            complete_pass: { startLine: 9, endLine: 9 },
            return: { startLine: 11, endLine: 11 },
          },
    },
  ]
}
