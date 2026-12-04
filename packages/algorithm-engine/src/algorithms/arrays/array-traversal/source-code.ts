import type { SourceCodeDefinition } from "../../../core/contracts"
import type {
  TraversalDirection,
  TraversalOperation,
} from "../../../structures/arrays/array-traversal-state"

function makeDefs(
  defs: Omit<SourceCodeDefinition, "version">[],
): SourceCodeDefinition[] {
  return defs.map((d) => ({ ...d, version: 1 }))
}

export function getArrayTraversalSourceCode(
  operation: TraversalOperation = "sum",
  direction: TraversalDirection = "forward",
): SourceCodeDefinition[] {
  const isReverse = direction === "reverse"
  const loopPs = isReverse
    ? "  for i <- n - 1 downto 0 step -stride do"
    : "  for i <- 0 to n - 1 step stride do"
  const loopTs = isReverse
    ? "  for (let i = n - 1; i >= 0; i -= stride) {"
    : "  for (let i = 0; i < n; i += stride) {"
  const loopPy = isReverse
    ? "    for i in range(len(array) - 1, -1, -stride):"
    : "    for i in range(0, len(array), stride):"
  const loopC = isReverse
    ? "    for (int i = n - 1; i >= 0; i -= stride) {"
    : "    for (int i = 0; i < n; i += stride) {"

  const initPs =
    operation === "sum" || operation === "average"
      ? operation === "average"
        ? "  sum <- 0; count <- 0"
        : "  sum <- 0"
      : operation === "count"
        ? "  count <- 0"
        : operation === "min"
          ? "  minVal <- null; minIdx <- -1"
          : operation === "max"
            ? "  maxVal <- null; maxIdx <- -1"
            : operation === "count-matching"
              ? "  matches <- 0"
              : "  visited <- []"

  const stepPs =
    operation === "sum"
      ? "    sum <- sum + value"
      : operation === "count"
        ? "    count <- count + 1"
        : operation === "min"
          ? "    if minVal == null or value < minVal then minVal <- value; minIdx <- i"
          : operation === "max"
            ? "    if maxVal == null or value > maxVal then maxVal <- value; maxIdx <- i"
            : operation === "average"
              ? "    sum <- sum + value; count <- count + 1"
              : operation === "count-matching"
                ? "    if value == target then matches <- matches + 1"
                : "    append (i, value) to visited"

  const retPs =
    operation === "sum"
      ? "  return sum"
      : operation === "count"
        ? "  return count"
        : operation === "min"
          ? "  return (minVal, minIdx)"
          : operation === "max"
            ? "  return (maxVal, maxIdx)"
            : operation === "average"
              ? "  return count > 0 ? sum / count : null"
              : operation === "count-matching"
                ? "  return matches"
                : "  return visited"

  const commonLocs = {
    signature: { startLine: 1, endLine: 1, label: "Function signature" },
    init_accumulator: { startLine: 3, endLine: 3, label: "Initialize accumulator" },
    loop_cond: { startLine: 4, endLine: 4, label: "Advance pointer & check bounds" },
    read_element: { startLine: 5, endLine: 5, label: "Read A[i]" },
    compare_element: { startLine: 6, endLine: 6, label: "Evaluate key condition" },
    update_accumulator: { startLine: 6, endLine: 6, label: "Update accumulator" },
    advance_index: { startLine: 4, endLine: 4, label: "Step by positive stride" },
    finalize_result: { startLine: 8, endLine: 8, label: "Finalize traversal result" },
  }

  return makeDefs([
    {
      language: "pseudocode",
      executionSupport: "synchronized-reference",
      source: [
        `function traverseArray(array, stride${operation === "count-matching" ? ", target" : ""}):`,
        "  n <- length(array)",
        initPs,
        loopPs,
        "    value <- array[i]",
        stepPs,
        "  end for",
        retPs,
      ].join("\n"),
      locations: commonLocs,
    },
    {
      language: "typescript",
      executionSupport: "canonical",
      source: [
        `export function traverseArray(`,
        `  array: readonly number[],`,
        `  direction: "forward" | "reverse" = "${direction}",`,
        `  stride = 1,`,
        operation === "count-matching"
          ? `  target = 0,`
          : `): number | null {`,
        ...(operation === "count-matching" ? [`): number {`] : []),
        "  if (!Number.isInteger(stride) || stride < 1) throw new RangeError('stride >= 1')",
        "  const n = array.length",
        "  let acc = 0, count = 0, best: number | null = null",
        loopTs,
        "    const value = array[i]!",
        operation === "sum"
          ? "    acc += value"
          : operation === "average"
            ? "    acc += value; count += 1"
            : operation === "min"
              ? "    if (best === null || value < best) best = value"
              : operation === "max"
                ? "    if (best === null || value > best) best = value"
                : operation === "count-matching"
                  ? "    if (value === target) count += 1"
                  : "    count += 1",
        "  }",
        operation === "average"
          ? "  return count > 0 ? acc / count : null"
          : operation === "min" || operation === "max"
            ? "  return best"
            : operation === "sum"
              ? "  return acc"
              : "  return count",
        "}",
      ].join("\n"),
      locations: {
        signature: { startLine: 1, endLine: 6, label: "Canonical kernel" },
        init_accumulator: { startLine: 8, endLine: 9, label: "Initialize accumulator" },
        loop_cond: { startLine: 10, endLine: 10, label: "Loop condition & pointer" },
        read_element: { startLine: 11, endLine: 11, label: "Read element" },
        compare_element: { startLine: 12, endLine: 12, label: "Compare key" },
        update_accumulator: { startLine: 12, endLine: 12, label: "Update scalar state" },
        advance_index: { startLine: 10, endLine: 10, label: "Step stride" },
        finalize_result: { startLine: 14, endLine: 14, label: "Return result" },
      },
    },
    {
      language: "javascript",
      executionSupport: "synchronized-reference",
      source: [
        `export function traverseArray(array, stride = 1${operation === "count-matching" ? ", target = 0" : ""}) {`,
        "  const n = array.length;",
        operation === "sum" || operation === "average"
          ? "  let sum = 0, count = 0;"
          : operation === "min" || operation === "max"
            ? "  let best = null;"
            : "  let count = 0;",
        loopTs,
        "    const value = array[i];",
        operation === "sum"
          ? "    sum += value;"
          : operation === "average"
            ? "    sum += value; count += 1;"
            : operation === "min"
              ? "    if (best === null || value < best) best = value;"
              : operation === "max"
                ? "    if (best === null || value > best) best = value;"
                : operation === "count-matching"
                  ? "    if (value === target) count += 1;"
                  : "    count += 1;",
        "  }",
        operation === "average"
          ? "  return count > 0 ? sum / count : null;"
          : operation === "min" || operation === "max"
            ? "  return best;"
            : operation === "sum"
              ? "  return sum;"
              : "  return count;",
        "}",
      ].join("\n"),
      locations: commonLocs,
    },
    {
      language: "python",
      executionSupport: "synchronized-reference",
      source: [
        `def traverse_array(array: list[int], stride: int = 1${operation === "count-matching" ? ", target: int = 0" : ""}):`,
        "    if stride < 1: raise ValueError('stride >= 1')",
        operation === "sum" || operation === "average"
          ? "    total, count = 0, 0"
          : operation === "min" || operation === "max"
            ? "    best = None"
            : "    count = 0",
        loopPy,
        "        value = array[i]",
        operation === "sum"
          ? "        total += value"
          : operation === "average"
            ? "        total += value; count += 1"
            : operation === "min"
              ? "        if best is None or value < best: best = value"
              : operation === "max"
                ? "        if best is None or value > best: best = value"
                : operation === "count-matching"
                  ? "        if value == target: count += 1"
                  : "        count += 1",
        operation === "average"
          ? "    return total / count if count > 0 else None"
          : operation === "min" || operation === "max"
            ? "    return best"
            : operation === "sum"
              ? "    return total"
              : "    return count",
      ].join("\n"),
      locations: {
        ...commonLocs,
        finalize_result: { startLine: 7, endLine: 7, label: "Return result" },
      },
    },
    {
      language: "c",
      executionSupport: "synchronized-reference",
      source: [
        "// Use signed `int i` so `i >= 0` avoids unsigned reverse-loop underflow.",
        `long long traverse_array(const int a[], int n, int stride${operation === "count-matching" ? ", int target" : ""}) {`,
        operation === "min" || operation === "max"
          ? "    int has_best = 0, best = 0;"
          : "    long long acc = 0, count = 0;",
        loopC,
        "        int value = a[i];",
        operation === "sum" || operation === "average"
          ? "        acc += value; count++;"
          : operation === "min"
            ? "        if (!has_best || value < best) { best = value; has_best = 1; }"
            : operation === "max"
              ? "        if (!has_best || value > best) { best = value; has_best = 1; }"
              : operation === "count-matching"
                ? "        if (value == target) count++;"
                : "        count++;",
        "    }",
        operation === "sum"
          ? "    return acc;"
          : operation === "min" || operation === "max"
            ? "    return has_best ? best : 0;"
            : "    return count;",
        "}",
      ].join("\n"),
      locations: {
        ...commonLocs,
        signature: { startLine: 2, endLine: 2, label: "Signed-index signature" },
        loop_cond: { startLine: 4, endLine: 4, label: "Loop condition & bounds" },
        read_element: { startLine: 5, endLine: 5, label: "Read a[i]" },
        compare_element: { startLine: 6, endLine: 6, label: "Evaluate key" },
        update_accumulator: { startLine: 6, endLine: 6, label: "Update accumulator" },
      },
    },
    {
      language: "cpp",
      executionSupport: "synchronized-reference",
      source: [
        "#include <vector>",
        `std::optional<double> traverseArray(const std::vector<int>& a, int stride${operation === "count-matching" ? ", int target" : ""}) {`,
        "    const int n = static_cast<int>(a.size());",
        "    long long acc = 0, count = 0; std::optional<int> best;",
        `    ${loopC.trim()}`,
        "        int value = a[i];",
        operation === "min"
          ? "        if (!best || value < *best) best = value;"
          : operation === "max"
            ? "        if (!best || value > *best) best = value;"
            : operation === "sum" || operation === "average"
              ? "        acc += value; ++count;"
              : operation === "count-matching"
                ? "        if (value == target) ++count;"
                : "        ++count;",
        "    }",
        operation === "average"
          ? "    return count > 0 ? std::optional<double>(static_cast<double>(acc) / count) : std::nullopt;"
          : operation === "min" || operation === "max"
            ? "    return best ? std::optional<double>(*best) : std::nullopt;"
            : operation === "sum"
              ? "    return static_cast<double>(acc);"
              : "    return static_cast<double>(count);",
        "}",
      ].join("\n"),
      locations: {
        ...commonLocs,
        signature: { startLine: 2, endLine: 2, label: "Safe signed loop" },
        init_accumulator: { startLine: 4, endLine: 4, label: "Initialize accumulator" },
        loop_cond: { startLine: 5, endLine: 5, label: "Loop condition" },
        read_element: { startLine: 6, endLine: 6, label: "Read a[i]" },
        compare_element: { startLine: 7, endLine: 7, label: "Compare key" },
        update_accumulator: { startLine: 7, endLine: 7, label: "Update accumulator" },
        finalize_result: { startLine: 9, endLine: 9, label: "Return result" },
      },
    },
    {
      language: "java",
      executionSupport: "synchronized-reference",
      source: [
        `public static Double traverseArray(int[] a, int stride${operation === "count-matching" ? ", int target" : ""}) {`,
        "    int n = a.length;",
        "    long acc = 0; int count = 0; Integer best = null;",
        loopC,
        "        int value = a[i];",
        operation === "min"
          ? "        if (best == null || value < best) best = value;"
          : operation === "max"
            ? "        if (best == null || value > best) best = value;"
            : operation === "sum" || operation === "average"
              ? "        acc += value; count++;"
              : operation === "count-matching"
                ? "        if (value == target) count++;"
                : "        count++;",
        "    }",
        operation === "average"
          ? "    return count > 0 ? (double) acc / count : null;"
          : operation === "min" || operation === "max"
            ? "    return best != null ? best.doubleValue() : null;"
            : operation === "sum"
              ? "    return (double) acc;"
              : "    return (double) count;",
        "}",
      ].join("\n"),
      locations: commonLocs,
    },
  ])
}

export const ARRAY_TRAVERSAL_SOURCE_CODE: readonly SourceCodeDefinition[] =
  getArrayTraversalSourceCode("sum", "forward")
