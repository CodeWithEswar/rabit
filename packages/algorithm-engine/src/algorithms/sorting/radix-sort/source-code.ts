import type {
  SourceCodeDefinition,
  SupportedLanguage,
} from "../../../core/contracts"

const LOCATIONS_TS_JS = {
  init: { startLine: 1, endLine: 2, label: "Read input length" },
  empty_check: { startLine: 3, endLine: 3, label: "Handle empty input" },
  scan_max_init: { startLine: 5, endLine: 5, label: "Initialize maximum" },
  scan_max_loop: { startLine: 6, endLine: 8, label: "Scan maximum value" },
  pass_loop: { startLine: 12, endLine: 12, label: "Start LSD digit pass" },
  counting_init: { startLine: 13, endLine: 13, label: "Zero count[0..b-1]" },
  counting_freq: { startLine: 15, endLine: 18, label: "Extract digits & count frequencies" },
  counting_prefix: { startLine: 20, endLine: 22, label: "Accumulate prefix sums" },
  counting_place: { startLine: 24, endLine: 28, label: "Stable right-to-left output placement" },
  buffer_swap: { startLine: 30, endLine: 32, label: "Swap working & output buffers" },
  complete: { startLine: 35, endLine: 35, label: "Return sorted array" },
}

const SOURCE_DEFINITIONS: Record<SupportedLanguage, SourceCodeDefinition> = {
  pseudocode: {
    language: "pseudocode",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `procedure RADIX_SORT(A, base):
  n <- length(A)
  if n == 0: return []

  maxVal <- A[0]
  for i <- 1 to n - 1:
    if A[i] > maxVal: maxVal <- A[i]

  working <- copy(A); output <- array(n)
  exp <- 1
  while floor(maxVal / exp) > 0:
    count <- array(base, 0)
    for i <- 0 to n - 1:
      d <- floor(working[i] / exp) mod base
      count[d] <- count[d] + 1
    for j <- 1 to base - 1:
      count[j] <- count[j] + count[j - 1]
    for i <- n - 1 downto 0:
      d <- floor(working[i] / exp) mod base
      count[d] <- count[d] - 1
      output[count[d]] <- working[i]
    swap(working, output)
    exp <- exp * base
  return working`,
    locations: {
      init: { startLine: 1, endLine: 2 },
      empty_check: { startLine: 3, endLine: 3 },
      scan_max_init: { startLine: 5, endLine: 5 },
      scan_max_loop: { startLine: 6, endLine: 7 },
      pass_loop: { startLine: 11, endLine: 11 },
      counting_init: { startLine: 12, endLine: 12 },
      counting_freq: { startLine: 13, endLine: 15 },
      counting_prefix: { startLine: 16, endLine: 17 },
      counting_place: { startLine: 18, endLine: 21 },
      buffer_swap: { startLine: 22, endLine: 23 },
      complete: { startLine: 24, endLine: 24 },
    },
  },
  typescript: {
    language: "typescript",
    version: 1,
    executionSupport: "canonical",
    source: `export function radixSort(arr: number[], base = 10): number[] {
  const n = arr.length
  if (n === 0) return []

  let maxVal = arr[0]!
  for (let i = 1; i < n; i++) {
    if (arr[i]! > maxVal) maxVal = arr[i]!
  }

  let working = [...arr]
  let output = new Array<number>(n)
  for (let exp = 1; Math.floor(maxVal / exp) > 0; exp *= base) {
    const count = new Array<number>(base).fill(0)

    for (let i = 0; i < n; i++) {
      const digit = Math.floor(working[i]! / exp) % base
      count[digit]! += 1
    }

    for (let j = 1; j < base; j++) {
      count[j]! += count[j - 1]!
    }

    for (let i = n - 1; i >= 0; i--) {
      const digit = Math.floor(working[i]! / exp) % base
      count[digit]! -= 1
      output[count[digit]!] = working[i]!
    }

    const tmp = working
    working = output
    output = tmp
  }

  return working
}`,
    locations: LOCATIONS_TS_JS,
  },
  javascript: {
    language: "javascript",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `export function radixSort(arr, base = 10) {
  const n = arr.length
  if (n === 0) return []

  let maxVal = arr[0]
  for (let i = 1; i < n; i++) {
    if (arr[i] > maxVal) maxVal = arr[i]
  }

  let working = [...arr]
  let output = new Array(n)
  for (let exp = 1; Math.floor(maxVal / exp) > 0; exp *= base) {
    const count = new Array(base).fill(0)

    for (let i = 0; i < n; i++) {
      const digit = Math.floor(working[i] / exp) % base
      count[digit] += 1
    }

    for (let j = 1; j < base; j++) {
      count[j] += count[j - 1]
    }

    for (let i = n - 1; i >= 0; i--) {
      const digit = Math.floor(working[i] / exp) % base
      count[digit] -= 1
      output[count[digit]] = working[i]
    }

    const tmp = working
    working = output
    output = tmp
  }

  return working
}`,
    locations: LOCATIONS_TS_JS,
  },
  python: {
    language: "python",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `def radix_sort(arr: list[int], base: int = 10) -> list[int]:
    n = len(arr)
    if n == 0:
        return []

    max_val = arr[0]
    for i in range(1, n):
        if arr[i] > max_val:
            max_val = arr[i]

    working = arr.copy()
    output = [0] * n
    exp = 1
    while max_val // exp > 0:
        count = [0] * base

        for i in range(n):
            digit = (working[i] // exp) % base
            count[digit] += 1

        for j in range(1, base):
            count[j] += count[j - 1]

        for i in range(n - 1, -1, -1):
            digit = (working[i] // exp) % base
            count[digit] -= 1
            output[count[digit]] = working[i]

        working, output = output, working
        exp *= base

    return working`,
    locations: {
      init: { startLine: 1, endLine: 2 },
      empty_check: { startLine: 3, endLine: 4 },
      scan_max_init: { startLine: 6, endLine: 6 },
      scan_max_loop: { startLine: 7, endLine: 9 },
      pass_loop: { startLine: 13, endLine: 14 },
      counting_init: { startLine: 15, endLine: 15 },
      counting_freq: { startLine: 17, endLine: 19 },
      counting_prefix: { startLine: 21, endLine: 22 },
      counting_place: { startLine: 24, endLine: 27 },
      buffer_swap: { startLine: 29, endLine: 30 },
      complete: { startLine: 32, endLine: 32 },
    },
  },
  java: {
    language: "java",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `static int[] radixSort(int[] arr, int base) {
  int n = arr.length;
  if (n == 0) return new int[0];
  int maxVal = arr[0];
  for (int i = 1; i < n; i++) if (arr[i] > maxVal) maxVal = arr[i];

  int[] working = arr.clone();
  int[] output = new int[n];
  for (int exp = 1; maxVal / exp > 0; exp *= base) {
    int[] count = new int[base];
    for (int i = 0; i < n; i++) {
      int digit = (working[i] / exp) % base;
      count[digit]++;
    }
    for (int j = 1; j < base; j++) count[j] += count[j - 1];
    for (int i = n - 1; i >= 0; i--) {
      int digit = (working[i] / exp) % base;
      output[--count[digit]] = working[i];
    }
    int[] tmp = working; working = output; output = tmp;
  }
  return working;
}`,
    locations: {
      init: { startLine: 1, endLine: 2 },
      empty_check: { startLine: 3, endLine: 3 },
      scan_max_init: { startLine: 4, endLine: 4 },
      scan_max_loop: { startLine: 5, endLine: 5 },
      pass_loop: { startLine: 9, endLine: 9 },
      counting_init: { startLine: 10, endLine: 10 },
      counting_freq: { startLine: 11, endLine: 14 },
      counting_prefix: { startLine: 15, endLine: 15 },
      counting_place: { startLine: 16, endLine: 19 },
      buffer_swap: { startLine: 20, endLine: 20 },
      complete: { startLine: 22, endLine: 22 },
    },
  },
  cpp: {
    language: "cpp",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `std::vector<int> radixSort(std::vector<int> working, int base = 10) {
  int n = static_cast<int>(working.size());
  if (n == 0) return {};
  int maxVal = *std::max_element(working.begin(), working.end());
  std::vector<int> output(n);
  for (long long exp = 1; maxVal / exp > 0; exp *= base) {
    std::vector<int> count(base, 0);
    for (int i = 0; i < n; ++i) {
      int digit = (working[i] / exp) % base;
      ++count[digit];
    }
    for (int j = 1; j < base; ++j) count[j] += count[j - 1];
    for (int i = n - 1; i >= 0; --i) {
      int digit = (working[i] / exp) % base;
      output[--count[digit]] = working[i];
    }
    std::swap(working, output);
  }
  return working;
}`,
    locations: {
      init: { startLine: 1, endLine: 2 },
      empty_check: { startLine: 3, endLine: 3 },
      scan_max_init: { startLine: 4, endLine: 4 },
      scan_max_loop: { startLine: 4, endLine: 4 },
      pass_loop: { startLine: 6, endLine: 6 },
      counting_init: { startLine: 7, endLine: 7 },
      counting_freq: { startLine: 8, endLine: 11 },
      counting_prefix: { startLine: 12, endLine: 12 },
      counting_place: { startLine: 13, endLine: 16 },
      buffer_swap: { startLine: 17, endLine: 17 },
      complete: { startLine: 19, endLine: 19 },
    },
  },
  c: {
    language: "c",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `void radix_sort(int *working, int *output, int n, int base) {
  if (n == 0) return;
  int max_val = working[0];
  for (int i = 1; i < n; i++) if (working[i] > max_val) max_val = working[i];
  for (long long exp = 1; max_val / exp > 0; exp *= base) {
    int count[16] = {0};
    for (int i = 0; i < n; i++) {
      int digit = (working[i] / exp) % base;
      count[digit]++;
    }
    for (int j = 1; j < base; j++) count[j] += count[j - 1];
    for (int i = n - 1; i >= 0; i--) {
      int digit = (working[i] / exp) % base;
      output[--count[digit]] = working[i];
    }
    for (int i = 0; i < n; i++) working[i] = output[i];
  }
}`,
    locations: {
      init: { startLine: 1, endLine: 1 },
      empty_check: { startLine: 2, endLine: 2 },
      scan_max_init: { startLine: 3, endLine: 3 },
      scan_max_loop: { startLine: 4, endLine: 4 },
      pass_loop: { startLine: 5, endLine: 5 },
      counting_init: { startLine: 6, endLine: 6 },
      counting_freq: { startLine: 7, endLine: 10 },
      counting_prefix: { startLine: 11, endLine: 11 },
      counting_place: { startLine: 12, endLine: 15 },
      buffer_swap: { startLine: 16, endLine: 16 },
      complete: { startLine: 17, endLine: 17 },
    },
  },
}

export function getRadixSortSourceCode(): SourceCodeDefinition[] {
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
