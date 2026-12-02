import type { SourceCodeDefinition } from "../../../core/contracts"

export function getSelectionSortSourceCode(): readonly SourceCodeDefinition[] {
  return [
    {
      language: "typescript",
      version: 1,
      executionSupport: "canonical",
      source: `export function selectionSort(input: readonly number[]): number[] {
  const a = [...input]
  for (let i = 0; i < a.length - 1; i++) {
    let minIndex = i
    for (let j = i + 1; j < a.length; j++) {
      if (a[j]! < a[minIndex]!) {
        minIndex = j
      }
    }
    if (minIndex !== i) {
      ;[a[i], a[minIndex]] = [a[minIndex]!, a[i]!]
    }
    // Pass completed: element at index i is in its final position
  }
  return a
}`,
      locations: {
        initialize: { startLine: 1, endLine: 2, label: "Copy input array" },
        outer_loop: { startLine: 3, endLine: 3, label: "Outer pass loop (target i)" },
        initialize_minimum: { startLine: 4, endLine: 4, label: "Initialize minIndex = i" },
        inner_loop: { startLine: 5, endLine: 5, label: "Scan unsorted suffix j = i + 1..n-1" },
        compare_candidate: { startLine: 6, endLine: 6, label: "Compare a[j] < a[minIndex]" },
        update_minimum: { startLine: 7, endLine: 7, label: "Update minIndex = j" },
        check_swap: { startLine: 10, endLine: 10, label: "Check if minIndex !== i" },
        swap: { startLine: 11, endLine: 11, label: "Swap a[i] with a[minIndex]" },
        complete_pass: { startLine: 13, endLine: 13, label: "Extend sorted prefix [0..i]" },
        return: { startLine: 15, endLine: 15, label: "Return sorted array" },
      },
    },
    {
      language: "pseudocode",
      version: 1,
      executionSupport: "synchronized-reference",
      source: `procedure selectionSort(a)
  n <- length(a)
  for i <- 0 to n - 2 do
    minIndex <- i
    for j <- i + 1 to n - 1 do
      if a[j] < a[minIndex] then
        minIndex <- j
      end if
    end for
    if minIndex != i then
      swap(a[i], a[minIndex])
    end if
    // sorted prefix is now a[0..i]
  end for
  return a`,
      locations: {
        initialize: { startLine: 1, endLine: 2, label: "Initialize array length" },
        outer_loop: { startLine: 3, endLine: 3, label: "Iterate target slot i" },
        initialize_minimum: { startLine: 4, endLine: 4, label: "Assume a[i] is minimum" },
        inner_loop: { startLine: 5, endLine: 5, label: "Scan unsorted remainder" },
        compare_candidate: { startLine: 6, endLine: 6, label: "Check strictly smaller element" },
        update_minimum: { startLine: 7, endLine: 7, label: "Record new minimum candidate" },
        check_swap: { startLine: 10, endLine: 10, label: "Verify candidate differs from i" },
        swap: { startLine: 11, endLine: 11, label: "Swap minimum into slot i" },
        complete_pass: { startLine: 13, endLine: 13, label: "Lock sorted prefix a[0..i]" },
        return: { startLine: 15, endLine: 15, label: "Return sorted sequence" },
      },
    },
    {
      language: "python",
      version: 1,
      executionSupport: "synchronized-reference",
      source: `def selection_sort(values: list[int]) -> list[int]:
    a = list(values)
    n = len(a)
    for i in range(n - 1):
        min_index = i
        for j in range(i + 1, n):
            if a[j] < a[min_index]:
                min_index = j
        if min_index != i:
            a[i], a[min_index] = a[min_index], a[i]
        # Pass completed: prefix a[0..i] is settled
    return a`,
      locations: {
        initialize: { startLine: 1, endLine: 3, label: "Copy list & length" },
        outer_loop: { startLine: 4, endLine: 4, label: "Outer pass loop" },
        initialize_minimum: { startLine: 5, endLine: 5, label: "Initialize min_index = i" },
        inner_loop: { startLine: 6, endLine: 6, label: "Inner suffix scan" },
        compare_candidate: { startLine: 7, endLine: 7, label: "Compare a[j] < a[min_index]" },
        update_minimum: { startLine: 8, endLine: 8, label: "Update min_index = j" },
        check_swap: { startLine: 9, endLine: 9, label: "Check min_index != i" },
        swap: { startLine: 10, endLine: 10, label: "Swap a[i] and a[min_index]" },
        complete_pass: { startLine: 11, endLine: 11, label: "Extend sorted prefix" },
        return: { startLine: 12, endLine: 12, label: "Return sorted list" },
      },
    },
    {
      language: "javascript",
      version: 1,
      executionSupport: "synchronized-reference",
      source: `function selectionSort(values) {
  const a = [...values]
  for (let i = 0; i < a.length - 1; i++) {
    let minIndex = i
    for (let j = i + 1; j < a.length; j++) {
      if (a[j] < a[minIndex]) {
        minIndex = j
      }
    }
    if (minIndex !== i) {
      ;[a[i], a[minIndex]] = [a[minIndex], a[i]]
    }
    // Pass completed: element at index i is settled
  }
  return a
}`,
      locations: {
        initialize: { startLine: 1, endLine: 2, label: "Clone input array" },
        outer_loop: { startLine: 3, endLine: 3, label: "Outer pass loop" },
        initialize_minimum: { startLine: 4, endLine: 4, label: "Initialize minIndex = i" },
        inner_loop: { startLine: 5, endLine: 5, label: "Scan unsorted suffix" },
        compare_candidate: { startLine: 6, endLine: 6, label: "Compare a[j] < a[minIndex]" },
        update_minimum: { startLine: 7, endLine: 7, label: "Update minIndex = j" },
        check_swap: { startLine: 10, endLine: 10, label: "Check minIndex !== i" },
        swap: { startLine: 11, endLine: 11, label: "Swap a[i] and a[minIndex]" },
        complete_pass: { startLine: 13, endLine: 13, label: "Settle sorted prefix" },
        return: { startLine: 15, endLine: 15, label: "Return sorted array" },
      },
    },
    {
      language: "c",
      version: 1,
      executionSupport: "synchronized-reference",
      source: `void selection_sort(int a[], int n) {
  for (int i = 0; i < n - 1; i++) {
    int min_index = i;
    for (int j = i + 1; j < n; j++) {
      if (a[j] < a[min_index]) {
        min_index = j;
      }
    }
    if (min_index != i) {
      int temp = a[i]; a[i] = a[min_index]; a[min_index] = temp;
    }
    /* Pass completed: prefix [0..i] sorted */
  }
}`,
      locations: {
        initialize: { startLine: 1, endLine: 1, label: "Function entry" },
        outer_loop: { startLine: 2, endLine: 2, label: "Outer pass loop" },
        initialize_minimum: { startLine: 3, endLine: 3, label: "Initialize min_index = i" },
        inner_loop: { startLine: 4, endLine: 4, label: "Inner scan loop" },
        compare_candidate: { startLine: 5, endLine: 5, label: "Compare a[j] < a[min_index]" },
        update_minimum: { startLine: 6, endLine: 6, label: "Update min_index = j" },
        check_swap: { startLine: 9, endLine: 9, label: "Check min_index != i" },
        swap: { startLine: 10, endLine: 10, label: "Swap a[i] and a[min_index]" },
        complete_pass: { startLine: 12, endLine: 12, label: "Complete pass" },
        return: { startLine: 14, endLine: 14, label: "Return to caller" },
      },
    },
    {
      language: "cpp",
      version: 1,
      executionSupport: "synchronized-reference",
      source: `void selectionSort(std::vector<int>& a) {
  const int n = static_cast<int>(a.size());
  for (int i = 0; i < n - 1; i++) {
    int minIndex = i;
    for (int j = i + 1; j < n; j++) {
      if (a[j] < a[minIndex]) {
        minIndex = j;
      }
    }
    if (minIndex != i) {
      std::swap(a[i], a[minIndex]);
    }
    // Pass completed: prefix [0..i] settled
  }
}`,
      locations: {
        initialize: { startLine: 1, endLine: 2, label: "Capture vector size" },
        outer_loop: { startLine: 3, endLine: 3, label: "Outer pass loop" },
        initialize_minimum: { startLine: 4, endLine: 4, label: "Initialize minIndex = i" },
        inner_loop: { startLine: 5, endLine: 5, label: "Scan unsorted suffix" },
        compare_candidate: { startLine: 6, endLine: 6, label: "Compare a[j] < a[minIndex]" },
        update_minimum: { startLine: 7, endLine: 7, label: "Update minIndex = j" },
        check_swap: { startLine: 10, endLine: 10, label: "Check minIndex != i" },
        swap: { startLine: 11, endLine: 11, label: "Swap a[i] with a[minIndex]" },
        complete_pass: { startLine: 13, endLine: 13, label: "Extend sorted prefix" },
        return: { startLine: 15, endLine: 15, label: "Return sorted vector" },
      },
    },
    {
      language: "java",
      version: 1,
      executionSupport: "synchronized-reference",
      source: `public static void selectionSort(int[] a) {
  for (int i = 0; i < a.length - 1; i++) {
    int minIndex = i;
    for (int j = i + 1; j < a.length; j++) {
      if (a[j] < a[minIndex]) {
        minIndex = j;
      }
    }
    if (minIndex != i) {
      int temp = a[i]; a[i] = a[minIndex]; a[minIndex] = temp;
    }
    // Pass completed: a[0..i] settled
  }
}`,
      locations: {
        initialize: { startLine: 1, endLine: 1, label: "Method entry" },
        outer_loop: { startLine: 2, endLine: 2, label: "Outer pass loop" },
        initialize_minimum: { startLine: 3, endLine: 3, label: "Initialize minIndex = i" },
        inner_loop: { startLine: 4, endLine: 4, label: "Inner scan loop" },
        compare_candidate: { startLine: 5, endLine: 5, label: "Compare a[j] < a[minIndex]" },
        update_minimum: { startLine: 6, endLine: 6, label: "Update minIndex = j" },
        check_swap: { startLine: 9, endLine: 9, label: "Check minIndex != i" },
        swap: { startLine: 10, endLine: 10, label: "Swap a[i] and a[minIndex]" },
        complete_pass: { startLine: 12, endLine: 12, label: "Complete pass" },
        return: { startLine: 14, endLine: 14, label: "Return to caller" },
      },
    },
  ]
}
