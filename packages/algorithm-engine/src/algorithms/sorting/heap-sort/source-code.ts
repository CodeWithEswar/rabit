import type { SourceCodeDefinition } from "../../../core/contracts"

export function getHeapSortSourceCode(): readonly SourceCodeDefinition[] {
  return [
    {
      language: "typescript",
      version: 1,
      executionSupport: "canonical",
      source: `export type HeapMode = "max" | "min";

export function heapSort(input: readonly number[], mode: HeapMode = "max"): number[] {
  const a = [...input];
  const better = (x: number, y: number) => (mode === "max" ? x > y : x < y);

  function swap(i: number, j: number): void {
    if (i === j) return;
    [a[i], a[j]] = [a[j]!, a[i]!];
  }

  function siftDown(root: number, size: number): void {
    while (2 * root + 1 < size) {
      let best = root;
      const left = 2 * root + 1;
      const right = left + 1;

      if (better(a[left]!, a[best]!)) {
        best = left;
      }
      if (right < size && better(a[right]!, a[best]!)) {
        best = right;
      }
      if (best === root) return;

      swap(root, best);
      root = best;
    }
  }

  for (let i = Math.floor(a.length / 2) - 1; i >= 0; i--) {
    siftDown(i, a.length);
  }

  for (let end = a.length - 1; end > 0; end--) {
    swap(0, end);
    siftDown(0, end);
  }

  return a;
}`,
      locations: {
        build_loop: { startLine: 30, endLine: 32, label: "Floyd bottom-up heap build loop" },
        select_internal_node: { startLine: 30, endLine: 30, label: "Select internal node i" },
        sift_call: { startLine: 12, endLine: 13, label: "Enter iterative siftDown(root, size)" },
        initialize_candidate: { startLine: 14, endLine: 14, label: "Initialize best = root" },
        calculate_left_child: { startLine: 15, endLine: 15, label: "Compute left = 2 * root + 1" },
        calculate_right_child: { startLine: 16, endLine: 16, label: "Compute right = left + 1" },
        compare_left_child: { startLine: 18, endLine: 18, label: "Compare left child against best" },
        select_left_candidate: { startLine: 19, endLine: 19, label: "Promote left child as best candidate" },
        compare_right_child: { startLine: 21, endLine: 21, label: "Compare right child against best" },
        select_right_candidate: { startLine: 22, endLine: 22, label: "Promote right child as best candidate" },
        check_termination: { startLine: 24, endLine: 24, label: "Stop sift-down when best === root" },
        swap_parent_child: { startLine: 26, endLine: 26, label: "Swap parent and best candidate" },
        advance_root: { startLine: 27, endLine: 27, label: "Descend root = best" },
        extraction_loop: { startLine: 34, endLine: 37, label: "Root extraction & heap boundary loop" },
        swap_root_end: { startLine: 35, endLine: 35, label: "Swap root a[0] with active end a[end]" },
        shrink_heap: { startLine: 34, endLine: 36, label: "Contract heap size to end" },
        restore_heap: { startLine: 36, endLine: 36, label: "Restore heap order via siftDown(0, end)" },
        complete: { startLine: 39, endLine: 40, label: "All positions finalized" },
      },
    },
    {
      language: "pseudocode",
      version: 1,
      executionSupport: "synchronized-reference",
      source: `procedure heapSort(a, mode)
  n <- length(a)
  for i <- floor(n / 2) - 1 downto 0 do
    siftDown(a, i, n, mode)
  end for
  for end <- n - 1 downto 1 do
    swap(a, 0, end)
    siftDown(a, 0, end, mode)
  end for
end procedure

procedure siftDown(a, root, size, mode)
  while 2 * root + 1 < size do
    best <- root
    left <- 2 * root + 1
    right <- left + 1
    if better(a[left], a[best], mode) then
      best <- left
    end if
    if right < size and better(a[right], a[best], mode) then
      best <- right
    end if
    if best = root then return
    swap(a, root, best)
    root <- best
  end while
end procedure`,
      locations: {
        build_loop: { startLine: 3, endLine: 5 },
        select_internal_node: { startLine: 3, endLine: 4 },
        sift_call: { startLine: 12, endLine: 13 },
        initialize_candidate: { startLine: 14, endLine: 14 },
        calculate_left_child: { startLine: 15, endLine: 15 },
        calculate_right_child: { startLine: 16, endLine: 16 },
        compare_left_child: { startLine: 17, endLine: 17 },
        select_left_candidate: { startLine: 18, endLine: 18 },
        compare_right_child: { startLine: 20, endLine: 20 },
        select_right_candidate: { startLine: 21, endLine: 21 },
        check_termination: { startLine: 23, endLine: 23 },
        swap_parent_child: { startLine: 24, endLine: 24 },
        advance_root: { startLine: 25, endLine: 25 },
        extraction_loop: { startLine: 6, endLine: 9 },
        swap_root_end: { startLine: 7, endLine: 7 },
        shrink_heap: { startLine: 6, endLine: 8 },
        restore_heap: { startLine: 8, endLine: 8 },
        complete: { startLine: 10, endLine: 10 },
      },
    },
    {
      language: "python",
      version: 1,
      executionSupport: "synchronized-reference",
      source: `def heap_sort(values: list[int], mode: str = "max") -> list[int]:
    a = list(values)
    n = len(a)
    better = (lambda x, y: x > y) if mode == "max" else (lambda x, y: x < y)

    def sift_down(root: int, size: int) -> None:
        while 2 * root + 1 < size:
            best = root
            left = 2 * root + 1
            right = left + 1
            if better(a[left], a[best]):
                best = left
            if right < size and better(a[right], a[best]):
                best = right
            if best == root:
                return
            a[root], a[best] = a[best], a[root]
            root = best

    for i in range(n // 2 - 1, -1, -1):
        sift_down(i, n)

    for end in range(n - 1, 0, -1):
        a[0], a[end] = a[end], a[0]
        sift_down(0, end)

    return a`,
      locations: {
        build_loop: { startLine: 20, endLine: 21 },
        select_internal_node: { startLine: 20, endLine: 20 },
        sift_call: { startLine: 6, endLine: 7 },
        initialize_candidate: { startLine: 8, endLine: 8 },
        calculate_left_child: { startLine: 9, endLine: 9 },
        calculate_right_child: { startLine: 10, endLine: 10 },
        compare_left_child: { startLine: 11, endLine: 11 },
        select_left_candidate: { startLine: 12, endLine: 12 },
        compare_right_child: { startLine: 13, endLine: 13 },
        select_right_candidate: { startLine: 14, endLine: 14 },
        check_termination: { startLine: 15, endLine: 16 },
        swap_parent_child: { startLine: 17, endLine: 17 },
        advance_root: { startLine: 18, endLine: 18 },
        extraction_loop: { startLine: 23, endLine: 25 },
        swap_root_end: { startLine: 24, endLine: 24 },
        shrink_heap: { startLine: 23, endLine: 25 },
        restore_heap: { startLine: 25, endLine: 25 },
        complete: { startLine: 27, endLine: 27 },
      },
    },
    {
      language: "javascript",
      version: 1,
      executionSupport: "synchronized-reference",
      source: `export function heapSort(input, mode = "max") {
  const a = [...input];
  const better = (x, y) => (mode === "max" ? x > y : x < y);

  function siftDown(root, size) {
    while (2 * root + 1 < size) {
      let best = root;
      const left = 2 * root + 1;
      const right = left + 1;
      if (better(a[left], a[best])) best = left;
      if (right < size && better(a[right], a[best])) best = right;
      if (best === root) return;
      [a[root], a[best]] = [a[best], a[root]];
      root = best;
    }
  }

  for (let i = Math.floor(a.length / 2) - 1; i >= 0; i--) {
    siftDown(i, a.length);
  }
  for (let end = a.length - 1; end > 0; end--) {
    [a[0], a[end]] = [a[end], a[0]];
    siftDown(0, end);
  }
  return a;
}`,
      locations: {
        build_loop: { startLine: 18, endLine: 20 },
        select_internal_node: { startLine: 18, endLine: 18 },
        sift_call: { startLine: 5, endLine: 6 },
        initialize_candidate: { startLine: 7, endLine: 7 },
        calculate_left_child: { startLine: 8, endLine: 8 },
        calculate_right_child: { startLine: 9, endLine: 9 },
        compare_left_child: { startLine: 10, endLine: 10 },
        select_left_candidate: { startLine: 10, endLine: 10 },
        compare_right_child: { startLine: 11, endLine: 11 },
        select_right_candidate: { startLine: 11, endLine: 11 },
        check_termination: { startLine: 12, endLine: 12 },
        swap_parent_child: { startLine: 13, endLine: 13 },
        advance_root: { startLine: 14, endLine: 14 },
        extraction_loop: { startLine: 21, endLine: 24 },
        swap_root_end: { startLine: 22, endLine: 22 },
        shrink_heap: { startLine: 21, endLine: 23 },
        restore_heap: { startLine: 23, endLine: 23 },
        complete: { startLine: 25, endLine: 25 },
      },
    },
    {
      language: "c",
      version: 1,
      executionSupport: "synchronized-reference",
      source: `static int better(int x, int y, int isMax) {
    return isMax ? (x > y) : (x < y);
}

static void siftDown(int a[], int root, int size, int isMax) {
    while (2 * root + 1 < size) {
        int best = root;
        int left = 2 * root + 1;
        int right = left + 1;
        if (better(a[left], a[best], isMax)) best = left;
        if (right < size && better(a[right], a[best], isMax)) best = right;
        if (best == root) return;
        int tmp = a[root]; a[root] = a[best]; a[best] = tmp;
        root = best;
    }
}

void heapSort(int a[], int n, int isMax) {
    for (int i = n / 2 - 1; i >= 0; i--) {
        siftDown(a, i, n, isMax);
    }
    for (int end = n - 1; end > 0; end--) {
        int tmp = a[0]; a[0] = a[end]; a[end] = tmp;
        siftDown(a, 0, end, isMax);
    }
}`,
      locations: {
        build_loop: { startLine: 19, endLine: 21 },
        select_internal_node: { startLine: 19, endLine: 19 },
        sift_call: { startLine: 5, endLine: 6 },
        initialize_candidate: { startLine: 7, endLine: 7 },
        calculate_left_child: { startLine: 8, endLine: 8 },
        calculate_right_child: { startLine: 9, endLine: 9 },
        compare_left_child: { startLine: 10, endLine: 10 },
        select_left_candidate: { startLine: 10, endLine: 10 },
        compare_right_child: { startLine: 11, endLine: 11 },
        select_right_candidate: { startLine: 11, endLine: 11 },
        check_termination: { startLine: 12, endLine: 12 },
        swap_parent_child: { startLine: 13, endLine: 13 },
        advance_root: { startLine: 14, endLine: 14 },
        extraction_loop: { startLine: 22, endLine: 25 },
        swap_root_end: { startLine: 23, endLine: 23 },
        shrink_heap: { startLine: 22, endLine: 24 },
        restore_heap: { startLine: 24, endLine: 24 },
        complete: { startLine: 26, endLine: 26 },
      },
    },
    {
      language: "cpp",
      version: 1,
      executionSupport: "synchronized-reference",
      source: `#include <utility>
#include <vector>

void siftDown(std::vector<int>& a, int root, int size, bool isMax) {
    auto better = [&](int x, int y) { return isMax ? (x > y) : (x < y); };
    while (2 * root + 1 < size) {
        int best = root;
        int left = 2 * root + 1;
        int right = left + 1;
        if (better(a[left], a[best])) best = left;
        if (right < size && better(a[right], a[best])) best = right;
        if (best == root) return;
        std::swap(a[root], a[best]);
        root = best;
    }
}

void heapSort(std::vector<int>& a, bool isMax = true) {
    int n = static_cast<int>(a.size());
    for (int i = n / 2 - 1; i >= 0; --i) {
        siftDown(a, i, n, isMax);
    }
    for (int end = n - 1; end > 0; --end) {
        std::swap(a[0], a[end]);
        siftDown(a, 0, end, isMax);
    }
}`,
      locations: {
        build_loop: { startLine: 20, endLine: 22 },
        select_internal_node: { startLine: 20, endLine: 20 },
        sift_call: { startLine: 4, endLine: 6 },
        initialize_candidate: { startLine: 7, endLine: 7 },
        calculate_left_child: { startLine: 8, endLine: 8 },
        calculate_right_child: { startLine: 9, endLine: 9 },
        compare_left_child: { startLine: 10, endLine: 10 },
        select_left_candidate: { startLine: 10, endLine: 10 },
        compare_right_child: { startLine: 11, endLine: 11 },
        select_right_candidate: { startLine: 11, endLine: 11 },
        check_termination: { startLine: 12, endLine: 12 },
        swap_parent_child: { startLine: 13, endLine: 13 },
        advance_root: { startLine: 14, endLine: 14 },
        extraction_loop: { startLine: 23, endLine: 26 },
        swap_root_end: { startLine: 24, endLine: 24 },
        shrink_heap: { startLine: 23, endLine: 25 },
        restore_heap: { startLine: 25, endLine: 25 },
        complete: { startLine: 27, endLine: 27 },
      },
    },
    {
      language: "java",
      version: 1,
      executionSupport: "synchronized-reference",
      source: `public class HeapSort {
    private static boolean better(int x, int y, boolean isMax) {
        return isMax ? x > y : x < y;
    }

    private static void siftDown(int[] a, int root, int size, boolean isMax) {
        while (2 * root + 1 < size) {
            int best = root;
            int left = 2 * root + 1;
            int right = left + 1;
            if (better(a[left], a[best], isMax)) best = left;
            if (right < size && better(a[right], a[best], isMax)) best = right;
            if (best == root) return;
            int tmp = a[root]; a[root] = a[best]; a[best] = tmp;
            root = best;
        }
    }

    public static void sort(int[] a, boolean isMax) {
        for (int i = a.length / 2 - 1; i >= 0; i--) {
            siftDown(a, i, a.length, isMax);
        }
        for (int end = a.length - 1; end > 0; end--) {
            int tmp = a[0]; a[0] = a[end]; a[end] = tmp;
            siftDown(a, 0, end, isMax);
        }
    }
}`,
      locations: {
        build_loop: { startLine: 20, endLine: 22 },
        select_internal_node: { startLine: 20, endLine: 20 },
        sift_call: { startLine: 6, endLine: 7 },
        initialize_candidate: { startLine: 8, endLine: 8 },
        calculate_left_child: { startLine: 9, endLine: 9 },
        calculate_right_child: { startLine: 10, endLine: 10 },
        compare_left_child: { startLine: 11, endLine: 11 },
        select_left_candidate: { startLine: 11, endLine: 11 },
        compare_right_child: { startLine: 12, endLine: 12 },
        select_right_candidate: { startLine: 12, endLine: 12 },
        check_termination: { startLine: 13, endLine: 13 },
        swap_parent_child: { startLine: 14, endLine: 14 },
        advance_root: { startLine: 15, endLine: 15 },
        extraction_loop: { startLine: 23, endLine: 26 },
        swap_root_end: { startLine: 24, endLine: 24 },
        shrink_heap: { startLine: 23, endLine: 25 },
        restore_heap: { startLine: 25, endLine: 25 },
        complete: { startLine: 27, endLine: 27 },
      },
    },
  ]
}
