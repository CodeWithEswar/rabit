import type { SourceCodeDefinition } from "../../../core/contracts"
import type { HashCollisionStrategy } from "../../../structures/search/hash-search-state"

const CHAINING_SOURCES: readonly SourceCodeDefinition[] = [
  {
    language: "pseudocode",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `function hashSearchChaining(array, target, capacity):
  buckets <- array of capacity empty lists
  for i <- 0 to length(array) - 1 do
    h <- ((array[i] mod capacity) + capacity) mod capacity
    append (array[i], i) to buckets[h]
  bucketIndex <- ((target mod capacity) + capacity) mod capacity
  for (key, sourceIndex) in buckets[bucketIndex] do
    if key == target then
      return sourceIndex
  return -1`,
    locations: {
      init_table: { startLine: 2, endLine: 2, label: "Allocate m buckets" },
      hash_key: { startLine: 4, endLine: 4, label: "Compute bucket hash" },
      insert_loop: { startLine: 3, endLine: 5, label: "Build hash table" },
      lookup_hash: { startLine: 6, endLine: 6, label: "Hash lookup target" },
      probe_bucket: { startLine: 7, endLine: 7, label: "Inspect bucket chain" },
      check_match: { startLine: 8, endLine: 8, label: "Compare bucket entry key" },
      return_match: { startLine: 9, endLine: 9, label: "Return earliest matching index" },
      return_miss: { startLine: 10, endLine: 10, label: "Return -1 on miss" },
    },
  },
  {
    language: "typescript",
    version: 1,
    executionSupport: "canonical",
    source: `export function hashSearchChaining(
  array: readonly number[],
  target: number,
  capacity: number,
): number {
  const buckets: { key: number; index: number }[][] = Array.from(
    { length: capacity },
    () => [],
  )
  for (let i = 0; i < array.length; i++) {
    const h = ((array[i]! % capacity) + capacity) % capacity
    buckets[h]!.push({ key: array[i]!, index: i })
  }
  const bucketIndex = ((target % capacity) + capacity) % capacity
  for (const entry of buckets[bucketIndex]!) {
    if (entry.key === target) {
      return entry.index
    }
  }
  return -1
}`,
    locations: {
      init_table: { startLine: 6, endLine: 9, label: "Allocate m buckets" },
      hash_key: { startLine: 11, endLine: 11, label: "Compute bucket hash" },
      insert_loop: { startLine: 10, endLine: 13, label: "Build hash table" },
      lookup_hash: { startLine: 14, endLine: 14, label: "Hash lookup target" },
      probe_bucket: { startLine: 15, endLine: 15, label: "Traverse bucket chain" },
      check_match: { startLine: 16, endLine: 16, label: "Compare key equality" },
      return_match: { startLine: 17, endLine: 17, label: "Return source index" },
      return_miss: { startLine: 20, endLine: 20, label: "Return -1 on miss" },
    },
  },
  {
    language: "javascript",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `export function hashSearchChaining(array, target, capacity) {
  const buckets = Array.from({ length: capacity }, () => []);
  for (let i = 0; i < array.length; i++) {
    const h = ((array[i] % capacity) + capacity) % capacity;
    buckets[h].push({ key: array[i], index: i });
  }
  const bucketIndex = ((target % capacity) + capacity) % capacity;
  for (const entry of buckets[bucketIndex]) {
    if (entry.key === target) return entry.index;
  }
  return -1;
}`,
    locations: {
      init_table: { startLine: 2, endLine: 2, label: "Allocate m buckets" },
      hash_key: { startLine: 4, endLine: 4, label: "Compute bucket hash" },
      insert_loop: { startLine: 3, endLine: 6, label: "Build hash table" },
      lookup_hash: { startLine: 7, endLine: 7, label: "Hash lookup target" },
      probe_bucket: { startLine: 8, endLine: 8, label: "Traverse bucket chain" },
      check_match: { startLine: 9, endLine: 9, label: "Compare key equality" },
      return_match: { startLine: 9, endLine: 9, label: "Return source index" },
      return_miss: { startLine: 11, endLine: 11, label: "Return -1 on miss" },
    },
  },
  {
    language: "python",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `def hash_search_chaining(a: list[int], target: int, capacity: int) -> int:
    buckets: list[list[tuple[int, int]]] = [[] for _ in range(capacity)]
    for i, val in enumerate(a):
        h = val % capacity
        buckets[h].append((val, i))
    bucket_index = target % capacity
    for key, source_index in buckets[bucket_index]:
        if key == target:
            return source_index
    return -1`,
    locations: {
      init_table: { startLine: 2, endLine: 2, label: "Allocate m buckets" },
      hash_key: { startLine: 4, endLine: 4, label: "Compute bucket hash" },
      insert_loop: { startLine: 3, endLine: 5, label: "Build hash table" },
      lookup_hash: { startLine: 6, endLine: 6, label: "Hash lookup target" },
      probe_bucket: { startLine: 7, endLine: 7, label: "Traverse bucket chain" },
      check_match: { startLine: 8, endLine: 8, label: "Compare key equality" },
      return_match: { startLine: 9, endLine: 9, label: "Return source index" },
      return_miss: { startLine: 10, endLine: 10, label: "Return -1 on miss" },
    },
  },
  {
    language: "c",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `int hash_search_chaining(const int a[], int n, int target, int m) {
    // Conceptual bucket array with linked chains of (key, source_index)
    for (int i = 0; i < n; i++) {
        int h = ((a[i] % m) + m) % m;
        bucket_append(h, a[i], i);
    }
    int bucket = ((target % m) + m) % m;
    for (Node* cur = buckets[bucket]; cur != NULL; cur = cur->next) {
        if (cur->key == target) return cur->index;
    }
    return -1;
}`,
    locations: {
      init_table: { startLine: 2, endLine: 2, label: "Allocate m buckets" },
      hash_key: { startLine: 4, endLine: 4, label: "Compute bucket hash" },
      insert_loop: { startLine: 3, endLine: 6, label: "Build hash table" },
      lookup_hash: { startLine: 7, endLine: 7, label: "Hash lookup target" },
      probe_bucket: { startLine: 8, endLine: 8, label: "Traverse bucket chain" },
      check_match: { startLine: 9, endLine: 9, label: "Compare key equality" },
      return_match: { startLine: 9, endLine: 9, label: "Return source index" },
      return_miss: { startLine: 11, endLine: 11, label: "Return -1 on miss" },
    },
  },
  {
    language: "cpp",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `int hashSearchChaining(const std::vector<int>& a, int target, int m) {
    std::vector<std::vector<std::pair<int, int>>> buckets(m);
    for (int i = 0; i < static_cast<int>(a.size()); ++i) {
        int h = ((a[i] % m) + m) % m;
        buckets[h].push_back({a[i], i});
    }
    int bucket = ((target % m) + m) % m;
    for (const auto& [key, index] : buckets[bucket]) {
        if (key == target) return index;
    }
    return -1;
}`,
    locations: {
      init_table: { startLine: 2, endLine: 2, label: "Allocate m buckets" },
      hash_key: { startLine: 4, endLine: 4, label: "Compute bucket hash" },
      insert_loop: { startLine: 3, endLine: 6, label: "Build hash table" },
      lookup_hash: { startLine: 7, endLine: 7, label: "Hash lookup target" },
      probe_bucket: { startLine: 8, endLine: 8, label: "Traverse bucket chain" },
      check_match: { startLine: 9, endLine: 9, label: "Compare key equality" },
      return_match: { startLine: 9, endLine: 9, label: "Return source index" },
      return_miss: { startLine: 11, endLine: 11, label: "Return -1 on miss" },
    },
  },
  {
    language: "java",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `public static int hashSearchChaining(int[] a, int target, int m) {
    List<List<int[]>> buckets = new ArrayList<>(m);
    for (int b = 0; b < m; b++) buckets.add(new ArrayList<>());
    for (int i = 0; i < a.length; i++) {
        int h = ((a[i] % m) + m) % m;
        buckets.get(h).add(new int[]{a[i], i});
    }
    int bucket = ((target % m) + m) % m;
    for (int[] entry : buckets.get(bucket)) {
        if (entry[0] == target) return entry[1];
    }
    return -1;
}`,
    locations: {
      init_table: { startLine: 2, endLine: 3, label: "Allocate m buckets" },
      hash_key: { startLine: 5, endLine: 5, label: "Compute bucket hash" },
      insert_loop: { startLine: 4, endLine: 7, label: "Build hash table" },
      lookup_hash: { startLine: 8, endLine: 8, label: "Hash lookup target" },
      probe_bucket: { startLine: 9, endLine: 9, label: "Traverse bucket chain" },
      check_match: { startLine: 10, endLine: 10, label: "Compare key equality" },
      return_match: { startLine: 10, endLine: 10, label: "Return source index" },
      return_miss: { startLine: 12, endLine: 12, label: "Return -1 on miss" },
    },
  },
]

