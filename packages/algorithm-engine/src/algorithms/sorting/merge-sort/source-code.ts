import type { SourceCodeDefinition } from "../../../core/contracts"

export function getMergeSortSourceCode(): readonly SourceCodeDefinition[] {
  return [
    {
      language: "typescript",
      version: 1,
      executionSupport: "canonical",
      source: `export function mergeSort(input: readonly number[]): number[] {
  const a = [...input]
  function sort(lo: number, hi: number): void {
    if (hi - lo <= 1) return
    const mid = lo + Math.floor((hi - lo) / 2)
    sort(lo, mid)
    sort(mid, hi)
    const left = a.slice(lo, mid)
    const right = a.slice(mid, hi)
    let i = 0, j = 0, k = lo
    while (i < left.length && j < right.length) {
      if (left[i]! <= right[j]!) {
        a[k++] = left[i++]!
      } else {
        a[k++] = right[j++]!
      }
    }
    while (i < left.length) a[k++] = left[i++]!
    while (j < right.length) a[k++] = right[j++]!
  }
  sort(0, a.length)
  return a
}`,
      locations: {
        enter_function: { startLine: 3, endLine: 3, label: "Enter sort(lo, hi)" },
        base_case: { startLine: 4, endLine: 4, label: "Base case hi - lo <= 1" },
        calculate_midpoint: { startLine: 5, endLine: 5, label: "Split at midpoint" },
        recurse_left: { startLine: 6, endLine: 6, label: "Recurse left [lo, mid)" },
        recurse_right: { startLine: 7, endLine: 7, label: "Recurse right [mid, hi)" },
        allocate_left_buffer: { startLine: 8, endLine: 8, label: "Copy left slice [lo, mid)" },
        allocate_right_buffer: { startLine: 9, endLine: 9, label: "Copy right slice [mid, hi)" },
        initialize_pointers: { startLine: 10, endLine: 10, label: "Init i = 0, j = 0, k = lo" },
        compare_heads: { startLine: 12, endLine: 12, label: "Compare left[i] <= right[j]" },
        select_left: { startLine: 13, endLine: 13, label: "Select & write from left" },
        select_right: { startLine: 15, endLine: 15, label: "Select & write from right" },
        write_output: { startLine: 12, endLine: 16, label: "Write merged output a[k]" },
        copy_left_remainder: { startLine: 18, endLine: 18, label: "Copy remaining left elements" },
        copy_right_remainder: { startLine: 19, endLine: 19, label: "Copy remaining right elements" },
        return: { startLine: 20, endLine: 22, label: "Return sorted range / array" },
      },
    },
    {
      language: "pseudocode",
      version: 1,
      executionSupport: "synchronized-reference",
      source: `procedure mergeSort(a, lo, hi)
  if hi - lo <= 1 then return
  mid <- lo + floor((hi - lo) / 2)
  mergeSort(a, lo, mid)
  mergeSort(a, mid, hi)
  left <- copy(a[lo .. mid - 1])
  right <- copy(a[mid .. hi - 1])
  i <- 0; j <- 0; k <- lo
  while i < length(left) and j < length(right) do
    if left[i] <= right[j] then
      a[k] <- left[i]; i <- i + 1; k <- k + 1
    else
      a[k] <- right[j]; j <- j + 1; k <- k + 1
    end if
  end while
  while i < length(left) do a[k++] <- left[i++]
  while j < length(right) do a[k++] <- right[j++]
end procedure`,
      locations: {
        enter_function: { startLine: 1, endLine: 1, label: "Enter mergeSort(lo, hi)" },
        base_case: { startLine: 2, endLine: 2, label: "Base case check" },
        calculate_midpoint: { startLine: 3, endLine: 3, label: "Compute midpoint" },
        recurse_left: { startLine: 4, endLine: 4, label: "Sort left half [lo, mid)" },
        recurse_right: { startLine: 5, endLine: 5, label: "Sort right half [mid, hi)" },
        allocate_left_buffer: { startLine: 6, endLine: 6, label: "Allocate left buffer" },
        allocate_right_buffer: { startLine: 7, endLine: 7, label: "Allocate right buffer" },
        initialize_pointers: { startLine: 8, endLine: 8, label: "Initialize pointers" },
        compare_heads: { startLine: 10, endLine: 10, label: "Compare buffer heads" },
        select_left: { startLine: 11, endLine: 11, label: "Write left[i]" },
        select_right: { startLine: 13, endLine: 13, label: "Write right[j]" },
        write_output: { startLine: 10, endLine: 14, label: "Write merged output" },
        copy_left_remainder: { startLine: 16, endLine: 16, label: "Flush left remainder" },
        copy_right_remainder: { startLine: 17, endLine: 17, label: "Flush right remainder" },
        return: { startLine: 18, endLine: 18, label: "Return from call" },
      },
    },
    {
      language: "python",
      version: 1,
      executionSupport: "synchronized-reference",
      source: `def merge_sort(values: list[int]) -> list[int]:
    a = list(values)
    def sort(lo: int, hi: int) -> None:
        if hi - lo <= 1:
            return
        mid = lo + (hi - lo) // 2
        sort(lo, mid)
        sort(mid, hi)
        left = a[lo:mid]
        right = a[mid:hi]
        i = j = 0
        k = lo
        while i < len(left) and j < len(right):
            if left[i] <= right[j]:
                a[k] = left[i]; i += 1
            else:
                a[k] = right[j]; j += 1
            k += 1
        while i < len(left):
            a[k] = left[i]; i += 1; k += 1
        while j < len(right):
            a[k] = right[j]; j += 1; k += 1
    sort(0, len(a))
    return a`,
      locations: {
        enter_function: { startLine: 3, endLine: 3, label: "Enter sort(lo, hi)" },
        base_case: { startLine: 4, endLine: 5, label: "Base case return" },
        calculate_midpoint: { startLine: 6, endLine: 6, label: "Midpoint split" },
        recurse_left: { startLine: 7, endLine: 7, label: "Recurse left" },
        recurse_right: { startLine: 8, endLine: 8, label: "Recurse right" },
        allocate_left_buffer: { startLine: 9, endLine: 9, label: "Copy left buffer" },
        allocate_right_buffer: { startLine: 10, endLine: 10, label: "Copy right buffer" },
        initialize_pointers: { startLine: 11, endLine: 12, label: "Init i, j, k" },
        compare_heads: { startLine: 14, endLine: 14, label: "Compare left[i] <= right[j]" },
        select_left: { startLine: 15, endLine: 15, label: "Select left head" },
        select_right: { startLine: 17, endLine: 17, label: "Select right head" },
        write_output: { startLine: 14, endLine: 18, label: "Assign output & advance k" },
        copy_left_remainder: { startLine: 19, endLine: 20, label: "Copy left remainder" },
        copy_right_remainder: { startLine: 21, endLine: 22, label: "Copy right remainder" },
        return: { startLine: 23, endLine: 24, label: "Return sorted list" },
      },
    },
    {
      language: "javascript",
      version: 1,
      executionSupport: "synchronized-reference",
      source: `function mergeSort(values) {
  const a = [...values]
  function sort(lo, hi) {
    if (hi - lo <= 1) return
    const mid = lo + Math.floor((hi - lo) / 2)
    sort(lo, mid)
    sort(mid, hi)
    const left = a.slice(lo, mid)
    const right = a.slice(mid, hi)
    let i = 0, j = 0, k = lo
    while (i < left.length && j < right.length) {
      if (left[i] <= right[j]) a[k++] = left[i++]
      else a[k++] = right[j++]
    }
    while (i < left.length) a[k++] = left[i++]
    while (j < right.length) a[k++] = right[j++]
  }
  sort(0, a.length)
  return a
}`,
      locations: {
        enter_function: { startLine: 3, endLine: 3, label: "Enter sort(lo, hi)" },
        base_case: { startLine: 4, endLine: 4, label: "Base case" },
        calculate_midpoint: { startLine: 5, endLine: 5, label: "Midpoint" },
        recurse_left: { startLine: 6, endLine: 6, label: "Recurse left" },
        recurse_right: { startLine: 7, endLine: 7, label: "Recurse right" },
        allocate_left_buffer: { startLine: 8, endLine: 8, label: "Left buffer" },
        allocate_right_buffer: { startLine: 9, endLine: 9, label: "Right buffer" },
        initialize_pointers: { startLine: 10, endLine: 10, label: "Init pointers" },
        compare_heads: { startLine: 12, endLine: 12, label: "Compare left[i] <= right[j]" },
        select_left: { startLine: 12, endLine: 12, label: "Select left" },
        select_right: { startLine: 13, endLine: 13, label: "Select right" },
        write_output: { startLine: 12, endLine: 13, label: "Write output" },
        copy_left_remainder: { startLine: 15, endLine: 15, label: "Copy left remainder" },
        copy_right_remainder: { startLine: 16, endLine: 16, label: "Copy right remainder" },
        return: { startLine: 17, endLine: 19, label: "Return" },
      },
    },
    {
      language: "c",
      version: 1,
      executionSupport: "synchronized-reference",
      source: `void merge_sort(int *a, int lo, int hi) {
  if (hi - lo <= 1) return;
  int mid = lo + (hi - lo) / 2;
  merge_sort(a, lo, mid);
  merge_sort(a, mid, hi);
  int n1 = mid - lo, n2 = hi - mid;
  int *left = malloc(n1 * sizeof(int)), *right = malloc(n2 * sizeof(int));
  for (int idx = 0; idx < n1; idx++) left[idx] = a[lo + idx];
  for (int idx = 0; idx < n2; idx++) right[idx] = a[mid + idx];
  int i = 0, j = 0, k = lo;
  while (i < n1 && j < n2) {
    if (left[i] <= right[j]) a[k++] = left[i++];
    else a[k++] = right[j++];
  }
  while (i < n1) a[k++] = left[i++];
  while (j < n2) a[k++] = right[j++];
  free(left); free(right);
}`,
      locations: {
        enter_function: { startLine: 1, endLine: 1, label: "Enter merge_sort" },
        base_case: { startLine: 2, endLine: 2, label: "Base case" },
        calculate_midpoint: { startLine: 3, endLine: 3, label: "Midpoint" },
        recurse_left: { startLine: 4, endLine: 4, label: "Sort left" },
        recurse_right: { startLine: 5, endLine: 5, label: "Sort right" },
        allocate_left_buffer: { startLine: 7, endLine: 8, label: "Allocate & copy left" },
        allocate_right_buffer: { startLine: 7, endLine: 9, label: "Allocate & copy right" },
        initialize_pointers: { startLine: 10, endLine: 10, label: "Init i, j, k" },
        compare_heads: { startLine: 12, endLine: 12, label: "Compare left[i] <= right[j]" },
        select_left: { startLine: 12, endLine: 12, label: "Write left[i]" },
        select_right: { startLine: 13, endLine: 13, label: "Write right[j]" },
        write_output: { startLine: 12, endLine: 13, label: "Write output" },
        copy_left_remainder: { startLine: 15, endLine: 15, label: "Copy left remainder" },
        copy_right_remainder: { startLine: 16, endLine: 16, label: "Copy right remainder" },
        return: { startLine: 17, endLine: 18, label: "Free & return" },
      },
    },
    {
      language: "cpp",
      version: 1,
      executionSupport: "synchronized-reference",
      source: `void mergeSort(std::vector<int>& a, int lo, int hi) {
  if (hi - lo <= 1) return;
  int mid = lo + (hi - lo) / 2;
  mergeSort(a, lo, mid);
  mergeSort(a, mid, hi);
  std::vector<int> left(a.begin() + lo, a.begin() + mid);
  std::vector<int> right(a.begin() + mid, a.begin() + hi);
  std::size_t i = 0, j = 0;
  int k = lo;
  while (i < left.size() && j < right.size()) {
    if (left[i] <= right[j]) a[k++] = left[i++];
    else a[k++] = right[j++];
  }
  while (i < left.size()) a[k++] = left[i++];
  while (j < right.size()) a[k++] = right[j++];
}`,
      locations: {
        enter_function: { startLine: 1, endLine: 1, label: "Enter mergeSort" },
        base_case: { startLine: 2, endLine: 2, label: "Base case" },
        calculate_midpoint: { startLine: 3, endLine: 3, label: "Midpoint" },
        recurse_left: { startLine: 4, endLine: 4, label: "Recurse left" },
        recurse_right: { startLine: 5, endLine: 5, label: "Recurse right" },
        allocate_left_buffer: { startLine: 6, endLine: 6, label: "Allocate left vector" },
        allocate_right_buffer: { startLine: 7, endLine: 7, label: "Allocate right vector" },
        initialize_pointers: { startLine: 8, endLine: 9, label: "Init i, j, k" },
        compare_heads: { startLine: 11, endLine: 11, label: "Compare left[i] <= right[j]" },
        select_left: { startLine: 11, endLine: 11, label: "Select left" },
        select_right: { startLine: 12, endLine: 12, label: "Select right" },
        write_output: { startLine: 11, endLine: 12, label: "Write output" },
        copy_left_remainder: { startLine: 14, endLine: 14, label: "Copy left remainder" },
        copy_right_remainder: { startLine: 15, endLine: 15, label: "Copy right remainder" },
        return: { startLine: 16, endLine: 16, label: "Return" },
      },
    },
    {
      language: "java",
      version: 1,
      executionSupport: "synchronized-reference",
      source: `public static void mergeSort(int[] a, int lo, int hi) {
  if (hi - lo <= 1) return;
  int mid = lo + (hi - lo) / 2;
  mergeSort(a, lo, mid);
  mergeSort(a, mid, hi);
  int[] left = java.util.Arrays.copyOfRange(a, lo, mid);
  int[] right = java.util.Arrays.copyOfRange(a, mid, hi);
  int i = 0, j = 0, k = lo;
  while (i < left.length && j < right.length) {
    if (left[i] <= right[j]) a[k++] = left[i++];
    else a[k++] = right[j++];
  }
  while (i < left.length) a[k++] = left[i++];
  while (j < right.length) a[k++] = right[j++];
}`,
      locations: {
        enter_function: { startLine: 1, endLine: 1, label: "Enter mergeSort" },
        base_case: { startLine: 2, endLine: 2, label: "Base case" },
        calculate_midpoint: { startLine: 3, endLine: 3, label: "Midpoint" },
        recurse_left: { startLine: 4, endLine: 4, label: "Recurse left" },
        recurse_right: { startLine: 5, endLine: 5, label: "Recurse right" },
        allocate_left_buffer: { startLine: 6, endLine: 6, label: "Allocate left" },
        allocate_right_buffer: { startLine: 7, endLine: 7, label: "Allocate right" },
        initialize_pointers: { startLine: 8, endLine: 8, label: "Init pointers" },
        compare_heads: { startLine: 10, endLine: 10, label: "Compare left[i] <= right[j]" },
        select_left: { startLine: 10, endLine: 10, label: "Select left" },
        select_right: { startLine: 11, endLine: 11, label: "Select right" },
        write_output: { startLine: 10, endLine: 11, label: "Write output" },
        copy_left_remainder: { startLine: 13, endLine: 13, label: "Copy left remainder" },
        copy_right_remainder: { startLine: 14, endLine: 14, label: "Copy right remainder" },
        return: { startLine: 15, endLine: 15, label: "Return" },
      },
    },
  ]
}
