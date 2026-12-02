import type { SourceCodeDefinition } from "../../../core/contracts"

export function getCocktailSortSourceCode(): readonly SourceCodeDefinition[] {
  return [
    {
      language: "typescript",
      version: 1,
      executionSupport: "canonical",
      source: `export function cocktailShakerSort(input: readonly number[]): number[] {
  const a = input.slice()
  let left = 0
  let right = a.length - 1

  while (left < right) {
    let swapped = false
    for (let i = left; i < right; i++) {
      if (a[i]! > a[i + 1]!) {
        ;[a[i], a[i + 1]] = [a[i + 1]!, a[i]!]
        swapped = true
      }
    }
    if (!swapped) break
    right--
    if (left >= right) break

    swapped = false
    for (let i = right; i > left; i--) {
      if (a[i - 1]! > a[i]!) {
        ;[a[i - 1], a[i]] = [a[i]!, a[i - 1]!]
        swapped = true
      }
    }
    if (!swapped) break
    left++
  }

  return a
}`,
      locations: {
        initialize_boundaries: { startLine: 2, endLine: 4, label: "Initialize left = 0, right = n - 1" },
        check_active_range: { startLine: 6, endLine: 6, label: "While left < right" },
        reset_forward_flag: { startLine: 7, endLine: 7, label: "Reset forward swapped flag" },
        forward_loop: { startLine: 8, endLine: 8, label: "Forward sweep i = left..right - 1" },
        forward_compare: { startLine: 9, endLine: 9, label: "Compare a[i] > a[i + 1]" },
        forward_swap: { startLine: 10, endLine: 11, label: "Swap adjacent pair & set swapped" },
        forward_early_exit: { startLine: 14, endLine: 14, label: "Break early if no forward swaps" },
        shrink_right: { startLine: 15, endLine: 15, label: "Contract right--" },
        check_convergence: { startLine: 16, endLine: 16, label: "Check boundary convergence" },
        reset_backward_flag: { startLine: 18, endLine: 18, label: "Reset backward swapped flag" },
        backward_loop: { startLine: 19, endLine: 19, label: "Backward sweep i = right..left + 1" },
        backward_compare: { startLine: 20, endLine: 20, label: "Compare a[i - 1] > a[i]" },
        backward_swap: { startLine: 21, endLine: 22, label: "Swap adjacent pair & set swapped" },
        backward_early_exit: { startLine: 25, endLine: 25, label: "Break early if no backward swaps" },
        shrink_left: { startLine: 26, endLine: 26, label: "Contract left++" },
        return_array: { startLine: 29, endLine: 29, label: "Return sorted array" },
      },
    },
    {
      language: "pseudocode",
      version: 1,
      executionSupport: "synchronized-reference",
      source: `procedure cocktailShakerSort(a)
  left <- 0
  right <- length(a) - 1
  while left < right do
    swapped <- false
    for i <- left to right - 1 do
      if a[i] > a[i + 1] then
        swap a[i], a[i + 1]
        swapped <- true
      end if
    end for
    if not swapped then break
    right <- right - 1
    if left >= right then break
    swapped <- false
    for i <- right downto left + 1 do
      if a[i - 1] > a[i] then
        swap a[i - 1], a[i]
        swapped <- true
      end if
    end for
    if not swapped then break
    left <- left + 1
  end while
  return a`,
      locations: {
        initialize_boundaries: { startLine: 2, endLine: 3, label: "Set dual inclusive bounds" },
        check_active_range: { startLine: 4, endLine: 4, label: "Check left < right" },
        reset_forward_flag: { startLine: 5, endLine: 5, label: "Reset forward swapped" },
        forward_loop: { startLine: 6, endLine: 6, label: "Sweep left to right" },
        forward_compare: { startLine: 7, endLine: 7, label: "Compare a[i] > a[i + 1]" },
        forward_swap: { startLine: 8, endLine: 9, label: "Exchange & mark swapped" },
        forward_early_exit: { startLine: 12, endLine: 12, label: "Early exit if swapped is false" },
        shrink_right: { startLine: 13, endLine: 13, label: "Decrement right" },
        check_convergence: { startLine: 14, endLine: 14, label: "Verify boundaries remain open" },
        reset_backward_flag: { startLine: 15, endLine: 15, label: "Reset backward swapped" },
        backward_loop: { startLine: 16, endLine: 16, label: "Sweep right to left" },
        backward_compare: { startLine: 17, endLine: 17, label: "Compare a[i - 1] > a[i]" },
        backward_swap: { startLine: 18, endLine: 19, label: "Exchange & mark swapped" },
        backward_early_exit: { startLine: 22, endLine: 22, label: "Early exit if swapped is false" },
        shrink_left: { startLine: 23, endLine: 23, label: "Increment left" },
        return_array: { startLine: 25, endLine: 25, label: "Return sorted array" },
      },
    },
    {
      language: "python",
      version: 1,
      executionSupport: "synchronized-reference",
      source: `def cocktail_shaker_sort(values: list[int]) -> list[int]:
    a = list(values)
    left, right = 0, len(a) - 1
    while left < right:
        swapped = False
        for i in range(left, right):
            if a[i] > a[i + 1]:
                a[i], a[i + 1] = a[i + 1], a[i]
                swapped = True
        if not swapped:
            break
        right -= 1
        if left >= right:
            break
        swapped = False
        for i in range(right, left, -1):
            if a[i - 1] > a[i]:
                a[i - 1], a[i] = a[i], a[i - 1]
                swapped = True
        if not swapped:
            break
        left += 1
    return a`,
      locations: {
        initialize_boundaries: { startLine: 2, endLine: 3, label: "Initialize bounds" },
        check_active_range: { startLine: 4, endLine: 4, label: "Check left < right" },
        reset_forward_flag: { startLine: 5, endLine: 5, label: "Reset swapped = False" },
        forward_loop: { startLine: 6, endLine: 6, label: "Forward sweep" },
        forward_compare: { startLine: 7, endLine: 7, label: "Compare a[i] > a[i + 1]" },
        forward_swap: { startLine: 8, endLine: 9, label: "Swap pair" },
        forward_early_exit: { startLine: 10, endLine: 11, label: "Break on no forward swaps" },
        shrink_right: { startLine: 12, endLine: 12, label: "right -= 1" },
        check_convergence: { startLine: 13, endLine: 14, label: "Check left >= right" },
        reset_backward_flag: { startLine: 15, endLine: 15, label: "Reset swapped = False" },
        backward_loop: { startLine: 16, endLine: 16, label: "Backward sweep" },
        backward_compare: { startLine: 17, endLine: 17, label: "Compare a[i - 1] > a[i]" },
        backward_swap: { startLine: 18, endLine: 19, label: "Swap pair" },
        backward_early_exit: { startLine: 20, endLine: 21, label: "Break on no backward swaps" },
        shrink_left: { startLine: 22, endLine: 22, label: "left += 1" },
        return_array: { startLine: 23, endLine: 23, label: "Return sorted list" },
      },
    },
    {
      language: "javascript",
      version: 1,
      executionSupport: "synchronized-reference",
      source: `function cocktailShakerSort(values) {
  const a = [...values]
  let left = 0
  let right = a.length - 1
  while (left < right) {
    let swapped = false
    for (let i = left; i < right; i++) {
      if (a[i] > a[i + 1]) {
        ;[a[i], a[i + 1]] = [a[i + 1], a[i]]
        swapped = true
      }
    }
    if (!swapped) break
    right--
    if (left >= right) break
    swapped = false
    for (let i = right; i > left; i--) {
      if (a[i - 1] > a[i]) {
        ;[a[i - 1], a[i]] = [a[i], a[i - 1]]
        swapped = true
      }
    }
    if (!swapped) break
    left++
  }
  return a
}`,
      locations: {
        initialize_boundaries: { startLine: 2, endLine: 4, label: "Copy array & set bounds" },
        check_active_range: { startLine: 5, endLine: 5, label: "While left < right" },
        reset_forward_flag: { startLine: 6, endLine: 6, label: "Reset forward swapped" },
        forward_loop: { startLine: 7, endLine: 7, label: "Forward loop" },
        forward_compare: { startLine: 8, endLine: 8, label: "Compare a[i] > a[i + 1]" },
        forward_swap: { startLine: 9, endLine: 10, label: "Swap pair" },
        forward_early_exit: { startLine: 13, endLine: 13, label: "Early break forward" },
        shrink_right: { startLine: 14, endLine: 14, label: "right--" },
        check_convergence: { startLine: 15, endLine: 15, label: "Break if converged" },
        reset_backward_flag: { startLine: 16, endLine: 16, label: "Reset backward swapped" },
        backward_loop: { startLine: 17, endLine: 17, label: "Backward loop" },
        backward_compare: { startLine: 18, endLine: 18, label: "Compare a[i - 1] > a[i]" },
        backward_swap: { startLine: 19, endLine: 20, label: "Swap pair" },
        backward_early_exit: { startLine: 23, endLine: 23, label: "Early break backward" },
        shrink_left: { startLine: 24, endLine: 24, label: "left++" },
        return_array: { startLine: 26, endLine: 26, label: "Return sorted array" },
      },
    },
    {
      language: "c",
      version: 1,
      executionSupport: "synchronized-reference",
      source: `void cocktailShakerSort(int a[], int n) {
  int left = 0, right = n - 1;
  while (left < right) {
    int swapped = 0;
    for (int i = left; i < right; i++) {
      if (a[i] > a[i + 1]) {
        int tmp = a[i]; a[i] = a[i + 1]; a[i + 1] = tmp;
        swapped = 1;
      }
    }
    if (!swapped) break;
    right--;
    if (left >= right) break;
    swapped = 0;
    for (int i = right; i > left; i--) {
      if (a[i - 1] > a[i]) {
        int tmp = a[i - 1]; a[i - 1] = a[i]; a[i] = tmp;
        swapped = 1;
      }
    }
    if (!swapped) break;
    left++;
  }
}`,
      locations: {
        initialize_boundaries: { startLine: 2, endLine: 2, label: "Initialize left & right" },
        check_active_range: { startLine: 3, endLine: 3, label: "Check left < right" },
        reset_forward_flag: { startLine: 4, endLine: 4, label: "Reset swapped = 0" },
        forward_loop: { startLine: 5, endLine: 5, label: "Forward sweep loop" },
        forward_compare: { startLine: 6, endLine: 6, label: "Compare a[i] > a[i + 1]" },
        forward_swap: { startLine: 7, endLine: 8, label: "Swap adjacent elements" },
        forward_early_exit: { startLine: 11, endLine: 11, label: "Break on !swapped" },
        shrink_right: { startLine: 12, endLine: 12, label: "right--" },
        check_convergence: { startLine: 13, endLine: 13, label: "Check convergence" },
        reset_backward_flag: { startLine: 14, endLine: 14, label: "Reset swapped = 0" },
        backward_loop: { startLine: 15, endLine: 15, label: "Backward sweep loop" },
        backward_compare: { startLine: 16, endLine: 16, label: "Compare a[i - 1] > a[i]" },
        backward_swap: { startLine: 17, endLine: 18, label: "Swap adjacent elements" },
        backward_early_exit: { startLine: 21, endLine: 21, label: "Break on !swapped" },
        shrink_left: { startLine: 22, endLine: 22, label: "left++" },
        return_array: { startLine: 24, endLine: 24, label: "Sorted in-place" },
      },
    },
    {
      language: "cpp",
      version: 1,
      executionSupport: "synchronized-reference",
      source: `void cocktailShakerSort(std::vector<int>& a) {
  if (a.empty()) return;
  int left = 0, right = static_cast<int>(a.size()) - 1;
  while (left < right) {
    bool swapped = false;
    for (int i = left; i < right; ++i) {
      if (a[i] > a[i + 1]) {
        std::swap(a[i], a[i + 1]);
        swapped = true;
      }
    }
    if (!swapped) break;
    --right;
    if (left >= right) break;
    swapped = false;
    for (int i = right; i > left; --i) {
      if (a[i - 1] > a[i]) {
        std::swap(a[i - 1], a[i]);
        swapped = true;
      }
    }
    if (!swapped) break;
    ++left;
  }
}`,
      locations: {
        initialize_boundaries: { startLine: 2, endLine: 3, label: "Guard empty & initialize bounds" },
        check_active_range: { startLine: 4, endLine: 4, label: "While left < right" },
        reset_forward_flag: { startLine: 5, endLine: 5, label: "Reset forward flag" },
        forward_loop: { startLine: 6, endLine: 6, label: "Forward sweep" },
        forward_compare: { startLine: 7, endLine: 7, label: "Compare a[i] > a[i + 1]" },
        forward_swap: { startLine: 8, endLine: 9, label: "std::swap & swapped = true" },
        forward_early_exit: { startLine: 12, endLine: 12, label: "Break early forward" },
        shrink_right: { startLine: 13, endLine: 13, label: "--right" },
        check_convergence: { startLine: 14, endLine: 14, label: "Check left >= right" },
        reset_backward_flag: { startLine: 15, endLine: 15, label: "Reset backward flag" },
        backward_loop: { startLine: 16, endLine: 16, label: "Backward sweep" },
        backward_compare: { startLine: 17, endLine: 17, label: "Compare a[i - 1] > a[i]" },
        backward_swap: { startLine: 18, endLine: 19, label: "std::swap & swapped = true" },
        backward_early_exit: { startLine: 22, endLine: 22, label: "Break early backward" },
        shrink_left: { startLine: 23, endLine: 23, label: "++left" },
        return_array: { startLine: 25, endLine: 25, label: "Sorted in-place" },
      },
    },
    {
      language: "java",
      version: 1,
      executionSupport: "synchronized-reference",
      source: `public static void cocktailShakerSort(int[] a) {
  int left = 0, right = a.length - 1;
  while (left < right) {
    boolean swapped = false;
    for (int i = left; i < right; i++) {
      if (a[i] > a[i + 1]) {
        int tmp = a[i]; a[i] = a[i + 1]; a[i + 1] = tmp;
        swapped = true;
      }
    }
    if (!swapped) break;
    right--;
    if (left >= right) break;
    swapped = false;
    for (int i = right; i > left; i--) {
      if (a[i - 1] > a[i]) {
        int tmp = a[i - 1]; a[i - 1] = a[i]; a[i] = tmp;
        swapped = true;
      }
    }
    if (!swapped) break;
    left++;
  }
}`,
      locations: {
        initialize_boundaries: { startLine: 2, endLine: 2, label: "Initialize left & right" },
        check_active_range: { startLine: 3, endLine: 3, label: "While left < right" },
        reset_forward_flag: { startLine: 4, endLine: 4, label: "Reset forward swapped" },
        forward_loop: { startLine: 5, endLine: 5, label: "Forward sweep" },
        forward_compare: { startLine: 6, endLine: 6, label: "Compare a[i] > a[i + 1]" },
        forward_swap: { startLine: 7, endLine: 8, label: "Swap elements" },
        forward_early_exit: { startLine: 11, endLine: 11, label: "Early break forward" },
        shrink_right: { startLine: 12, endLine: 12, label: "right--" },
        check_convergence: { startLine: 13, endLine: 13, label: "Check convergence" },
        reset_backward_flag: { startLine: 14, endLine: 14, label: "Reset backward swapped" },
        backward_loop: { startLine: 15, endLine: 15, label: "Backward sweep" },
        backward_compare: { startLine: 16, endLine: 16, label: "Compare a[i - 1] > a[i]" },
        backward_swap: { startLine: 17, endLine: 18, label: "Swap elements" },
        backward_early_exit: { startLine: 21, endLine: 21, label: "Early break backward" },
        shrink_left: { startLine: 22, endLine: 22, label: "left++" },
        return_array: { startLine: 24, endLine: 24, label: "Sorted in-place" },
      },
    },
  ]
}
