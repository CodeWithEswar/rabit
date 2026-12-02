import type { SourceCodeDefinition } from "../../../core/contracts"

export function getShellSortSourceCode(): readonly SourceCodeDefinition[] {
  return [
    {
      language: "typescript",
      version: 1,
      executionSupport: "canonical",
      source: `export function shellSort(input: readonly number[], gaps: readonly number[]): number[] {
  const a = [...input]
  for (const gap of gaps) {
    for (let i = gap; i < a.length; i++) {
      const key = a[i]!
      let j = i
      while (j >= gap && a[j - gap]! > key) {
        a[j] = a[j - gap]!
        j -= gap
      }
      a[j] = key
    }
    // Gap pass completed: array is h-sorted
  }
  return a
}`,
      locations: {
        validate_input: { startLine: 1, endLine: 2, label: "Validate & copy array" },
        generate_gap_sequence: { startLine: 3, endLine: 3, label: "Iterate decreasing gaps" },
        validate_gap_sequence: { startLine: 3, endLine: 3, label: "Select active gap h" },
        gap_loop: { startLine: 3, endLine: 3, label: "Start pass for gap h" },
        insertion_loop: { startLine: 4, endLine: 4, label: "Advance i from gap to n - 1" },
        extract_key: { startLine: 5, endLine: 5, label: "Extract key = a[i]" },
        initialize_j: { startLine: 6, endLine: 6, label: "Initialize j = i" },
        check_gap_boundary: { startLine: 7, endLine: 7, label: "Check j >= gap" },
        compare_gap_element: { startLine: 7, endLine: 7, label: "Compare a[j - gap] > key" },
        shift_gap_element: { startLine: 8, endLine: 8, label: "Shift a[j - gap] to a[j]" },
        move_j_by_gap: { startLine: 9, endLine: 9, label: "Decrement j by gap" },
        insert_key: { startLine: 11, endLine: 11, label: "Insert key into hole a[j]" },
        complete_insertion: { startLine: 11, endLine: 12, label: "Finish insertion for i" },
        complete_gap_pass: { startLine: 13, endLine: 13, label: "Array is now h-sorted" },
        return_array: { startLine: 15, endLine: 15, label: "Return sorted array" },
      },
    },
    {
      language: "pseudocode",
      version: 1,
      executionSupport: "synchronized-reference",
      source: `procedure shellSort(a, gaps)
  n <- length(a)
  for each gap in gaps do
    for i <- gap to n - 1 do
      key <- a[i]
      j <- i
      while j >= gap and a[j - gap] > key do
        a[j] <- a[j - gap]
        j <- j - gap
      end while
      a[j] <- key
    end for
    // Array is gap-sorted
  end for
  return a`,
      locations: {
        validate_input: { startLine: 1, endLine: 2, label: "Read array and length n" },
        generate_gap_sequence: { startLine: 3, endLine: 3, label: "Prepare decreasing gap sequence" },
        validate_gap_sequence: { startLine: 3, endLine: 3, label: "Step across validated gaps" },
        gap_loop: { startLine: 3, endLine: 3, label: "Enter gap pass h" },
        insertion_loop: { startLine: 4, endLine: 4, label: "Interleaved pass i = gap..n-1" },
        extract_key: { startLine: 5, endLine: 5, label: "Hold key = a[i]" },
        initialize_j: { startLine: 6, endLine: 6, label: "Set hole index j = i" },
        check_gap_boundary: { startLine: 7, endLine: 7, label: "Verify j >= gap" },
        compare_gap_element: { startLine: 7, endLine: 7, label: "Compare gapped predecessor" },
        shift_gap_element: { startLine: 8, endLine: 8, label: "Shift a[j - gap] right by gap" },
        move_j_by_gap: { startLine: 9, endLine: 9, label: "Step hole left: j = j - gap" },
        insert_key: { startLine: 11, endLine: 11, label: "Place key into open hole" },
        complete_insertion: { startLine: 11, endLine: 12, label: "Complete element i insertion" },
        complete_gap_pass: { startLine: 13, endLine: 13, label: "Verify h-sorted invariant" },
        return_array: { startLine: 15, endLine: 15, label: "Return sorted array" },
      },
    },
    {
      language: "python",
      version: 1,
      executionSupport: "synchronized-reference",
      source: `def shell_sort(values: list[int], gaps: list[int]) -> list[int]:
    a = list(values)
    for gap in gaps:
        for i in range(gap, len(a)):
            key = a[i]
            j = i
            while j >= gap and a[j - gap] > key:
                a[j] = a[j - gap]
                j -= gap
            a[j] = key
        # Gap pass complete
    return a`,
      locations: {
        validate_input: { startLine: 1, endLine: 2, label: "Copy input list" },
        generate_gap_sequence: { startLine: 3, endLine: 3, label: "Iterate decreasing gaps" },
        validate_gap_sequence: { startLine: 3, endLine: 3, label: "Select current gap" },
        gap_loop: { startLine: 3, endLine: 3, label: "Start gap pass" },
        insertion_loop: { startLine: 4, endLine: 4, label: "Scan i = gap..n-1" },
        extract_key: { startLine: 5, endLine: 5, label: "Extract key = a[i]" },
        initialize_j: { startLine: 6, endLine: 6, label: "Initialize j = i" },
        check_gap_boundary: { startLine: 7, endLine: 7, label: "Check j >= gap" },
        compare_gap_element: { startLine: 7, endLine: 7, label: "Compare a[j - gap] > key" },
        shift_gap_element: { startLine: 8, endLine: 8, label: "Shift gapped predecessor right" },
        move_j_by_gap: { startLine: 9, endLine: 9, label: "Decrease j by gap" },
        insert_key: { startLine: 10, endLine: 10, label: "Insert held key at a[j]" },
        complete_insertion: { startLine: 10, endLine: 10, label: "Element i inserted" },
        complete_gap_pass: { startLine: 11, endLine: 11, label: "Finish gap pass" },
        return_array: { startLine: 12, endLine: 12, label: "Return sorted list" },
      },
    },
    {
      language: "javascript",
      version: 1,
      executionSupport: "synchronized-reference",
      source: `function shellSort(values, gaps) {
  const a = [...values]
  for (const gap of gaps) {
    for (let i = gap; i < a.length; i++) {
      const key = a[i]
      let j = i
      while (j >= gap && a[j - gap] > key) {
        a[j] = a[j - gap]
        j -= gap
      }
      a[j] = key
    }
  }
  return a
}`,
      locations: {
        validate_input: { startLine: 1, endLine: 2, label: "Copy input array" },
        generate_gap_sequence: { startLine: 3, endLine: 3, label: "Iterate gap sequence" },
        validate_gap_sequence: { startLine: 3, endLine: 3, label: "Active gap" },
        gap_loop: { startLine: 3, endLine: 3, label: "Enter gap pass" },
        insertion_loop: { startLine: 4, endLine: 4, label: "Loop i from gap to n - 1" },
        extract_key: { startLine: 5, endLine: 5, label: "Extract key" },
        initialize_j: { startLine: 6, endLine: 6, label: "Initialize j = i" },
        check_gap_boundary: { startLine: 7, endLine: 7, label: "Verify j >= gap" },
        compare_gap_element: { startLine: 7, endLine: 7, label: "Compare a[j - gap] > key" },
        shift_gap_element: { startLine: 8, endLine: 8, label: "Shift a[j - gap] to a[j]" },
        move_j_by_gap: { startLine: 9, endLine: 9, label: "j -= gap" },
        insert_key: { startLine: 11, endLine: 11, label: "Place key in hole" },
        complete_insertion: { startLine: 11, endLine: 12, label: "Finish insertion" },
        complete_gap_pass: { startLine: 13, endLine: 13, label: "End gap pass" },
        return_array: { startLine: 14, endLine: 14, label: "Return sorted array" },
      },
    },
    {
      language: "c",
      version: 1,
      executionSupport: "synchronized-reference",
      source: `void shellSort(int a[], int n, const int gaps[], int gCount) {
  for (int g = 0; g < gCount; g++) {
    int gap = gaps[g];
    for (int i = gap; i < n; i++) {
      int key = a[i];
      int j = i;
      while (j >= gap && a[j - gap] > key) {
        a[j] = a[j - gap];
        j -= gap;
      }
      a[j] = key;
    }
  }
}`,
      locations: {
        validate_input: { startLine: 1, endLine: 1, label: "Receive array and gap table" },
        generate_gap_sequence: { startLine: 2, endLine: 3, label: "Loop gap schedule" },
        validate_gap_sequence: { startLine: 3, endLine: 3, label: "Read current gap" },
        gap_loop: { startLine: 2, endLine: 3, label: "Start gap pass" },
        insertion_loop: { startLine: 4, endLine: 4, label: "Interleaved insertion pass" },
        extract_key: { startLine: 5, endLine: 5, label: "Load key = a[i]" },
        initialize_j: { startLine: 6, endLine: 6, label: "Set j = i" },
        check_gap_boundary: { startLine: 7, endLine: 7, label: "Guard j >= gap" },
        compare_gap_element: { startLine: 7, endLine: 7, label: "Compare a[j - gap] > key" },
        shift_gap_element: { startLine: 8, endLine: 8, label: "Shift a[j - gap] right" },
        move_j_by_gap: { startLine: 9, endLine: 9, label: "Decrement j by gap" },
        insert_key: { startLine: 11, endLine: 11, label: "Write key to a[j]" },
        complete_insertion: { startLine: 11, endLine: 12, label: "Close inner pass" },
        complete_gap_pass: { startLine: 13, endLine: 13, label: "Gap pass complete" },
        return_array: { startLine: 14, endLine: 14, label: "Array sorted in-place" },
      },
    },
    {
      language: "cpp",
      version: 1,
      executionSupport: "synchronized-reference",
      source: `void shellSort(std::vector<int>& a, const std::vector<int>& gaps) {
  int n = static_cast<int>(a.size());
  for (int gap : gaps) {
    for (int i = gap; i < n; ++i) {
      int key = a[i];
      int j = i;
      while (j >= gap && a[j - gap] > key) {
        a[j] = a[j - gap];
        j -= gap;
      }
      a[j] = key;
    }
  }
}`,
      locations: {
        validate_input: { startLine: 1, endLine: 2, label: "Bind array size n" },
        generate_gap_sequence: { startLine: 3, endLine: 3, label: "Iterate gaps" },
        validate_gap_sequence: { startLine: 3, endLine: 3, label: "Select active gap" },
        gap_loop: { startLine: 3, endLine: 3, label: "Begin gap pass" },
        insertion_loop: { startLine: 4, endLine: 4, label: "Scan i = gap..n-1" },
        extract_key: { startLine: 5, endLine: 5, label: "Hold key = a[i]" },
        initialize_j: { startLine: 6, endLine: 6, label: "Initialize j = i" },
        check_gap_boundary: { startLine: 7, endLine: 7, label: "Check j >= gap" },
        compare_gap_element: { startLine: 7, endLine: 7, label: "Compare a[j - gap] > key" },
        shift_gap_element: { startLine: 8, endLine: 8, label: "Shift a[j - gap] to a[j]" },
        move_j_by_gap: { startLine: 9, endLine: 9, label: "j -= gap" },
        insert_key: { startLine: 11, endLine: 11, label: "Place key at a[j]" },
        complete_insertion: { startLine: 11, endLine: 12, label: "Finish insertion" },
        complete_gap_pass: { startLine: 13, endLine: 13, label: "Finish gap pass" },
        return_array: { startLine: 14, endLine: 14, label: "Array sorted in-place" },
      },
    },
    {
      language: "java",
      version: 1,
      executionSupport: "synchronized-reference",
      source: `public static void shellSort(int[] a, int[] gaps) {
  for (int gap : gaps) {
    for (int i = gap; i < a.length; i++) {
      int key = a[i];
      int j = i;
      while (j >= gap && a[j - gap] > key) {
        a[j] = a[j - gap];
        j -= gap;
      }
      a[j] = key;
    }
  }
}`,
      locations: {
        validate_input: { startLine: 1, endLine: 1, label: "Accept array and gap schedule" },
        generate_gap_sequence: { startLine: 2, endLine: 2, label: "Iterate gaps" },
        validate_gap_sequence: { startLine: 2, endLine: 2, label: "Active gap" },
        gap_loop: { startLine: 2, endLine: 2, label: "Enter gap pass" },
        insertion_loop: { startLine: 3, endLine: 3, label: "Scan i = gap..n-1" },
        extract_key: { startLine: 4, endLine: 4, label: "Extract key = a[i]" },
        initialize_j: { startLine: 5, endLine: 5, label: "Set j = i" },
        check_gap_boundary: { startLine: 6, endLine: 6, label: "Verify j >= gap" },
        compare_gap_element: { startLine: 6, endLine: 6, label: "Compare a[j - gap] > key" },
        shift_gap_element: { startLine: 7, endLine: 7, label: "Shift a[j - gap] to a[j]" },
        move_j_by_gap: { startLine: 8, endLine: 8, label: "j -= gap" },
        insert_key: { startLine: 10, endLine: 10, label: "Insert key at a[j]" },
        complete_insertion: { startLine: 10, endLine: 11, label: "End insertion" },
        complete_gap_pass: { startLine: 12, endLine: 12, label: "Complete gap pass" },
        return_array: { startLine: 13, endLine: 13, label: "Sorted in-place" },
      },
    },
  ]
}
