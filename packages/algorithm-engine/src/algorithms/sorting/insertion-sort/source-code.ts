import type { SourceCodeDefinition } from "../../../core/contracts"

export function getInsertionSortSourceCode(): readonly SourceCodeDefinition[] {
  return [
    {
      language: "typescript",
      version: 1,
      executionSupport: "canonical",
      source: `export function insertionSort(input: readonly number[]): number[] {
  const a = [...input]
  for (let i = 1; i < a.length; i++) {
    const key = a[i]!
    let j = i - 1
    while (j >= 0 && a[j]! > key) {
      a[j + 1] = a[j]!
      j--
    }
    a[j + 1] = key
    // Pass completed: prefix a[0..i] is now sorted
  }
  return a
}`,
      locations: {
        initialize: { startLine: 1, endLine: 2, label: "Copy input array" },
        outer_loop: { startLine: 3, endLine: 3, label: "Select unsorted element i" },
        extract_key: { startLine: 4, endLine: 4, label: "Extract key = a[i]" },
        initialize_pointer: { startLine: 5, endLine: 5, label: "Initialize j = i - 1" },
        compare_predecessor: { startLine: 6, endLine: 6, label: "Compare a[j] > key" },
        shift_element: { startLine: 7, endLine: 7, label: "Shift a[j] right to a[j + 1]" },
        decrement_pointer: { startLine: 8, endLine: 8, label: "Decrement j" },
        insert_key: { startLine: 10, endLine: 10, label: "Insert key into a[j + 1]" },
        complete_pass: { startLine: 11, endLine: 11, label: "Extend sorted prefix a[0..i]" },
        return: { startLine: 13, endLine: 13, label: "Return sorted array" },
      },
    },
    {
      language: "pseudocode",
      version: 1,
      executionSupport: "synchronized-reference",
      source: `procedure insertionSort(a)
  n <- length(a)
  for i <- 1 to n - 1 do
    key <- a[i]
    j <- i - 1
    while j >= 0 and a[j] > key do
      a[j + 1] <- a[j]
      j <- j - 1
    end while
    a[j + 1] <- key
    // sorted prefix is now a[0..i]
  end for
  return a`,
      locations: {
        initialize: { startLine: 1, endLine: 2, label: "Initialize array length" },
        outer_loop: { startLine: 3, endLine: 3, label: "Advance unsorted boundary i" },
        extract_key: { startLine: 4, endLine: 4, label: "Extract key = a[i]" },
        initialize_pointer: { startLine: 5, endLine: 5, label: "Initialize scan pointer j" },
        compare_predecessor: { startLine: 6, endLine: 6, label: "Check strictly greater predecessor" },
        shift_element: { startLine: 7, endLine: 7, label: "Shift predecessor right" },
        decrement_pointer: { startLine: 8, endLine: 8, label: "Step scan pointer left" },
        insert_key: { startLine: 10, endLine: 10, label: "Place key into open slot" },
        complete_pass: { startLine: 11, endLine: 11, label: "Expand sorted prefix" },
        return: { startLine: 13, endLine: 13, label: "Return sorted sequence" },
      },
    },
    {
      language: "python",
      version: 1,
      executionSupport: "synchronized-reference",
      source: `def insertion_sort(values: list[int]) -> list[int]:
    a = list(values)
    for i in range(1, len(a)):
        key = a[i]
        j = i - 1
        while j >= 0 and a[j] > key:
            a[j + 1] = a[j]
            j -= 1
        a[j + 1] = key
        # Pass completed: prefix a[0..i] is sorted
    return a`,
      locations: {
        initialize: { startLine: 1, endLine: 2, label: "Copy input list" },
        outer_loop: { startLine: 3, endLine: 3, label: "Outer pass loop" },
        extract_key: { startLine: 4, endLine: 4, label: "Extract held key" },
        initialize_pointer: { startLine: 5, endLine: 5, label: "Initialize j = i - 1" },
        compare_predecessor: { startLine: 6, endLine: 6, label: "Check a[j] > key" },
        shift_element: { startLine: 7, endLine: 7, label: "Shift a[j] one position right" },
        decrement_pointer: { startLine: 8, endLine: 8, label: "Move j left" },
        insert_key: { startLine: 9, endLine: 9, label: "Insert key into a[j + 1]" },
        complete_pass: { startLine: 10, endLine: 10, label: "Sorted prefix extended" },
        return: { startLine: 11, endLine: 11, label: "Return sorted list" },
      },
    },
    {
      language: "javascript",
      version: 1,
      executionSupport: "synchronized-reference",
      source: `function insertionSort(values) {
  const a = [...values]
  for (let i = 1; i < a.length; i++) {
    const key = a[i]
    let j = i - 1
    while (j >= 0 && a[j] > key) {
      a[j + 1] = a[j]
      j--
    }
    a[j + 1] = key
    // Pass completed: prefix a[0..i] is sorted
  }
  return a
}`,
      locations: {
        initialize: { startLine: 1, endLine: 2, label: "Clone input array" },
        outer_loop: { startLine: 3, endLine: 3, label: "Outer loop i = 1..n-1" },
        extract_key: { startLine: 4, endLine: 4, label: "Hold key = a[i]" },
        initialize_pointer: { startLine: 5, endLine: 5, label: "Set j = i - 1" },
        compare_predecessor: { startLine: 6, endLine: 6, label: "Compare a[j] > key" },
        shift_element: { startLine: 7, endLine: 7, label: "Shift a[j] to a[j + 1]" },
        decrement_pointer: { startLine: 8, endLine: 8, label: "Decrement j" },
        insert_key: { startLine: 10, endLine: 10, label: "Write key to a[j + 1]" },
        complete_pass: { startLine: 11, endLine: 11, label: "Sorted prefix updated" },
        return: { startLine: 13, endLine: 13, label: "Return result" },
      },
    },
    {
      language: "c",
      version: 1,
      executionSupport: "synchronized-reference",
      source: `void insertion_sort(int *a, int n) {
  for (int i = 1; i < n; i++) {
    int key = a[i];
    int j = i - 1;
    while (j >= 0 && a[j] > key) {
      a[j + 1] = a[j];
      j--;
    }
    a[j + 1] = key;
    /* Pass completed: prefix a[0..i] is sorted */
  }
}`,
      locations: {
        initialize: { startLine: 1, endLine: 1, label: "Function entry" },
        outer_loop: { startLine: 2, endLine: 2, label: "Outer loop" },
        extract_key: { startLine: 3, endLine: 3, label: "Extract key = a[i]" },
        initialize_pointer: { startLine: 4, endLine: 4, label: "Initialize j = i - 1" },
        compare_predecessor: { startLine: 5, endLine: 5, label: "Evaluate a[j] > key" },
        shift_element: { startLine: 6, endLine: 6, label: "Shift a[j] right" },
        decrement_pointer: { startLine: 7, endLine: 7, label: "Decrement j" },
        insert_key: { startLine: 9, endLine: 9, label: "Store key at a[j + 1]" },
        complete_pass: { startLine: 10, endLine: 10, label: "Expand sorted prefix" },
        return: { startLine: 12, endLine: 12, label: "Complete sort" },
      },
    },
    {
      language: "cpp",
      version: 1,
      executionSupport: "synchronized-reference",
      source: `void insertionSort(std::vector<int>& a) {
  for (int i = 1; i < static_cast<int>(a.size()); ++i) {
    int key = a[i];
    int j = i - 1;
    while (j >= 0 && a[j] > key) {
      a[j + 1] = a[j];
      --j;
    }
    a[j + 1] = key;
    // Pass completed: prefix a[0..i] is sorted
  }
}`,
      locations: {
        initialize: { startLine: 1, endLine: 1, label: "Receive vector reference" },
        outer_loop: { startLine: 2, endLine: 2, label: "Outer loop" },
        extract_key: { startLine: 3, endLine: 3, label: "Store key = a[i]" },
        initialize_pointer: { startLine: 4, endLine: 4, label: "Initialize j = i - 1" },
        compare_predecessor: { startLine: 5, endLine: 5, label: "Compare a[j] > key" },
        shift_element: { startLine: 6, endLine: 6, label: "Shift a[j] right" },
        decrement_pointer: { startLine: 7, endLine: 7, label: "Decrement j" },
        insert_key: { startLine: 9, endLine: 9, label: "Insert key at a[j + 1]" },
        complete_pass: { startLine: 10, endLine: 10, label: "Sorted prefix extends" },
        return: { startLine: 12, endLine: 12, label: "Complete sort" },
      },
    },
    {
      language: "java",
      version: 1,
      executionSupport: "synchronized-reference",
      source: `public static void insertionSort(int[] a) {
  for (int i = 1; i < a.length; i++) {
    int key = a[i];
    int j = i - 1;
    while (j >= 0 && a[j] > key) {
      a[j + 1] = a[j];
      j--;
    }
    a[j + 1] = key;
    // Pass completed: prefix a[0..i] is sorted
  }
}`,
      locations: {
        initialize: { startLine: 1, endLine: 1, label: "Method entry" },
        outer_loop: { startLine: 2, endLine: 2, label: "Outer pass loop" },
        extract_key: { startLine: 3, endLine: 3, label: "Extract key = a[i]" },
        initialize_pointer: { startLine: 4, endLine: 4, label: "Initialize j = i - 1" },
        compare_predecessor: { startLine: 5, endLine: 5, label: "Compare a[j] > key" },
        shift_element: { startLine: 6, endLine: 6, label: "Shift a[j] to a[j + 1]" },
        decrement_pointer: { startLine: 7, endLine: 7, label: "Decrement j" },
        insert_key: { startLine: 9, endLine: 9, label: "Insert key at a[j + 1]" },
        complete_pass: { startLine: 10, endLine: 10, label: "Prefix a[0..i] sorted" },
        return: { startLine: 12, endLine: 12, label: "Complete sort" },
      },
    },
  ]
}
