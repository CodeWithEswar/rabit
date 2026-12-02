import type { SourceCodeDefinition } from "../../../core/contracts"

export function getCountingSortSourceCode(): readonly SourceCodeDefinition[] {
  return [
    {
      language: "typescript",
      version: 1,
      executionSupport: "canonical",
      source: `export interface SortElement {
  id: string;
  value: number;
  originalIndex: number;
}

export function countingSort(input: readonly SortElement[], maxRange = 256): SortElement[] {
  const n = input.length;
  if (n === 0) return [];
  for (const el of input) {
    if (!Number.isSafeInteger(el.value)) throw new Error("Counting Sort requires safe integers");
  }

  let min = input[0]!.value;
  let max = input[0]!.value;
  for (let i = 1; i < n; i++) {
    if (input[i]!.value < min) min = input[i]!.value;
    if (input[i]!.value > max) max = input[i]!.value;
  }

  const k = max - min + 1;
  if (!Number.isSafeInteger(k) || k <= 0 || k > maxRange) {
    throw new Error("Unsupported counting range");
  }

  const count = new Array<number>(k).fill(0);
  for (let i = 0; i < n; i++) {
    const j = input[i]!.value - min;
    count[j]!++;
  }

  for (let j = 1; j < k; j++) {
    count[j]! += count[j - 1]!;
  }

  const output = new Array<SortElement>(n);
  for (let i = n - 1; i >= 0; i--) {
    const j = input[i]!.value - min;
    const position = count[j]! - 1;
    output[position] = input[i]!;
    count[j]!--;
  }

  return output;
}`,
      locations: {
        validate_input: { startLine: 10, endLine: 12, label: "Validate safe integer keys" },
        empty_input: { startLine: 9, endLine: 9, label: "Return [] immediately for empty input" },
        initialize_min_max: { startLine: 14, endLine: 15, label: "Initialize min & max from input[0]" },
        scan_range: { startLine: 16, endLine: 16, label: "Scan input[1..n-1] for key extremes" },
        update_minimum: { startLine: 17, endLine: 17, label: "Update running minimum" },
        update_maximum: { startLine: 18, endLine: 18, label: "Update running maximum" },
        calculate_range: { startLine: 21, endLine: 21, label: "Compute range k = max - min + 1" },
        validate_range: { startLine: 22, endLine: 24, label: "Guard bounded dense allocation" },
        allocate_count: { startLine: 26, endLine: 26, label: "Allocate and zero count[0..k-1]" },
        frequency_loop: { startLine: 27, endLine: 27, label: "Traverse input[0..n-1] left-to-right" },
        map_value_to_index: { startLine: 28, endLine: 28, label: "Map key via j = value - min" },
        increment_frequency: { startLine: 29, endLine: 29, label: "Increment count[j]" },
        prefix_loop: { startLine: 32, endLine: 32, label: "Accumulate prefix sums j = 1..k-1" },
        add_previous_count: { startLine: 33, endLine: 33, label: "count[j] += count[j - 1]" },
        allocate_output: { startLine: 36, endLine: 36, label: "Allocate unfilled output[0..n-1]" },
        reverse_input_loop: { startLine: 37, endLine: 37, label: "Traverse input right-to-left for stability" },
        calculate_destination: { startLine: 38, endLine: 39, label: "Compute destination position = count[j] - 1" },
        write_output: { startLine: 40, endLine: 40, label: "Write element identity into output[position]" },
        decrement_cursor: { startLine: 41, endLine: 41, label: "Decrement placement cursor count[j]--" },
        return_output: { startLine: 44, endLine: 44, label: "Return stable sorted output buffer" },
      },
    },
    {
      language: "pseudocode",
      version: 1,
      executionSupport: "synchronized-reference",
      source: `procedure countingSort(input, maxRange)
  n <- length(input)
  if n = 0 then return []
  min <- input[0].value; max <- input[0].value
  for i <- 1 to n - 1 do
    if input[i].value < min then min <- input[i].value
    if input[i].value > max then max <- input[i].value
  end for
  k <- max - min + 1
  assert 0 < k <= maxRange
  count <- array(k, 0)
  for i <- 0 to n - 1 do
    j <- input[i].value - min
    count[j] <- count[j] + 1
  end for
  for j <- 1 to k - 1 do
    count[j] <- count[j] + count[j - 1]
  end for
  output <- array(n, null)
  for i <- n - 1 downto 0 do
    j <- input[i].value - min
    position <- count[j] - 1
    output[position] <- input[i]
    count[j] <- count[j] - 1
  end for
  return output
end procedure`,
      locations: {
        validate_input: { startLine: 1, endLine: 2 },
        empty_input: { startLine: 3, endLine: 3 },
        initialize_min_max: { startLine: 4, endLine: 4 },
        scan_range: { startLine: 5, endLine: 5 },
        update_minimum: { startLine: 6, endLine: 6 },
        update_maximum: { startLine: 7, endLine: 7 },
        calculate_range: { startLine: 9, endLine: 9 },
        validate_range: { startLine: 10, endLine: 10 },
        allocate_count: { startLine: 11, endLine: 11 },
        frequency_loop: { startLine: 12, endLine: 12 },
        map_value_to_index: { startLine: 13, endLine: 13 },
        increment_frequency: { startLine: 14, endLine: 14 },
        prefix_loop: { startLine: 16, endLine: 16 },
        add_previous_count: { startLine: 17, endLine: 17 },
        allocate_output: { startLine: 19, endLine: 19 },
        reverse_input_loop: { startLine: 20, endLine: 20 },
        calculate_destination: { startLine: 21, endLine: 22 },
        write_output: { startLine: 23, endLine: 23 },
        decrement_cursor: { startLine: 24, endLine: 24 },
        return_output: { startLine: 26, endLine: 26 },
      },
    },
    {
      language: "python",
      version: 1,
      executionSupport: "synchronized-reference",
      source: `def counting_sort(elements: list[tuple[int, int]], max_range: int = 256):
    n = len(elements)
    if n == 0:
        return []
    minimum = maximum = elements[0][0]
    for val, _ in elements[1:]:
        if val < minimum:
            minimum = val
        if val > maximum:
            maximum = val
    k = maximum - minimum + 1
    if k <= 0 or k > max_range:
        raise ValueError("Unsupported counting range")
    count = [0] * k
    for val, _ in elements:
        j = val - minimum
        count[j] += 1
    for j in range(1, k):
        count[j] += count[j - 1]
    output = [None] * n
    for i in range(n - 1, -1, -1):
        j = elements[i][0] - minimum
        position = count[j] - 1
        output[position] = elements[i]
        count[j] -= 1
    return output`,
      locations: {
        validate_input: { startLine: 1, endLine: 2 },
        empty_input: { startLine: 3, endLine: 4 },
        initialize_min_max: { startLine: 5, endLine: 5 },
        scan_range: { startLine: 6, endLine: 6 },
        update_minimum: { startLine: 7, endLine: 8 },
        update_maximum: { startLine: 9, endLine: 10 },
        calculate_range: { startLine: 11, endLine: 11 },
        validate_range: { startLine: 12, endLine: 13 },
        allocate_count: { startLine: 14, endLine: 14 },
        frequency_loop: { startLine: 15, endLine: 15 },
        map_value_to_index: { startLine: 16, endLine: 16 },
        increment_frequency: { startLine: 17, endLine: 17 },
        prefix_loop: { startLine: 18, endLine: 18 },
        add_previous_count: { startLine: 19, endLine: 19 },
        allocate_output: { startLine: 20, endLine: 20 },
        reverse_input_loop: { startLine: 21, endLine: 21 },
        calculate_destination: { startLine: 22, endLine: 23 },
        write_output: { startLine: 24, endLine: 24 },
        decrement_cursor: { startLine: 25, endLine: 25 },
        return_output: { startLine: 26, endLine: 26 },
      },
    },
    {
      language: "javascript",
      version: 1,
      executionSupport: "synchronized-reference",
      source: `export function countingSort(input, maxRange = 256) {
  const n = input.length;
  if (n === 0) return [];
  let min = input[0].value;
  let max = input[0].value;
  for (let i = 1; i < n; i++) {
    if (input[i].value < min) min = input[i].value;
    if (input[i].value > max) max = input[i].value;
  }
  const k = max - min + 1;
  if (!Number.isSafeInteger(k) || k <= 0 || k > maxRange) {
    throw new Error("Unsupported counting range");
  }
  const count = new Array(k).fill(0);
  for (let i = 0; i < n; i++) {
    const j = input[i].value - min;
    count[j]++;
  }
  for (let j = 1; j < k; j++) {
    count[j] += count[j - 1];
  }
  const output = new Array(n);
  for (let i = n - 1; i >= 0; i--) {
    const j = input[i].value - min;
    const position = count[j] - 1;
    output[position] = input[i];
    count[j]--;
  }
  return output;
}`,
      locations: {
        validate_input: { startLine: 1, endLine: 2 },
        empty_input: { startLine: 3, endLine: 3 },
        initialize_min_max: { startLine: 4, endLine: 5 },
        scan_range: { startLine: 6, endLine: 6 },
        update_minimum: { startLine: 7, endLine: 7 },
        update_maximum: { startLine: 8, endLine: 8 },
        calculate_range: { startLine: 10, endLine: 10 },
        validate_range: { startLine: 11, endLine: 13 },
        allocate_count: { startLine: 14, endLine: 14 },
        frequency_loop: { startLine: 15, endLine: 15 },
        map_value_to_index: { startLine: 16, endLine: 16 },
        increment_frequency: { startLine: 17, endLine: 17 },
        prefix_loop: { startLine: 19, endLine: 19 },
        add_previous_count: { startLine: 20, endLine: 20 },
        allocate_output: { startLine: 22, endLine: 22 },
        reverse_input_loop: { startLine: 23, endLine: 23 },
        calculate_destination: { startLine: 24, endLine: 25 },
        write_output: { startLine: 26, endLine: 26 },
        decrement_cursor: { startLine: 27, endLine: 27 },
        return_output: { startLine: 29, endLine: 29 },
      },
    },
    {
      language: "c",
      version: 1,
      executionSupport: "synchronized-reference",
      source: `#include <stdlib.h>
#include <stddef.h>

typedef struct { int value; size_t original_index; } SortItem;

int counting_sort(const SortItem *in, SortItem *out, size_t n, long long max_range) {
    if (n == 0) return 0;
    long long min = in[0].value, max = in[0].value;
    for (size_t i = 1; i < n; i++) {
        if (in[i].value < min) min = in[i].value;
        if (in[i].value > max) max = in[i].value;
    }
    long long k = max - min + 1;
    if (k <= 0 || k > max_range) return -1;
    size_t *count = (size_t *)calloc((size_t)k, sizeof(size_t));
    if (!count) return -1;
    for (size_t i = 0; i < n; i++) {
        size_t j = (size_t)(in[i].value - min);
        count[j]++;
    }
    for (size_t j = 1; j < (size_t)k; j++) {
        count[j] += count[j - 1];
    }
    for (size_t idx = n; idx-- > 0;) {
        size_t j = (size_t)(in[idx].value - min);
        size_t pos = --count[j];
        out[pos] = in[idx];
    }
    free(count);
    return 0;
}`,
      locations: {
        validate_input: { startLine: 6, endLine: 6 },
        empty_input: { startLine: 7, endLine: 7 },
        initialize_min_max: { startLine: 8, endLine: 8 },
        scan_range: { startLine: 9, endLine: 9 },
        update_minimum: { startLine: 10, endLine: 10 },
        update_maximum: { startLine: 11, endLine: 11 },
        calculate_range: { startLine: 13, endLine: 13 },
        validate_range: { startLine: 14, endLine: 14 },
        allocate_count: { startLine: 15, endLine: 15 },
        frequency_loop: { startLine: 17, endLine: 17 },
        map_value_to_index: { startLine: 18, endLine: 18 },
        increment_frequency: { startLine: 19, endLine: 19 },
        prefix_loop: { startLine: 21, endLine: 21 },
        add_previous_count: { startLine: 22, endLine: 22 },
        allocate_output: { startLine: 24, endLine: 24 },
        reverse_input_loop: { startLine: 24, endLine: 24 },
        calculate_destination: { startLine: 25, endLine: 26 },
        write_output: { startLine: 27, endLine: 27 },
        decrement_cursor: { startLine: 26, endLine: 26 },
        return_output: { startLine: 30, endLine: 30 },
      },
    },
    {
      language: "cpp",
      version: 1,
      executionSupport: "synchronized-reference",
      source: `#include <stdexcept>
#include <vector>

struct SortItem { int value; std::size_t originalIndex; };

std::vector<SortItem> countingSort(const std::vector<SortItem>& input, long long maxRange = 256) {
    if (input.empty()) return {};
    long long minVal = input[0].value, maxVal = input[0].value;
    for (std::size_t i = 1; i < input.size(); ++i) {
        if (input[i].value < minVal) minVal = input[i].value;
        if (input[i].value > maxVal) maxVal = input[i].value;
    }
    long long k = maxVal - minVal + 1;
    if (k <= 0 || k > maxRange) throw std::runtime_error("Unsupported range");
    std::vector<std::size_t> count(static_cast<std::size_t>(k), 0);
    for (const auto& el : input) {
        auto j = static_cast<std::size_t>(el.value - minVal);
        count[j]++;
    }
    for (std::size_t j = 1; j < count.size(); ++j) {
        count[j] += count[j - 1];
    }
    std::vector<SortItem> output(input.size());
    for (std::size_t i = input.size(); i-- > 0;) {
        auto j = static_cast<std::size_t>(input[i].value - minVal);
        std::size_t pos = --count[j];
        output[pos] = input[i];
    }
    return output;
}`,
      locations: {
        validate_input: { startLine: 6, endLine: 6 },
        empty_input: { startLine: 7, endLine: 7 },
        initialize_min_max: { startLine: 8, endLine: 8 },
        scan_range: { startLine: 9, endLine: 9 },
        update_minimum: { startLine: 10, endLine: 10 },
        update_maximum: { startLine: 11, endLine: 11 },
        calculate_range: { startLine: 13, endLine: 13 },
        validate_range: { startLine: 14, endLine: 14 },
        allocate_count: { startLine: 15, endLine: 15 },
        frequency_loop: { startLine: 16, endLine: 16 },
        map_value_to_index: { startLine: 17, endLine: 17 },
        increment_frequency: { startLine: 18, endLine: 18 },
        prefix_loop: { startLine: 20, endLine: 20 },
        add_previous_count: { startLine: 21, endLine: 21 },
        allocate_output: { startLine: 23, endLine: 23 },
        reverse_input_loop: { startLine: 24, endLine: 24 },
        calculate_destination: { startLine: 25, endLine: 26 },
        write_output: { startLine: 27, endLine: 27 },
        decrement_cursor: { startLine: 26, endLine: 26 },
        return_output: { startLine: 29, endLine: 29 },
      },
    },
    {
      language: "java",
      version: 1,
      executionSupport: "synchronized-reference",
      source: `public class CountingSort {
    public record Item(int value, int originalIndex) {}

    public static Item[] sort(Item[] input, long maxRange) {
        int n = input.length;
        if (n == 0) return new Item[0];
        long min = input[0].value(), max = input[0].value();
        for (int i = 1; i < n; i++) {
            if (input[i].value() < min) min = input[i].value();
            if (input[i].value() > max) max = input[i].value();
        }
        long k = max - min + 1;
        if (k <= 0 || k > maxRange) throw new IllegalArgumentException("Unsupported range");
        int[] count = new int[(int) k];
        for (int i = 0; i < n; i++) {
            int j = (int) (input[i].value() - min);
            count[j]++;
        }
        for (int j = 1; j < count.length; j++) {
            count[j] += count[j - 1];
        }
        Item[] output = new Item[n];
        for (int i = n - 1; i >= 0; i--) {
            int j = (int) (input[i].value() - min);
            int position = --count[j];
            output[position] = input[i];
        }
        return output;
    }
}`,
      locations: {
        validate_input: { startLine: 4, endLine: 5 },
        empty_input: { startLine: 6, endLine: 6 },
        initialize_min_max: { startLine: 7, endLine: 7 },
        scan_range: { startLine: 8, endLine: 8 },
        update_minimum: { startLine: 9, endLine: 9 },
        update_maximum: { startLine: 10, endLine: 10 },
        calculate_range: { startLine: 12, endLine: 12 },
        validate_range: { startLine: 13, endLine: 13 },
        allocate_count: { startLine: 14, endLine: 14 },
        frequency_loop: { startLine: 15, endLine: 15 },
        map_value_to_index: { startLine: 16, endLine: 16 },
        increment_frequency: { startLine: 17, endLine: 17 },
        prefix_loop: { startLine: 19, endLine: 19 },
        add_previous_count: { startLine: 20, endLine: 20 },
        allocate_output: { startLine: 22, endLine: 22 },
        reverse_input_loop: { startLine: 23, endLine: 23 },
        calculate_destination: { startLine: 24, endLine: 25 },
        write_output: { startLine: 26, endLine: 26 },
        decrement_cursor: { startLine: 25, endLine: 25 },
        return_output: { startLine: 28, endLine: 28 },
      },
    },
  ]
}
