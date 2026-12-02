import type {
  SourceCodeDefinition,
  SupportedLanguage,
} from "../../../core/contracts"

const TYPESCRIPT_SOURCE = `export function bucketSort(input: readonly number[], bucketCount: number): number[] {
  if (!Number.isSafeInteger(bucketCount) || bucketCount < 1 || bucketCount > 32) {
    throw new Error("Invalid bucket count")
  }
  const n = input.length
  if (n === 0) return []

  let min = input[0]!
  let max = input[0]!
  for (let i = 1; i < n; i++) {
    if (input[i]! < min) min = input[i]!
    if (input[i]! > max) max = input[i]!
  }
  const range = max - min + 1

  const buckets: number[][] = Array.from({ length: bucketCount }, () => [])
  for (let i = 0; i < n; i++) {
    const bucketIdx = Math.floor(((input[i]! - min) * bucketCount) / range)
    buckets[bucketIdx]!.push(input[i]!)
  }

  for (const bucket of buckets) {
    if (bucket.length < 2) continue
    for (let i = 1; i < bucket.length; i++) {
      const key = bucket[i]!
      let j = i - 1
      while (j >= 0 && bucket[j]! > key) {
        bucket[j + 1] = bucket[j]!
        j--
      }
      bucket[j + 1] = key
    }
  }

  const output: number[] = []
  for (const bucket of buckets) {
    for (const val of bucket) output.push(val)
  }
  return output
}`

const JAVASCRIPT_SOURCE = `export function bucketSort(input, bucketCount) {
  if (!Number.isSafeInteger(bucketCount) || bucketCount < 1 || bucketCount > 32) {
    throw new Error("Invalid bucket count")
  }
  const n = input.length
  if (n === 0) return []

  let min = input[0]
  let max = input[0]
  for (let i = 1; i < n; i++) {
    if (input[i] < min) min = input[i]
    if (input[i] > max) max = input[i]
  }
  const range = max - min + 1

  const buckets = Array.from({ length: bucketCount }, () => [])
  for (let i = 0; i < n; i++) {
    const bucketIdx = Math.floor(((input[i] - min) * bucketCount) / range)
    buckets[bucketIdx].push(input[i])
  }

  for (const bucket of buckets) {
    if (bucket.length < 2) continue
    for (let i = 1; i < bucket.length; i++) {
      const key = bucket[i]
      let j = i - 1
      while (j >= 0 && bucket[j] > key) {
        bucket[j + 1] = bucket[j]
        j--
      }
      bucket[j + 1] = key
    }
  }

  const output = []
  for (const bucket of buckets) {
    for (const val of bucket) output.push(val)
  }
  return output
}`

const TS_JS_LOCATIONS = {
  validate_input: { startLine: 5, endLine: 6 },
  validate_bucket_count: { startLine: 2, endLine: 4 },
  scan_minimum: { startLine: 8, endLine: 11 },
  scan_maximum: { startLine: 9, endLine: 12 },
  calculate_range: { startLine: 14, endLine: 14 },
  allocate_buckets: { startLine: 16, endLine: 16 },
  distribution_loop: { startLine: 17, endLine: 17 },
  calculate_bucket_index: { startLine: 18, endLine: 18 },
  append_to_bucket: { startLine: 19, endLine: 19 },
  local_sort_loop: { startLine: 22, endLine: 24 },
  local_sort_skip: { startLine: 23, endLine: 23 },
  extract_local_key: { startLine: 25, endLine: 25 },
  compare_local_elements: { startLine: 27, endLine: 27 },
  shift_local_element: { startLine: 28, endLine: 29 },
  insert_local_key: { startLine: 31, endLine: 31 },
  initialize_output: { startLine: 35, endLine: 35 },
  collection_loop: { startLine: 36, endLine: 36 },
  append_to_output: { startLine: 37, endLine: 37 },
  return_output: { startLine: 39, endLine: 39 },
}

