import type { SourceCodeDefinition } from "../../../core/contracts"

export function getQuickSortSourceCode(): readonly SourceCodeDefinition[] {
  return [
    {
      language: "typescript",
      version: 1,
      executionSupport: "canonical",
      source: `export function quickSort(input: readonly number[]): number[] {
  const a = [...input];

  function swap(x: number, y: number): void {
    if (x === y) return;
    [a[x], a[y]] = [a[y]!, a[x]!];
  }

  function partition(lo: number, hi: number): number {
    const pivotIndex = choosePivot(a, lo, hi);
    if (pivotIndex !== hi - 1) swap(pivotIndex, hi - 1);
    const pivot = a[hi - 1]!;
    let i = lo;

    for (let j = lo; j < hi - 1; j++) {
      if (a[j]! <= pivot) {
        swap(i, j);
        i++;
      }
    }

    swap(i, hi - 1);
    return i;
  }

  function sort(lo: number, hi: number): void {
    if (hi - lo <= 1) return;
    const p = partition(lo, hi);
    sort(lo, p);
    sort(p + 1, hi);
  }

  sort(0, a.length);
  return a;
}`,
      locations: {
        enter_function: { startLine: 26, endLine: 26, label: "Enter quickSort(lo, hi)" },
        base_case: { startLine: 27, endLine: 27, label: "Base case (len <= 1)" },
        select_pivot: { startLine: 10, endLine: 10, label: "Select pivot strategy candidate" },
        compare_pivot_candidates: { startLine: 10, endLine: 10, label: "Compare median-of-three candidates" },
        relocate_pivot: { startLine: 11, endLine: 12, label: "Relocate pivot to hi - 1" },
        initialize_boundary: { startLine: 13, endLine: 13, label: "Initialize boundary i = lo" },
        scan_loop: { startLine: 15, endLine: 15, label: "Scan j in [lo, hi - 1)" },
        compare_element: { startLine: 16, endLine: 16, label: "Compare a[j] <= pivot" },
        swap_elements: { startLine: 17, endLine: 17, label: "Swap a[i] and a[j]" },
        advance_boundary: { startLine: 18, endLine: 18, label: "Advance boundary i++" },
        advance_scan: { startLine: 15, endLine: 15, label: "Advance scan j++" },
        place_pivot: { startLine: 22, endLine: 22, label: "Swap pivot into final index i" },
        return_partition_index: { startLine: 23, endLine: 23, label: "Return finalized pivot index" },
        recurse_left: { startLine: 29, endLine: 29, label: "Recurse left [lo, p)" },
        recurse_right: { startLine: 30, endLine: 30, label: "Recurse right [p + 1, hi)" },
        return: { startLine: 31, endLine: 31, label: "Return from frame" },
      },
    },
    {
      language: "javascript",
      version: 1,
      executionSupport: "synchronized-reference",
      source: `function quickSort(input) {
  const a = [...input];
  const swap = (x, y) => {
    if (x === y) return;
    [a[x], a[y]] = [a[y], a[x]];
  };

  function partition(lo, hi) {
    const pivotIndex = choosePivot(a, lo, hi);
    if (pivotIndex !== hi - 1) swap(pivotIndex, hi - 1);
    const pivot = a[hi - 1];
    let i = lo;
    for (let j = lo; j < hi - 1; j++) {
      if (a[j] <= pivot) {
        swap(i, j);
        i++;
      }
    }
    swap(i, hi - 1);
    return i;
  }

  function sort(lo, hi) {
    if (hi - lo <= 1) return;
    const p = partition(lo, hi);
    sort(lo, p);
    sort(p + 1, hi);
  }

  sort(0, a.length);
  return a;
}`,
      locations: {
        enter_function: { startLine: 23, endLine: 23 },
        base_case: { startLine: 24, endLine: 24 },
        select_pivot: { startLine: 9, endLine: 9 },
        compare_pivot_candidates: { startLine: 9, endLine: 9 },
        relocate_pivot: { startLine: 10, endLine: 11 },
        initialize_boundary: { startLine: 12, endLine: 12 },
        scan_loop: { startLine: 13, endLine: 13 },
        compare_element: { startLine: 14, endLine: 14 },
        swap_elements: { startLine: 15, endLine: 15 },
        advance_boundary: { startLine: 16, endLine: 16 },
        advance_scan: { startLine: 13, endLine: 13 },
        place_pivot: { startLine: 19, endLine: 19 },
        return_partition_index: { startLine: 20, endLine: 20 },
        recurse_left: { startLine: 26, endLine: 26 },
        recurse_right: { startLine: 27, endLine: 27 },
        return: { startLine: 28, endLine: 28 },
      },
    },
    {
      language: "python",
      version: 1,
      executionSupport: "synchronized-reference",
      source: `def quick_sort(arr: list[int]) -> list[int]:
    a = list(arr)

    def swap(x: int, y: int) -> None:
        if x != y:
            a[x], a[y] = a[y], a[x]

    def partition(lo: int, hi: int) -> int:
        pivot_idx = choose_pivot(a, lo, hi)
        if pivot_idx != hi - 1:
            swap(pivot_idx, hi - 1)
        pivot = a[hi - 1]
        i = lo
        for j in range(lo, hi - 1):
            if a[j] <= pivot:
                swap(i, j)
                i += 1
        swap(i, hi - 1)
        return i

    def sort(lo: int, hi: int) -> None:
        if hi - lo <= 1:
            return
        p = partition(lo, hi)
        sort(lo, p)
        sort(p + 1, hi)

    sort(0, len(a))
    return a`,
      locations: {
        enter_function: { startLine: 21, endLine: 21 },
        base_case: { startLine: 22, endLine: 23 },
        select_pivot: { startLine: 9, endLine: 9 },
        compare_pivot_candidates: { startLine: 9, endLine: 9 },
        relocate_pivot: { startLine: 10, endLine: 12 },
        initialize_boundary: { startLine: 13, endLine: 13 },
        scan_loop: { startLine: 14, endLine: 14 },
        compare_element: { startLine: 15, endLine: 15 },
        swap_elements: { startLine: 16, endLine: 16 },
        advance_boundary: { startLine: 17, endLine: 17 },
        advance_scan: { startLine: 14, endLine: 14 },
        place_pivot: { startLine: 18, endLine: 18 },
        return_partition_index: { startLine: 19, endLine: 19 },
        recurse_left: { startLine: 25, endLine: 25 },
        recurse_right: { startLine: 26, endLine: 26 },
        return: { startLine: 26, endLine: 26 },
      },
    },
    {
      language: "c",
      version: 1,
      executionSupport: "synchronized-reference",
      source: `static void swap_int(int *x, int *y) {
    if (x == y) return;
    int t = *x; *x = *y; *y = t;
}

static int partition(int a[], int lo, int hi) {
    int pivot_idx = choose_pivot(a, lo, hi);
    if (pivot_idx != hi - 1) swap_int(&a[pivot_idx], &a[hi - 1]);
    int pivot = a[hi - 1];
    int i = lo;
    for (int j = lo; j < hi - 1; j++) {
        if (a[j] <= pivot) {
            swap_int(&a[i], &a[j]);
            i++;
        }
    }
    swap_int(&a[i], &a[hi - 1]);
    return i;
}

void quick_sort(int a[], int lo, int hi) {
    if (hi - lo <= 1) return;
    int p = partition(a, lo, hi);
    quick_sort(a, lo, p);
    quick_sort(a, p + 1, hi);
}`,
      locations: {
        enter_function: { startLine: 21, endLine: 21 },
        base_case: { startLine: 22, endLine: 22 },
        select_pivot: { startLine: 7, endLine: 7 },
        compare_pivot_candidates: { startLine: 7, endLine: 7 },
        relocate_pivot: { startLine: 8, endLine: 9 },
        initialize_boundary: { startLine: 10, endLine: 10 },
        scan_loop: { startLine: 11, endLine: 11 },
        compare_element: { startLine: 12, endLine: 12 },
        swap_elements: { startLine: 13, endLine: 13 },
        advance_boundary: { startLine: 14, endLine: 14 },
        advance_scan: { startLine: 11, endLine: 11 },
        place_pivot: { startLine: 17, endLine: 17 },
        return_partition_index: { startLine: 18, endLine: 18 },
        recurse_left: { startLine: 24, endLine: 24 },
        recurse_right: { startLine: 25, endLine: 25 },
        return: { startLine: 26, endLine: 26 },
      },
    },
    {
      language: "cpp",
      version: 1,
      executionSupport: "synchronized-reference",
      source: `int partition(std::vector<int>& a, int lo, int hi) {
    int pivotIdx = choosePivot(a, lo, hi);
    if (pivotIdx != hi - 1) std::swap(a[pivotIdx], a[hi - 1]);
    int pivot = a[hi - 1];
    int i = lo;
    for (int j = lo; j < hi - 1; ++j) {
        if (a[j] <= pivot) {
            if (i != j) std::swap(a[i], a[j]);
            ++i;
        }
    }
    if (i != hi - 1) std::swap(a[i], a[hi - 1]);
    return i;
}

void quickSort(std::vector<int>& a, int lo, int hi) {
    if (hi - lo <= 1) return;
    int p = partition(a, lo, hi);
    quickSort(a, lo, p);
    quickSort(a, p + 1, hi);
}`,
      locations: {
        enter_function: { startLine: 16, endLine: 16 },
        base_case: { startLine: 17, endLine: 17 },
        select_pivot: { startLine: 2, endLine: 2 },
        compare_pivot_candidates: { startLine: 2, endLine: 2 },
        relocate_pivot: { startLine: 3, endLine: 4 },
        initialize_boundary: { startLine: 5, endLine: 5 },
        scan_loop: { startLine: 6, endLine: 6 },
        compare_element: { startLine: 7, endLine: 7 },
        swap_elements: { startLine: 8, endLine: 8 },
        advance_boundary: { startLine: 9, endLine: 9 },
        advance_scan: { startLine: 6, endLine: 6 },
        place_pivot: { startLine: 12, endLine: 12 },
        return_partition_index: { startLine: 13, endLine: 13 },
        recurse_left: { startLine: 19, endLine: 19 },
        recurse_right: { startLine: 20, endLine: 20 },
        return: { startLine: 21, endLine: 21 },
      },
    },
    {
      language: "java",
      version: 1,
      executionSupport: "synchronized-reference",
      source: `private static void swap(int[] a, int x, int y) {
    if (x == y) return;
    int t = a[x]; a[x] = a[y]; a[y] = t;
}

private static int partition(int[] a, int lo, int hi) {
    int pivotIdx = choosePivot(a, lo, hi);
    if (pivotIdx != hi - 1) swap(a, pivotIdx, hi - 1);
    int pivot = a[hi - 1];
    int i = lo;
    for (int j = lo; j < hi - 1; j++) {
        if (a[j] <= pivot) {
            swap(a, i, j);
            i++;
        }
    }
    swap(a, i, hi - 1);
    return i;
}

public static void quickSort(int[] a, int lo, int hi) {
    if (hi - lo <= 1) return;
    int p = partition(a, lo, hi);
    quickSort(a, lo, p);
    quickSort(a, p + 1, hi);
}`,
      locations: {
        enter_function: { startLine: 21, endLine: 21 },
        base_case: { startLine: 22, endLine: 22 },
        select_pivot: { startLine: 7, endLine: 7 },
        compare_pivot_candidates: { startLine: 7, endLine: 7 },
        relocate_pivot: { startLine: 8, endLine: 9 },
        initialize_boundary: { startLine: 10, endLine: 10 },
        scan_loop: { startLine: 11, endLine: 11 },
        compare_element: { startLine: 12, endLine: 12 },
        swap_elements: { startLine: 13, endLine: 13 },
        advance_boundary: { startLine: 14, endLine: 14 },
        advance_scan: { startLine: 11, endLine: 11 },
        place_pivot: { startLine: 17, endLine: 17 },
        return_partition_index: { startLine: 18, endLine: 18 },
        recurse_left: { startLine: 24, endLine: 24 },
        recurse_right: { startLine: 25, endLine: 25 },
        return: { startLine: 26, endLine: 26 },
      },
    },
    {
      language: "pseudocode",
      version: 1,
      executionSupport: "synchronized-reference",
      source: `procedure quickSort(a, lo, hi)
  if hi - lo <= 1 then return
  pivotIdx <- choosePivot(a, lo, hi)
  if pivotIdx != hi - 1 then swap(a[pivotIdx], a[hi - 1])
  pivot <- a[hi - 1]
  i <- lo
  for j <- lo to hi - 2 do
    if a[j] <= pivot then
      if i != j then swap(a[i], a[j])
      i <- i + 1
    end if
  end for
  if i != hi - 1 then swap(a[i], a[hi - 1])
  quickSort(a, lo, i)
  quickSort(a, i + 1, hi)
end procedure`,
      locations: {
        enter_function: { startLine: 1, endLine: 1 },
        base_case: { startLine: 2, endLine: 2 },
        select_pivot: { startLine: 3, endLine: 3 },
        compare_pivot_candidates: { startLine: 3, endLine: 3 },
        relocate_pivot: { startLine: 4, endLine: 5 },
        initialize_boundary: { startLine: 6, endLine: 6 },
        scan_loop: { startLine: 7, endLine: 7 },
        compare_element: { startLine: 8, endLine: 8 },
        swap_elements: { startLine: 9, endLine: 9 },
        advance_boundary: { startLine: 10, endLine: 10 },
        advance_scan: { startLine: 7, endLine: 7 },
        place_pivot: { startLine: 13, endLine: 13 },
        return_partition_index: { startLine: 13, endLine: 13 },
        recurse_left: { startLine: 14, endLine: 14 },
        recurse_right: { startLine: 15, endLine: 15 },
        return: { startLine: 16, endLine: 16 },
      },
    },
  ]
}
