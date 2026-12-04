import type { SourceCodeDefinition } from "../../../core/contracts"

export const ARRAY_DELETION_SOURCE_CODE: readonly SourceCodeDefinition[] = [
  {
    language: "pseudocode",
    version: 1,
    executionSupport: "canonical",
    source: `function deleteArray(slots, length, capacity, op, dynamic, shrink):
  if op.kind == "index":
    if op.index < 0 or op.index >= length then error("Invalid index")
    removed <- slots[op.index]
    for i <- op.index to length - 2 do
      tmp <- slots[i + 1]
      slots[i] <- tmp
    end for
    slots[length - 1] <- EMPTY
    length <- length - 1
  else if op.occurrence == "first":
    found <- -1
    for i <- 0 to length - 1 do
      cur <- slots[i]
      if cur.value == op.value then
        found <- i; break
    if found == -1 then return NOT_FOUND(slots, length, capacity)
    runIndexedDeletion(slots, length, found)
  else: // Stable all-occurrences compaction
    write <- 0
    for read <- 0 to length - 1 do
      cur <- slots[read]
      if cur.value == op.value then recordRemoved(cur, read); continue
      if write != read then slots[write] <- cur
      write <- write + 1
    end for
    for i <- write to length - 1 do slots[i] <- EMPTY
    length <- write
  if dynamic and shrink == "quarter-full" and capacity > 1 and 4 * length <= capacity:
    newCap <- max(1, length, floor(capacity / 2))
    nextSlots <- allocate(newCap)
    for k <- 0 to length - 1 do nextSlots[k] <- slots[k]
    slots <- nextSlots; capacity <- newCap
  return DELETED(slots, length, capacity)`,
    locations: {
      "validate.index": { startLine: 1, endLine: 3, label: "Validate bounds & op" },
      "remove.capture": { startLine: 4, endLine: 4, label: "Capture removed element" },
      "shift.read": { startLine: 5, endLine: 6, label: "Read suffix item" },
      "shift.write": { startLine: 7, endLine: 8, label: "Shift item left" },
      "clear.slot": { startLine: 9, endLine: 9, label: "Clear trailing slot" },
      "update.length": { startLine: 10, endLine: 10, label: "Update logical length" },
      "search.read": { startLine: 13, endLine: 14, label: "Read element in scan" },
      "search.compare": { startLine: 15, endLine: 17, label: "Compare target value" },
      "compact.read": { startLine: 20, endLine: 22, label: "Read compaction item" },
      "compact.compare": { startLine: 23, endLine: 23, label: "Filter match / retain" },
      "compact.write": { startLine: 24, endLine: 24, label: "Compact retained item" },
      "compact.advance": { startLine: 25, endLine: 26, label: "Advance write pointer" },
      "check.shrink": { startLine: 29, endLine: 29, label: "Evaluate 4n <= C" },
      "allocate.storage": { startLine: 30, endLine: 31, label: "Allocate C' slots" },
      "relocate.element": { startLine: 32, endLine: 32, label: "Copy surviving items" },
      "commit.storage": { startLine: 33, endLine: 33, label: "Commit new storage" },
      "return.result": { startLine: 34, endLine: 34, label: "Return deletion result" },
    },
  },
  {
    language: "typescript",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `export function deleteArray(
  slots: (number | null)[],
  length: number,
  op: { kind: "index"; index: number } | { kind: "value"; value: number; occurrence: "first" | "all" },
  shrinkQuarterFull = false,
): { slots: (number | null)[]; length: number; capacity: number } {
  let capacity = slots.length
  if (op.kind === "index") {
    if (op.index < 0 || op.index >= length) throw new RangeError("Invalid deletion index")
    const removed = slots[op.index]
    for (let i = op.index; i < length - 1; i++) {
      const next = slots[i + 1]!
      slots[i] = next
    }
    slots[length - 1] = null
    length -= 1
  } else if (op.occurrence === "first") {
    let found = -1
    for (let i = 0; i < length; i++) {
      const cur = slots[i]!
      if (cur === op.value) { found = i; break }
    }
    if (found === -1) return { slots, length, capacity }
    for (let i = found; i < length - 1; i++) slots[i] = slots[i + 1]!
    slots[length - 1] = null
    length -= 1
  } else {
    let write = 0
    for (let read = 0; read < length; read++) {
      const cur = slots[read]!
      if (cur === op.value) continue
      if (write !== read) slots[write] = cur
      write += 1
    }
    for (let i = write; i < length; i++) slots[i] = null
    if (write === length) return { slots, length, capacity }
    length = write
  }
  if (shrinkQuarterFull && capacity > 1 && 4 * length <= capacity) {
    const nextCap = Math.max(1, length, Math.floor(capacity / 2))
    const nextSlots: (number | null)[] = Array(nextCap).fill(null)
    for (let k = 0; k < length; k++) nextSlots[k] = slots[k]!
    slots = nextSlots
    capacity = nextCap
  }
  return { slots, length, capacity }
}`,
    locations: {
      "validate.index": { startLine: 7, endLine: 9, label: "Validate bounds" },
      "remove.capture": { startLine: 10, endLine: 10, label: "Read removed value" },
      "shift.read": { startLine: 11, endLine: 12, label: "Read A[i + 1]" },
      "shift.write": { startLine: 13, endLine: 14, label: "Write A[i] <- A[i + 1]" },
      "clear.slot": { startLine: 15, endLine: 15, label: "Clear tail slot" },
      "update.length": { startLine: 16, endLine: 16, label: "Decrement length" },
      "search.read": { startLine: 19, endLine: 20, label: "Scan slots[i]" },
      "search.compare": { startLine: 21, endLine: 23, label: "Compare target" },
      "compact.read": { startLine: 28, endLine: 30, label: "Read compaction slot" },
      "compact.compare": { startLine: 31, endLine: 31, label: "Compare with target" },
      "compact.write": { startLine: 32, endLine: 32, label: "Write retained element" },
      "compact.advance": { startLine: 33, endLine: 34, label: "Advance write pointer" },
      "check.shrink": { startLine: 39, endLine: 40, label: "Check quarter-full" },
      "allocate.storage": { startLine: 41, endLine: 41, label: "Allocate C' slots" },
      "relocate.element": { startLine: 42, endLine: 42, label: "Relocate surviving items" },
      "commit.storage": { startLine: 43, endLine: 44, label: "Commit replacement buffer" },
      "return.result": { startLine: 46, endLine: 46, label: "Return updated state" },
    },
  },
  {
    language: "javascript",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `// Educational fixed-capacity slot array (distinct from JS dynamic Array.splice)
function deleteArray(slots, length, op, shrinkQuarterFull = false) {
  let capacity = slots.length
  if (op.kind === "index") {
    if (!Number.isInteger(op.index) || op.index < 0 || op.index >= length) throw new RangeError("Invalid index")
    const removed = slots[op.index]
    for (let i = op.index; i < length - 1; i++) {
      const next = slots[i + 1]
      slots[i] = next
    }
    slots[length - 1] = null
    length -= 1
  } else if (op.occurrence === "first") {
    let found = -1
    for (let i = 0; i < length; i++) {
      const cur = slots[i]
      if (cur === op.value) { found = i; break }
    }
    if (found === -1) return { slots, length, capacity }
    for (let i = found; i < length - 1; i++) slots[i] = slots[i + 1]
    slots[length - 1] = null
    length -= 1
  } else {
    let write = 0
    for (let read = 0; read < length; read++) {
      const cur = slots[read]
      if (cur === op.value) continue
      if (write !== read) slots[write] = cur
      write += 1
    }
    for (let i = write; i < length; i++) slots[i] = null
    if (write === length) return { slots, length, capacity }
    length = write
  }
  if (shrinkQuarterFull && capacity > 1 && 4 * length <= capacity) {
    const nextCap = Math.max(1, length, Math.floor(capacity / 2))
    const nextSlots = new Array(nextCap).fill(null)
    for (let k = 0; k < length; k++) nextSlots[k] = slots[k]
    slots = nextSlots; capacity = nextCap
  }
  return { slots, length, capacity }
}`,
    locations: {
      "validate.index": { startLine: 4, endLine: 5, label: "Validate index" },
      "remove.capture": { startLine: 6, endLine: 6, label: "Read removed value" },
      "shift.read": { startLine: 7, endLine: 8, label: "Read A[i + 1]" },
      "shift.write": { startLine: 9, endLine: 10, label: "Write A[i] <- A[i + 1]" },
      "clear.slot": { startLine: 11, endLine: 11, label: "Clear tail slot" },
      "update.length": { startLine: 12, endLine: 12, label: "Update length" },
      "search.read": { startLine: 15, endLine: 16, label: "Scan slots[i]" },
      "search.compare": { startLine: 17, endLine: 19, label: "Compare target" },
      "compact.read": { startLine: 24, endLine: 26, label: "Read compaction item" },
      "compact.compare": { startLine: 27, endLine: 27, label: "Match vs retain" },
      "compact.write": { startLine: 28, endLine: 28, label: "Write retained item" },
      "compact.advance": { startLine: 29, endLine: 30, label: "Advance write cursor" },
      "check.shrink": { startLine: 35, endLine: 36, label: "Check 4n <= C" },
      "allocate.storage": { startLine: 37, endLine: 37, label: "Allocate C' slots" },
      "relocate.element": { startLine: 38, endLine: 38, label: "Copy survivors" },
      "commit.storage": { startLine: 39, endLine: 39, label: "Commit new buffer" },
      "return.result": { startLine: 41, endLine: 41, label: "Return result" },
    },
  },
  {
    language: "python",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `# Explicit fixed-capacity buffer model (contrasted with native list.pop/remove)
def delete_array(slots: list[int | None], length: int, kind: str, param: int, occurrence: str = "first", shrink: bool = False):
    capacity = len(slots)
    if kind == "index":
        if param < 0 or param >= length: raise IndexError("Invalid deletion index")
        removed = slots[param]
        for i in range(param, length - 1):
            nxt = slots[i + 1]
            slots[i] = nxt
        slots[length - 1] = None
        length -= 1
    elif occurrence == "first":
        found = -1
        for i in range(length):
            if slots[i] == param: found = i; break
        if found == -1: return slots, length, capacity
        for i in range(found, length - 1): slots[i] = slots[i + 1]
        slots[length - 1] = None
        length -= 1
    else:
        write = 0
        for read in range(length):
            cur = slots[read]
            if cur == param: continue
            if write != read: slots[write] = cur
            write += 1
        for i in range(write, length): slots[i] = None
        if write == length: return slots, length, capacity
        length = write
    if shrink and capacity > 1 and 4 * length <= capacity:
        next_cap = max(1, length, capacity // 2)
        next_slots = [None] * next_cap
        for k in range(length): next_slots[k] = slots[k]
        slots, capacity = next_slots, next_cap
    return slots, length, capacity`,
    locations: {
      "validate.index": { startLine: 4, endLine: 5, label: "Validate bounds" },
      "remove.capture": { startLine: 6, endLine: 6, label: "Read removed value" },
      "shift.read": { startLine: 7, endLine: 8, label: "Read slots[i + 1]" },
      "shift.write": { startLine: 9, endLine: 9, label: "Assign slots[i]" },
      "clear.slot": { startLine: 10, endLine: 10, label: "Clear trailing None" },
      "update.length": { startLine: 11, endLine: 11, label: "Update length" },
      "search.read": { startLine: 14, endLine: 15, label: "Scan slots[i]" },
      "search.compare": { startLine: 15, endLine: 16, label: "Compare target" },
      "compact.read": { startLine: 21, endLine: 23, label: "Read slots[read]" },
      "compact.compare": { startLine: 24, endLine: 24, label: "Check match" },
      "compact.write": { startLine: 25, endLine: 25, label: "Compact element" },
      "compact.advance": { startLine: 26, endLine: 26, label: "Advance write" },
      "check.shrink": { startLine: 30, endLine: 31, label: "Quarter-full check" },
      "allocate.storage": { startLine: 32, endLine: 32, label: "Allocate C' list" },
      "relocate.element": { startLine: 33, endLine: 33, label: "Relocate items" },
      "commit.storage": { startLine: 34, endLine: 34, label: "Commit new list" },
      "return.result": { startLine: 35, endLine: 35, label: "Return state" },
    },
  },
  {
    language: "c",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `#include <stdbool.h>
#include <stdlib.h>

typedef struct { int *slots; size_t length; size_t capacity; } IntBuffer;

bool delete_at(IntBuffer *buf, size_t index, bool shrink_quarter) {
  if (!buf || index >= buf->length) return false;
  int removed = buf->slots[index]; (void)removed;
  for (size_t i = index; i + 1 < buf->length; ++i) {
    int nxt = buf->slots[i + 1];
    buf->slots[i] = nxt;
  }
  buf->slots[buf->length - 1] = 0; // clear logical slot (length tracks occupancy)
  buf->length -= 1;
  if (shrink_quarter && buf->capacity > 1 && 4 * buf->length <= buf->capacity) {
    size_t half = buf->capacity / 2;
    size_t next_cap = buf->length > half ? buf->length : (half > 1 ? half : 1);
    int *next = (int *)calloc(next_cap, sizeof(int));
    if (next) {
      for (size_t k = 0; k < buf->length; ++k) next[k] = buf->slots[k];
      free(buf->slots); buf->slots = next; buf->capacity = next_cap;
    }
  }
  return true;
}`,
    locations: {
      "validate.index": { startLine: 6, endLine: 7, label: "Bounds check" },
      "remove.capture": { startLine: 8, endLine: 8, label: "Capture removed int" },
      "shift.read": { startLine: 9, endLine: 10, label: "Read slots[i + 1]" },
      "shift.write": { startLine: 11, endLine: 12, label: "Write slots[i]" },
      "clear.slot": { startLine: 13, endLine: 13, label: "Clear trailing slot" },
      "update.length": { startLine: 14, endLine: 14, label: "Update length" },
      "search.read": { startLine: 9, endLine: 10, label: "Read slot" },
      "search.compare": { startLine: 9, endLine: 10, label: "Inspect element" },
      "compact.read": { startLine: 9, endLine: 10, label: "Read slot" },
      "compact.compare": { startLine: 9, endLine: 10, label: "Evaluate item" },
      "compact.write": { startLine: 11, endLine: 12, label: "Write item" },
      "compact.advance": { startLine: 11, endLine: 12, label: "Advance cursor" },
      "check.shrink": { startLine: 15, endLine: 17, label: "Check 4n <= C" },
      "allocate.storage": { startLine: 18, endLine: 19, label: "calloc replacement" },
      "relocate.element": { startLine: 20, endLine: 20, label: "Copy survivors" },
      "commit.storage": { startLine: 21, endLine: 21, label: "Free old & swap" },
      "return.result": { startLine: 24, endLine: 24, label: "Return success" },
    },
  },
  {
    language: "cpp",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `#include <algorithm>
#include <memory>
#include <optional>

struct DynamicBuffer {
  std::unique_ptr<std::optional<int>[]> slots;
  std::size_t length{0};
  std::size_t capacity{0};

  std::size_t compact_value(int target, bool shrink_quarter) {
    std::size_t write = 0;
    for (std::size_t read = 0; read < length; ++read) {
      auto cur = slots[read];
      if (cur && *cur == target) continue;
      if (write != read) slots[write] = cur;
      ++write;
    }
    for (std::size_t i = write; i < length; ++i) slots[i] = std::nullopt;
    std::size_t removed = length - write;
    length = write;
    if (shrink_quarter && removed > 0 && capacity > 1 && 4 * length <= capacity) {
      std::size_t next_cap = std::max<std::size_t>({1, length, capacity / 2});
      auto next = std::make_unique<std::optional<int>[]>(next_cap);
      for (std::size_t k = 0; k < length; ++k) next[k] = slots[k];
      slots = std::move(next); capacity = next_cap;
    }
    return removed;
  }
};`,
    locations: {
      "validate.index": { startLine: 10, endLine: 11, label: "Validate state" },
      "remove.capture": { startLine: 13, endLine: 14, label: "Capture element" },
      "shift.read": { startLine: 12, endLine: 13, label: "Read source slot" },
      "shift.write": { startLine: 15, endLine: 15, label: "Shift left" },
      "search.read": { startLine: 12, endLine: 13, label: "Read slot" },
      "search.compare": { startLine: 14, endLine: 14, label: "Compare target" },
      "compact.read": { startLine: 12, endLine: 13, label: "Read slots[read]" },
      "compact.compare": { startLine: 14, endLine: 14, label: "Filter match" },
      "compact.write": { startLine: 15, endLine: 15, label: "Write compacted" },
      "compact.advance": { startLine: 16, endLine: 16, label: "Advance write" },
      "clear.slot": { startLine: 18, endLine: 18, label: "Clear std::nullopt" },
      "update.length": { startLine: 20, endLine: 20, label: "Update length" },
      "check.shrink": { startLine: 21, endLine: 22, label: "Check quarter-full" },
      "allocate.storage": { startLine: 23, endLine: 23, label: "Allocate unique_ptr" },
      "relocate.element": { startLine: 24, endLine: 24, label: "Copy surviving elements" },
      "commit.storage": { startLine: 25, endLine: 25, label: "std::move commit" },
      "return.result": { startLine: 27, endLine: 27, label: "Return removed count" },
    },
  },
  {
    language: "java",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `public final class ArrayDeletion {
  public static int deleteAt(Integer[] slots, int length, int index) {
    if (index < 0 || index >= length) throw new IndexOutOfBoundsException(index);
    Integer removed = slots[index];
    for (int i = index; i < length - 1; i++) {
      Integer nxt = slots[i + 1];
      slots[i] = nxt;
    }
    slots[length - 1] = null; // allow GC on vacated slot
    return length - 1;
  }

  public static int compactValue(Integer[] slots, int length, int target) {
    int write = 0;
    for (int read = 0; read < length; read++) {
      Integer cur = slots[read];
      if (cur != null && cur == target) continue;
      if (write != read) slots[write] = cur;
      write++;
    }
    for (int i = write; i < length; i++) slots[i] = null;
    return write;
  }
}`,
    locations: {
      "validate.index": { startLine: 2, endLine: 3, label: "Validate bounds" },
      "remove.capture": { startLine: 4, endLine: 4, label: "Capture removed" },
      "shift.read": { startLine: 5, endLine: 6, label: "Read slots[i + 1]" },
      "shift.write": { startLine: 7, endLine: 7, label: "Write slots[i]" },
      "clear.slot": { startLine: 9, endLine: 9, label: "Set tail null for GC" },
      "update.length": { startLine: 10, endLine: 10, label: "Return length - 1" },
      "search.read": { startLine: 15, endLine: 16, label: "Read slots[read]" },
      "search.compare": { startLine: 17, endLine: 17, label: "Compare target" },
      "compact.read": { startLine: 15, endLine: 16, label: "Read compaction slot" },
      "compact.compare": { startLine: 17, endLine: 17, label: "Check equality" },
      "compact.write": { startLine: 18, endLine: 18, label: "Copy retained item" },
      "compact.advance": { startLine: 19, endLine: 19, label: "Increment write" },
      "check.shrink": { startLine: 21, endLine: 21, label: "Clear tail" },
      "allocate.storage": { startLine: 21, endLine: 21, label: "Trailing release" },
      "relocate.element": { startLine: 21, endLine: 21, label: "Slot cleanup" },
      "commit.storage": { startLine: 21, endLine: 21, label: "Commit length" },
      "return.result": { startLine: 22, endLine: 22, label: "Return new length" },
    },
  },
]