const SOURCE_DEFINITIONS: Record<SupportedLanguage, SourceCodeDefinition> = {
  pseudocode: {
    language: "pseudocode",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `procedure BUCKET_SORT(A, k):
  require 1 <= k <= 32
  n <- length(A)
  if n == 0: return []

  minVal <- A[0]; maxVal <- A[0]
  for i <- 1 to n - 1:
    if A[i] < minVal: minVal <- A[i]
    if A[i] > maxVal: maxVal <- A[i]
  range <- maxVal - minVal + 1

  buckets <- array(k, empty list)
  for i <- 0 to n - 1:
    idx <- floor((A[i] - minVal) * k / range)
    append A[i] to buckets[idx]

  for b <- 0 to k - 1:
    if length(buckets[b]) < 2: continue
    INSERTION_SORT(buckets[b])

  output <- []
  for b <- 0 to k - 1:
    for each item in buckets[b]:
      append item to output
  return output`,
    locations: {
      validate_input: { startLine: 3, endLine: 4 },
      validate_bucket_count: { startLine: 2, endLine: 2 },
      scan_minimum: { startLine: 6, endLine: 8 },
      scan_maximum: { startLine: 6, endLine: 9 },
      calculate_range: { startLine: 10, endLine: 10 },
      allocate_buckets: { startLine: 12, endLine: 12 },
      distribution_loop: { startLine: 13, endLine: 13 },
      calculate_bucket_index: { startLine: 14, endLine: 14 },
      append_to_bucket: { startLine: 15, endLine: 15 },
      local_sort_loop: { startLine: 17, endLine: 19 },
      local_sort_skip: { startLine: 18, endLine: 18 },
      extract_local_key: { startLine: 19, endLine: 19 },
      compare_local_elements: { startLine: 19, endLine: 19 },
      shift_local_element: { startLine: 19, endLine: 19 },
      insert_local_key: { startLine: 19, endLine: 19 },
      initialize_output: { startLine: 21, endLine: 21 },
      collection_loop: { startLine: 22, endLine: 23 },
      append_to_output: { startLine: 24, endLine: 24 },
      return_output: { startLine: 25, endLine: 25 },
    },
  },
  typescript: {
    language: "typescript",
    version: 1,
    executionSupport: "canonical",
    source: TYPESCRIPT_SOURCE,
    locations: TS_JS_LOCATIONS,
  },
  javascript: {
    language: "javascript",
    version: 1,
    executionSupport: "synchronized-reference",
    source: JAVASCRIPT_SOURCE,
    locations: TS_JS_LOCATIONS,
  },
  python: {
    language: "python",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `def bucket_sort(arr: list[int], bucket_count: int) -> list[int]:
    if not isinstance(bucket_count, int) or not (1 <= bucket_count <= 32):
        raise ValueError("Invalid bucket count")
    n = len(arr)
    if n == 0:
        return []

    min_val, max_val = arr[0], arr[0]
    for i in range(1, n):
        if arr[i] < min_val:
            min_val = arr[i]
        if arr[i] > max_val:
            max_val = arr[i]
    value_range = max_val - min_val + 1

    buckets: list[list[int]] = [[] for _ in range(bucket_count)]
    for x in arr:
        idx = ((x - min_val) * bucket_count) // value_range
        buckets[idx].append(x)

    for bucket in buckets:
        if len(bucket) < 2:
            continue
        for i in range(1, len(bucket)):
            key = bucket[i]
            j = i - 1
            while j >= 0 and bucket[j] > key:
                bucket[j + 1] = bucket[j]
                j -= 1
            bucket[j + 1] = key

    output: list[int] = []
    for bucket in buckets:
        output.extend(bucket)
    return output`,
    locations: {
      validate_input: { startLine: 4, endLine: 6 },
      validate_bucket_count: { startLine: 2, endLine: 3 },
      scan_minimum: { startLine: 8, endLine: 11 },
      scan_maximum: { startLine: 8, endLine: 13 },
      calculate_range: { startLine: 14, endLine: 14 },
      allocate_buckets: { startLine: 16, endLine: 16 },
      distribution_loop: { startLine: 17, endLine: 17 },
      calculate_bucket_index: { startLine: 18, endLine: 18 },
      append_to_bucket: { startLine: 19, endLine: 19 },
      local_sort_loop: { startLine: 21, endLine: 24 },
      local_sort_skip: { startLine: 22, endLine: 23 },
      extract_local_key: { startLine: 25, endLine: 25 },
      compare_local_elements: { startLine: 27, endLine: 27 },
      shift_local_element: { startLine: 28, endLine: 29 },
      insert_local_key: { startLine: 30, endLine: 30 },
      initialize_output: { startLine: 32, endLine: 32 },
      collection_loop: { startLine: 33, endLine: 33 },
      append_to_output: { startLine: 34, endLine: 34 },
      return_output: { startLine: 35, endLine: 35 },
    },
  },
  java: {
    language: "java",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `static int[] bucketSort(int[] input, int bucketCount) {
  if (bucketCount < 1 || bucketCount > 32) throw new IllegalArgumentException();
  int n = input.length;
  if (n == 0) return new int[0];
  int min = input[0], max = input[0];
  for (int i = 1; i < n; i++) {
    if (input[i] < min) min = input[i];
    if (input[i] > max) max = input[i];
  }
  long range = (long) max - (long) min + 1L;
  List<List<Integer>> buckets = new ArrayList<>(bucketCount);
  for (int b = 0; b < bucketCount; b++) buckets.add(new ArrayList<>());
  for (int v : input) {
    int idx = (int) ((((long) v - min) * bucketCount) / range);
    buckets.get(idx).add(v);
  }
  for (List<Integer> bucket : buckets) {
    if (bucket.size() < 2) continue;
    for (int i = 1; i < bucket.size(); i++) {
      int key = bucket.get(i), j = i - 1;
      while (j >= 0 && bucket.get(j) > key) {
        bucket.set(j + 1, bucket.get(j));
        j--;
      }
      bucket.set(j + 1, key);
    }
  }
  int[] output = new int[n];
  int pos = 0;
  for (List<Integer> bucket : buckets) for (int v : bucket) output[pos++] = v;
  return output;
}`,
    locations: {
      validate_input: { startLine: 3, endLine: 4 },
      validate_bucket_count: { startLine: 2, endLine: 2 },
      scan_minimum: { startLine: 5, endLine: 7 },
      scan_maximum: { startLine: 5, endLine: 8 },
      calculate_range: { startLine: 10, endLine: 10 },
      allocate_buckets: { startLine: 11, endLine: 12 },
      distribution_loop: { startLine: 13, endLine: 13 },
      calculate_bucket_index: { startLine: 14, endLine: 14 },
      append_to_bucket: { startLine: 15, endLine: 15 },
      local_sort_loop: { startLine: 17, endLine: 19 },
      local_sort_skip: { startLine: 18, endLine: 18 },
      extract_local_key: { startLine: 20, endLine: 20 },
      compare_local_elements: { startLine: 21, endLine: 21 },
      shift_local_element: { startLine: 22, endLine: 23 },
      insert_local_key: { startLine: 25, endLine: 25 },
      initialize_output: { startLine: 28, endLine: 29 },
      collection_loop: { startLine: 30, endLine: 30 },
      append_to_output: { startLine: 30, endLine: 30 },
      return_output: { startLine: 31, endLine: 31 },
    },
  },
  cpp: {
    language: "cpp",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `std::vector<int> bucketSort(const std::vector<int>& input, int bucketCount) {
  if (bucketCount < 1 || bucketCount > 32) throw std::invalid_argument("bucketCount");
  if (input.empty()) return {};
  auto [minIt, maxIt] = std::minmax_element(input.begin(), input.end());
  long long minVal = *minIt, maxVal = *maxIt;
  long long range = maxVal - minVal + 1;
  std::vector<std::vector<int>> buckets(bucketCount);
  for (int v : input) {
    int idx = static_cast<int>(((static_cast<long long>(v) - minVal) * bucketCount) / range);
    buckets[idx].push_back(v);
  }
  for (auto& bucket : buckets) {
    if (bucket.size() < 2) continue;
    for (std::size_t i = 1; i < bucket.size(); ++i) {
      int key = bucket[i];
      long long j = static_cast<long long>(i) - 1;
      while (j >= 0 && bucket[j] > key) { bucket[j + 1] = bucket[j]; --j; }
      bucket[j + 1] = key;
    }
  }
  std::vector<int> output;
  for (const auto& bucket : buckets) output.insert(output.end(), bucket.begin(), bucket.end());
  return output;
}`,
    locations: {
      validate_input: { startLine: 3, endLine: 3 },
      validate_bucket_count: { startLine: 2, endLine: 2 },
      scan_minimum: { startLine: 4, endLine: 5 },
      scan_maximum: { startLine: 4, endLine: 5 },
      calculate_range: { startLine: 6, endLine: 6 },
      allocate_buckets: { startLine: 7, endLine: 7 },
      distribution_loop: { startLine: 8, endLine: 8 },
      calculate_bucket_index: { startLine: 9, endLine: 9 },
      append_to_bucket: { startLine: 10, endLine: 10 },
      local_sort_loop: { startLine: 12, endLine: 14 },
      local_sort_skip: { startLine: 13, endLine: 13 },
      extract_local_key: { startLine: 15, endLine: 15 },
      compare_local_elements: { startLine: 17, endLine: 17 },
      shift_local_element: { startLine: 17, endLine: 17 },
      insert_local_key: { startLine: 18, endLine: 18 },
      initialize_output: { startLine: 21, endLine: 21 },
      collection_loop: { startLine: 22, endLine: 22 },
      append_to_output: { startLine: 22, endLine: 22 },
      return_output: { startLine: 23, endLine: 23 },
    },
  },
  c: {
    language: "c",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `int bucket_sort(const int *input, int *output, int n, int bucket_count) {
  if (bucket_count < 1 || bucket_count > 32) return -1;
  if (n == 0) return 0;
  int min = input[0], max = input[0];
  for (int i = 1; i < n; i++) {
    if (input[i] < min) min = input[i];
    if (input[i] > max) max = input[i];
  }
  long long range = (long long)max - (long long)min + 1;
  int **buckets = calloc((size_t)bucket_count, sizeof(int *));
  int *sizes = calloc((size_t)bucket_count, sizeof(int));
  for (int b = 0; b < bucket_count; b++) buckets[b] = malloc((size_t)n * sizeof(int));
  for (int i = 0; i < n; i++) {
    int idx = (int)(((long long)input[i] - min) * bucket_count / range);
    buckets[idx][sizes[idx]++] = input[i];
  }
  for (int b = 0; b < bucket_count; b++) {
    for (int i = 1; i < sizes[b]; i++) {
      int key = buckets[b][i], j = i - 1;
      while (j >= 0 && buckets[b][j] > key) { buckets[b][j + 1] = buckets[b][j]; j--; }
      buckets[b][j + 1] = key;
    }
  }
  int pos = 0;
  for (int b = 0; b < bucket_count; b++) {
    for (int j = 0; j < sizes[b]; j++) output[pos++] = buckets[b][j];
    free(buckets[b]);
  }
  free(buckets); free(sizes);
  return 0;
}`,
    locations: {
      validate_input: { startLine: 3, endLine: 3 },
      validate_bucket_count: { startLine: 2, endLine: 2 },
      scan_minimum: { startLine: 4, endLine: 6 },
      scan_maximum: { startLine: 4, endLine: 7 },
      calculate_range: { startLine: 9, endLine: 9 },
      allocate_buckets: { startLine: 10, endLine: 12 },
      distribution_loop: { startLine: 13, endLine: 13 },
      calculate_bucket_index: { startLine: 14, endLine: 14 },
      append_to_bucket: { startLine: 15, endLine: 15 },
      local_sort_loop: { startLine: 17, endLine: 18 },
      local_sort_skip: { startLine: 17, endLine: 17 },
      extract_local_key: { startLine: 19, endLine: 19 },
      compare_local_elements: { startLine: 20, endLine: 20 },
      shift_local_element: { startLine: 20, endLine: 20 },
      insert_local_key: { startLine: 20, endLine: 20 },
      initialize_output: { startLine: 24, endLine: 24 },
      collection_loop: { startLine: 25, endLine: 26 },
      append_to_output: { startLine: 26, endLine: 26 },
      return_output: { startLine: 30, endLine: 30 },
    },
  },
}

export function getBucketSortSourceCode(): SourceCodeDefinition[] {
  return [
    SOURCE_DEFINITIONS.pseudocode,
    SOURCE_DEFINITIONS.typescript,
    SOURCE_DEFINITIONS.javascript,
    SOURCE_DEFINITIONS.python,
    SOURCE_DEFINITIONS.java,
    SOURCE_DEFINITIONS.cpp,
    SOURCE_DEFINITIONS.c,
  ]
}