const LINEAR_PROBING_SOURCES: readonly SourceCodeDefinition[] = [
  {
    language: "pseudocode",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `function hashSearchLinearProbing(array, target, capacity):
  slots <- array of capacity EMPTY slots (capacity >= length(array))
  for i <- 0 to length(array) - 1 do
    slot <- ((array[i] mod capacity) + capacity) mod capacity
    while slots[slot] != EMPTY do
      slot <- (slot + 1) mod capacity
    slots[slot] <- (array[i], i)
  slot <- ((target mod capacity) + capacity) mod capacity
  for step <- 0 to capacity - 1 do
    probe <- (slot + step) mod capacity
    if slots[probe] == EMPTY then return -1
    if slots[probe].key == target then return slots[probe].index
  return -1`,
    locations: {
      init_table: { startLine: 2, endLine: 2, label: "Allocate open-addressed table" },
      hash_key: { startLine: 4, endLine: 4, label: "Compute initial slot hash" },
      insert_loop: { startLine: 3, endLine: 7, label: "Insert with linear probing" },
      lookup_hash: { startLine: 8, endLine: 8, label: "Hash lookup target" },
      probe_bucket: { startLine: 9, endLine: 11, label: "Inspect probe slot" },
      check_match: { startLine: 12, endLine: 12, label: "Check slot key" },
      return_match: { startLine: 12, endLine: 12, label: "Return matching source index" },
      return_miss: { startLine: 13, endLine: 13, label: "Return -1 on miss" },
    },
  },
  {
    language: "typescript",
    version: 1,
    executionSupport: "canonical",
    source: `export function hashSearchLinearProbing(
  array: readonly number[],
  target: number,
  capacity: number,
): number {
  const slots: ({ key: number; index: number } | null)[] = Array.from(
    { length: capacity },
    () => null,
  )
  for (let i = 0; i < array.length; i++) {
    let slot = ((array[i]! % capacity) + capacity) % capacity
    while (slots[slot] !== null) {
      slot = (slot + 1) % capacity
    }
    slots[slot] = { key: array[i]!, index: i }
  }
  const base = ((target % capacity) + capacity) % capacity
  for (let step = 0; step < capacity; step++) {
    const probe = (base + step) % capacity
    const entry = slots[probe]
    if (!entry) return -1
    if (entry.key === target) return entry.index
  }
  return -1
}`,
    locations: {
      init_table: { startLine: 6, endLine: 9, label: "Allocate open-addressed table" },
      hash_key: { startLine: 11, endLine: 11, label: "Compute initial slot" },
      insert_loop: { startLine: 10, endLine: 16, label: "Insert with linear probing" },
      lookup_hash: { startLine: 17, endLine: 17, label: "Hash lookup target" },
      probe_bucket: { startLine: 18, endLine: 21, label: "Inspect probe slot" },
      check_match: { startLine: 22, endLine: 22, label: "Check slot key" },
      return_match: { startLine: 22, endLine: 22, label: "Return matching source index" },
      return_miss: { startLine: 24, endLine: 24, label: "Return -1 on miss" },
    },
  },
  {
    language: "javascript",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `export function hashSearchLinearProbing(array, target, capacity) {
  const slots = Array(capacity).fill(null);
  for (let i = 0; i < array.length; i++) {
    let slot = ((array[i] % capacity) + capacity) % capacity;
    while (slots[slot] !== null) slot = (slot + 1) % capacity;
    slots[slot] = { key: array[i], index: i };
  }
  const base = ((target % capacity) + capacity) % capacity;
  for (let step = 0; step < capacity; step++) {
    const entry = slots[(base + step) % capacity];
    if (!entry) return -1;
    if (entry.key === target) return entry.index;
  }
  return -1;
}`,
    locations: {
      init_table: { startLine: 2, endLine: 2, label: "Allocate table" },
      hash_key: { startLine: 4, endLine: 4, label: "Compute initial slot" },
      insert_loop: { startLine: 3, endLine: 7, label: "Insert with linear probing" },
      lookup_hash: { startLine: 8, endLine: 8, label: "Hash lookup target" },
      probe_bucket: { startLine: 9, endLine: 11, label: "Inspect probe slot" },
      check_match: { startLine: 12, endLine: 12, label: "Check slot key" },
      return_match: { startLine: 12, endLine: 12, label: "Return source index" },
      return_miss: { startLine: 14, endLine: 14, label: "Return -1" },
    },
  },
  {
    language: "python",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `def hash_search_linear_probing(a: list[int], target: int, capacity: int) -> int:
    slots: list[tuple[int, int] | None] = [None] * capacity
    for i, val in enumerate(a):
        slot = val % capacity
        while slots[slot] is not None:
            slot = (slot + 1) % capacity
        slots[slot] = (val, i)
    base = target % capacity
    for step in range(capacity):
        entry = slots[(base + step) % capacity]
        if entry is None:
            return -1
        if entry[0] == target:
            return entry[1]
    return -1`,
    locations: {
      init_table: { startLine: 2, endLine: 2, label: "Allocate table" },
      hash_key: { startLine: 4, endLine: 4, label: "Compute initial slot" },
      insert_loop: { startLine: 3, endLine: 7, label: "Insert with linear probing" },
      lookup_hash: { startLine: 8, endLine: 8, label: "Hash lookup target" },
      probe_bucket: { startLine: 9, endLine: 12, label: "Inspect probe slot" },
      check_match: { startLine: 13, endLine: 14, label: "Check slot key" },
      return_match: { startLine: 14, endLine: 14, label: "Return source index" },
      return_miss: { startLine: 15, endLine: 15, label: "Return -1" },
    },
  },
  {
    language: "c",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `int hash_search_linear_probing(const int a[], int n, int target, int m) {
    Slot slots[m];
    for (int s = 0; s < m; s++) slots[s].occupied = 0;
    for (int i = 0; i < n; i++) {
        int slot = ((a[i] % m) + m) % m;
        while (slots[slot].occupied) slot = (slot + 1) % m;
        slots[slot] = (Slot){ 1, a[i], i };
    }
    int base = ((target % m) + m) % m;
    for (int step = 0; step < m; step++) {
        int probe = (base + step) % m;
        if (!slots[probe].occupied) return -1;
        if (slots[probe].key == target) return slots[probe].index;
    }
    return -1;
}`,
    locations: {
      init_table: { startLine: 2, endLine: 3, label: "Allocate table" },
      hash_key: { startLine: 5, endLine: 5, label: "Compute initial slot" },
      insert_loop: { startLine: 4, endLine: 8, label: "Insert with linear probing" },
      lookup_hash: { startLine: 9, endLine: 9, label: "Hash lookup target" },
      probe_bucket: { startLine: 10, endLine: 12, label: "Inspect probe slot" },
      check_match: { startLine: 13, endLine: 13, label: "Check slot key" },
      return_match: { startLine: 13, endLine: 13, label: "Return source index" },
      return_miss: { startLine: 15, endLine: 15, label: "Return -1" },
    },
  },
  {
    language: "cpp",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `int hashSearchLinearProbing(const std::vector<int>& a, int target, int m) {
    std::vector<std::optional<std::pair<int, int>>> slots(m);
    for (int i = 0; i < static_cast<int>(a.size()); ++i) {
        int slot = ((a[i] % m) + m) % m;
        while (slots[slot].has_value()) slot = (slot + 1) % m;
        slots[slot] = {a[i], i};
    }
    int base = ((target % m) + m) % m;
    for (int step = 0; step < m; ++step) {
        const auto& entry = slots[(base + step) % m];
        if (!entry.has_value()) return -1;
        if (entry->first == target) return entry->second;
    }
    return -1;
}`,
    locations: {
      init_table: { startLine: 2, endLine: 2, label: "Allocate table" },
      hash_key: { startLine: 4, endLine: 4, label: "Compute initial slot" },
      insert_loop: { startLine: 3, endLine: 7, label: "Insert with linear probing" },
      lookup_hash: { startLine: 8, endLine: 8, label: "Hash lookup target" },
      probe_bucket: { startLine: 9, endLine: 11, label: "Inspect probe slot" },
      check_match: { startLine: 12, endLine: 12, label: "Check slot key" },
      return_match: { startLine: 12, endLine: 12, label: "Return source index" },
      return_miss: { startLine: 14, endLine: 14, label: "Return -1" },
    },
  },
  {
    language: "java",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `public static int hashSearchLinearProbing(int[] a, int target, int m) {
    int[][] slots = new int[m][];
    for (int i = 0; i < a.length; i++) {
        int slot = ((a[i] % m) + m) % m;
        while (slots[slot] != null) slot = (slot + 1) % m;
        slots[slot] = new int[]{a[i], i};
    }
    int base = ((target % m) + m) % m;
    for (int step = 0; step < m; step++) {
        int[] entry = slots[(base + step) % m];
        if (entry == null) return -1;
        if (entry[0] == target) return entry[1];
    }
    return -1;
}`,
    locations: {
      init_table: { startLine: 2, endLine: 2, label: "Allocate table" },
      hash_key: { startLine: 4, endLine: 4, label: "Compute initial slot" },
      insert_loop: { startLine: 3, endLine: 7, label: "Insert with linear probing" },
      lookup_hash: { startLine: 8, endLine: 8, label: "Hash lookup target" },
      probe_bucket: { startLine: 9, endLine: 11, label: "Inspect probe slot" },
      check_match: { startLine: 12, endLine: 12, label: "Check slot key" },
      return_match: { startLine: 12, endLine: 12, label: "Return source index" },
      return_miss: { startLine: 14, endLine: 14, label: "Return -1" },
    },
  },
]

export const HASH_SEARCH_SOURCE_CODE: readonly SourceCodeDefinition[] =
  CHAINING_SOURCES

export function getHashSearchSourceCode(
  strategy: HashCollisionStrategy = "separate-chaining",
): SourceCodeDefinition[] {
  return [...(strategy === "linear-probing" ? LINEAR_PROBING_SOURCES : CHAINING_SOURCES)]
}
