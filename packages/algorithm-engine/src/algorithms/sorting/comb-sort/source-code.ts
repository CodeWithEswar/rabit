import type { SourceCodeDefinition } from "../../../core/contracts"

export function getCombSortSourceCode(): readonly SourceCodeDefinition[] {
  return [
    {
      language: "typescript",
      version: 1,
      executionSupport: "canonical",
      source: `export function combSort(input: readonly number[], shrinkFactor = 1.3): number[] {
  if (!Number.isFinite(shrinkFactor) || shrinkFactor <= 1) throw new Error("Invalid shrink factor")
  const a = input.slice()
  if (a.length < 2) return a

  let gap = a.length
  let swapped = true
  while (gap > 1 || swapped) {
    gap = Math.floor(gap / shrinkFactor)
    gap = Math.max(1, gap)
    swapped = false
    for (let i = 0; i + gap < a.length; i++) {
      const j = i + gap
      if (a[i]! > a[j]!) {
        ;[a[i], a[j]] = [a[j]!, a[i]!]
        swapped = true
      }
    }
  }
  return a
}`,
      locations: {
        validate_shrink_factor: { startLine: 2, endLine: 2, label: "Validate shrink factor" },
        handle_trivial_input: { startLine: 3, endLine: 4, label: "Handle n < 2 early exit" },
        initialize_gap: { startLine: 6, endLine: 6, label: "Initialize gap = n" },
        initialize_swap_flag: { startLine: 7, endLine: 7, label: "Initialize swapped = true" },
        check_convergence_condition: { startLine: 8, endLine: 8, label: "Check gap > 1 || swapped" },
        reduce_gap: { startLine: 9, endLine: 9, label: "gap = floor(gap / shrinkFactor)" },
        clamp_gap: { startLine: 10, endLine: 10, label: "Clamp gap = max(1, gap)" },
        reset_swap_flag: { startLine: 11, endLine: 11, label: "Reset swapped = false" },
        iterate_comparison_pairs: { startLine: 12, endLine: 12, label: "Sweep i = 0 .. n - gap - 1" },
        calculate_right_index: { startLine: 13, endLine: 13, label: "Compute j = i + gap" },
        compare_values: { startLine: 14, endLine: 14, label: "Compare a[i] > a[j]" },
        exchange_elements: { startLine: 15, endLine: 15, label: "Exchange a[i] and a[j]" },
        update_swap_flag: { startLine: 16, endLine: 16, label: "Set swapped = true" },
        return_array: { startLine: 20, endLine: 20, label: "Return converged array" },
      },
    },
    {
      language: "pseudocode",
      version: 1,
      executionSupport: "synchronized-reference",
      source: `procedure combSort(a, shrinkFactor)
  assert shrinkFactor > 1
  if length(a) < 2 then return a
  gap <- length(a)
  swapped <- true
  while gap > 1 or swapped do
    gap <- floor(gap / shrinkFactor)
    gap <- max(1, gap)
    swapped <- false
    for i <- 0 to length(a) - gap - 1 do
      j <- i + gap
      if a[i] > a[j] then
        swap a[i], a[j]
        swapped <- true
      end if
    end for
  end while
  return a`,
      locations: {
        validate_shrink_factor: { startLine: 2, endLine: 2, label: "Validate shrink factor > 1" },
        handle_trivial_input: { startLine: 3, endLine: 3, label: "Handle n < 2" },
        initialize_gap: { startLine: 4, endLine: 4, label: "Set gap = length(a)" },
        initialize_swap_flag: { startLine: 5, endLine: 5, label: "Set swapped = true" },
        check_convergence_condition: { startLine: 6, endLine: 6, label: "While gap > 1 or swapped" },
        reduce_gap: { startLine: 7, endLine: 7, label: "Divide and floor gap" },
        clamp_gap: { startLine: 8, endLine: 8, label: "Clamp minimum gap = 1" },
        reset_swap_flag: { startLine: 9, endLine: 9, label: "Reset swapped = false" },
        iterate_comparison_pairs: { startLine: 10, endLine: 10, label: "Loop i from 0 to n - gap - 1" },
        calculate_right_index: { startLine: 11, endLine: 11, label: "Set j = i + gap" },
        compare_values: { startLine: 12, endLine: 12, label: "Compare a[i] > a[j]" },
        exchange_elements: { startLine: 13, endLine: 13, label: "Swap a[i] and a[j]" },
        update_swap_flag: { startLine: 14, endLine: 14, label: "Set swapped = true" },
        return_array: { startLine: 18, endLine: 18, label: "Return sorted array" },
      },
    },
    {
      language: "python",
      version: 1,
      executionSupport: "synchronized-reference",
      source: `def comb_sort(values: list[int], shrink_factor: float = 1.3) -> list[int]:
    if not (shrink_factor > 1.0): raise ValueError("Invalid shrink factor")
    a = list(values)
    if len(a) < 2: return a
    gap = len(a)
    swapped = True
    while gap > 1 or swapped:
        gap = int(gap // shrink_factor)
        gap = max(1, gap)
        swapped = False
        for i in range(0, len(a) - gap):
            j = i + gap
            if a[i] > a[j]:
                a[i], a[j] = a[j], a[i]
                swapped = True
    return a`,
      locations: {
        validate_shrink_factor: { startLine: 2, endLine: 2, label: "Validate shrink factor" },
        handle_trivial_input: { startLine: 3, endLine: 4, label: "Handle n < 2" },
        initialize_gap: { startLine: 5, endLine: 5, label: "gap = len(a)" },
        initialize_swap_flag: { startLine: 6, endLine: 6, label: "swapped = True" },
        check_convergence_condition: { startLine: 7, endLine: 7, label: "while gap > 1 or swapped" },
        reduce_gap: { startLine: 8, endLine: 8, label: "gap //= shrink_factor" },
        clamp_gap: { startLine: 9, endLine: 9, label: "gap = max(1, gap)" },
        reset_swap_flag: { startLine: 10, endLine: 10, label: "swapped = False" },
        iterate_comparison_pairs: { startLine: 11, endLine: 11, label: "for i in range(len(a) - gap)" },
        calculate_right_index: { startLine: 12, endLine: 12, label: "j = i + gap" },
        compare_values: { startLine: 13, endLine: 13, label: "if a[i] > a[j]" },
        exchange_elements: { startLine: 14, endLine: 14, label: "swap a[i], a[j]" },
        update_swap_flag: { startLine: 15, endLine: 15, label: "swapped = True" },
        return_array: { startLine: 16, endLine: 16, label: "return a" },
      },
    },
    {
      language: "javascript",
      version: 1,
      executionSupport: "synchronized-reference",
      source: `function combSort(values, shrinkFactor = 1.3) {
  if (!Number.isFinite(shrinkFactor) || shrinkFactor <= 1) throw new Error("Invalid shrink factor")
  const a = [...values]
  if (a.length < 2) return a
  let gap = a.length
  let swapped = true
  while (gap > 1 || swapped) {
    gap = Math.floor(gap / shrinkFactor)
    gap = Math.max(1, gap)
    swapped = false
    for (let i = 0; i + gap < a.length; i++) {
      const j = i + gap
      if (a[i] > a[j]) {
        ;[a[i], a[j]] = [a[j], a[i]]
        swapped = true
      }
    }
  }
  return a
}`,
      locations: {
        validate_shrink_factor: { startLine: 2, endLine: 2, label: "Validate shrink factor" },
        handle_trivial_input: { startLine: 3, endLine: 4, label: "Copy & guard n < 2" },
        initialize_gap: { startLine: 5, endLine: 5, label: "gap = a.length" },
        initialize_swap_flag: { startLine: 6, endLine: 6, label: "swapped = true" },
        check_convergence_condition: { startLine: 7, endLine: 7, label: "while (gap > 1 || swapped)" },
        reduce_gap: { startLine: 8, endLine: 8, label: "gap = floor(gap / shrinkFactor)" },
        clamp_gap: { startLine: 9, endLine: 9, label: "gap = max(1, gap)" },
        reset_swap_flag: { startLine: 10, endLine: 10, label: "swapped = false" },
        iterate_comparison_pairs: { startLine: 11, endLine: 11, label: "for i + gap < a.length" },
        calculate_right_index: { startLine: 12, endLine: 12, label: "j = i + gap" },
        compare_values: { startLine: 13, endLine: 13, label: "Compare a[i] > a[j]" },
        exchange_elements: { startLine: 14, endLine: 14, label: "Swap a[i] and a[j]" },
        update_swap_flag: { startLine: 15, endLine: 15, label: "swapped = true" },
        return_array: { startLine: 19, endLine: 19, label: "Return a" },
      },
    },
    {
      language: "c",
      version: 1,
      executionSupport: "synchronized-reference",
      source: `void combSort(int a[], int n, double shrinkFactor) {
  if (!(shrinkFactor > 1.0)) return;
  if (n < 2) return;
  int gap = n;
  int swapped = 1;
  while (gap > 1 || swapped) {
    gap = (int)(gap / shrinkFactor);
    if (gap < 1) gap = 1;
    swapped = 0;
    for (int i = 0; i + gap < n; i++) {
      int j = i + gap;
      if (a[i] > a[j]) {
        int tmp = a[i]; a[i] = a[j]; a[j] = tmp;
        swapped = 1;
      }
    }
  }
}`,
      locations: {
        validate_shrink_factor: { startLine: 2, endLine: 2, label: "Guard shrink factor > 1" },
        handle_trivial_input: { startLine: 3, endLine: 3, label: "Guard n < 2" },
        initialize_gap: { startLine: 4, endLine: 4, label: "int gap = n" },
        initialize_swap_flag: { startLine: 5, endLine: 5, label: "int swapped = 1" },
        check_convergence_condition: { startLine: 6, endLine: 6, label: "while (gap > 1 || swapped)" },
        reduce_gap: { startLine: 7, endLine: 7, label: "gap = (int)(gap / shrinkFactor)" },
        clamp_gap: { startLine: 8, endLine: 8, label: "if (gap < 1) gap = 1" },
        reset_swap_flag: { startLine: 9, endLine: 9, label: "swapped = 0" },
        iterate_comparison_pairs: { startLine: 10, endLine: 10, label: "for i + gap < n" },
        calculate_right_index: { startLine: 11, endLine: 11, label: "int j = i + gap" },
        compare_values: { startLine: 12, endLine: 12, label: "Compare a[i] > a[j]" },
        exchange_elements: { startLine: 13, endLine: 13, label: "Swap a[i] and a[j]" },
        update_swap_flag: { startLine: 14, endLine: 14, label: "swapped = 1" },
        return_array: { startLine: 18, endLine: 18, label: "Sorted in-place" },
      },
    },
    {
      language: "cpp",
      version: 1,
      executionSupport: "synchronized-reference",
      source: `void combSort(std::vector<int>& a, double shrinkFactor = 1.3) {
  if (!(shrinkFactor > 1.0) || a.size() < 2) return;
  int n = static_cast<int>(a.size());
  int gap = n;
  bool swapped = true;
  while (gap > 1 || swapped) {
    gap = static_cast<int>(std::floor(gap / shrinkFactor));
    gap = std::max(1, gap);
    swapped = false;
    for (int i = 0; i + gap < n; ++i) {
      int j = i + gap;
      if (a[i] > a[j]) {
        std::swap(a[i], a[j]);
        swapped = true;
      }
    }
  }
}`,
      locations: {
        validate_shrink_factor: { startLine: 2, endLine: 2, label: "Validate factor" },
        handle_trivial_input: { startLine: 2, endLine: 3, label: "Guard n < 2" },
        initialize_gap: { startLine: 4, endLine: 4, label: "int gap = n" },
        initialize_swap_flag: { startLine: 5, endLine: 5, label: "bool swapped = true" },
        check_convergence_condition: { startLine: 6, endLine: 6, label: "while (gap > 1 || swapped)" },
        reduce_gap: { startLine: 7, endLine: 7, label: "Floor quotient" },
        clamp_gap: { startLine: 8, endLine: 8, label: "gap = max(1, gap)" },
        reset_swap_flag: { startLine: 9, endLine: 9, label: "swapped = false" },
        iterate_comparison_pairs: { startLine: 10, endLine: 10, label: "for i + gap < n" },
        calculate_right_index: { startLine: 11, endLine: 11, label: "int j = i + gap" },
        compare_values: { startLine: 12, endLine: 12, label: "Compare a[i] > a[j]" },
        exchange_elements: { startLine: 13, endLine: 13, label: "std::swap(a[i], a[j])" },
        update_swap_flag: { startLine: 14, endLine: 14, label: "swapped = true" },
        return_array: { startLine: 17, endLine: 17, label: "Sorted in-place" },
      },
    },
    {
      language: "java",
      version: 1,
      executionSupport: "synchronized-reference",
      source: `public static void combSort(int[] a, double shrinkFactor) {
  if (!(shrinkFactor > 1.0)) throw new IllegalArgumentException("Invalid shrink factor");
  if (a.length < 2) return;
  int gap = a.length;
  boolean swapped = true;
  while (gap > 1 || swapped) {
    gap = (int) Math.floor(gap / shrinkFactor);
    gap = Math.max(1, gap);
    swapped = false;
    for (int i = 0; i + gap < a.length; i++) {
      int j = i + gap;
      if (a[i] > a[j]) {
        int tmp = a[i]; a[i] = a[j]; a[j] = tmp;
        swapped = true;
      }
    }
  }
}`,
      locations: {
        validate_shrink_factor: { startLine: 2, endLine: 2, label: "Validate shrink factor" },
        handle_trivial_input: { startLine: 3, endLine: 3, label: "Handle a.length < 2" },
        initialize_gap: { startLine: 4, endLine: 4, label: "int gap = a.length" },
        initialize_swap_flag: { startLine: 5, endLine: 5, label: "boolean swapped = true" },
        check_convergence_condition: { startLine: 6, endLine: 6, label: "while (gap > 1 || swapped)" },
        reduce_gap: { startLine: 7, endLine: 7, label: "Floor gap division" },
        clamp_gap: { startLine: 8, endLine: 8, label: "Clamp to 1" },
        reset_swap_flag: { startLine: 9, endLine: 9, label: "swapped = false" },
        iterate_comparison_pairs: { startLine: 10, endLine: 10, label: "Loop i + gap < a.length" },
        calculate_right_index: { startLine: 11, endLine: 11, label: "int j = i + gap" },
        compare_values: { startLine: 12, endLine: 12, label: "Compare a[i] > a[j]" },
        exchange_elements: { startLine: 13, endLine: 13, label: "Swap a[i] and a[j]" },
        update_swap_flag: { startLine: 14, endLine: 14, label: "swapped = true" },
        return_array: { startLine: 17, endLine: 17, label: "Sorted in-place" },
      },
    },
  ]
}
