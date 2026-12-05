import type { SourceCodeDefinition } from "../../../core/contracts"

export const LINKED_LIST_DELETION_SOURCE_CODE: readonly SourceCodeDefinition[] = [
  {
    language: "pseudocode",
    version: 1,
    executionSupport: "canonical",
    source: `procedure DELETE_LINKED_LIST(list, mode, param):
  if list.head = null then return { removedCount: 0 }
  target, pred <- LOCATE_TARGET(list, mode, param)
  if target = null then return { removedCount: 0 }
  successor <- target.next
  if list.size = 1 then
    list.head <- null; list.tail <- null
  else
    if pred != null then pred.next <- successor
    if list.supportsPrev and successor != null then successor.prev <- pred
    if target = list.head then list.head <- successor
    if target = list.tail then list.tail <- pred
  list.size <- list.size - 1
  RELEASE_NODE(target)`,
    locations: {
      entry: { startLine: 1, endLine: 2 },
      locate: { startLine: 3, endLine: 4 },
      save_succ: { startLine: 5, endLine: 5 },
      reconnect_pred: { startLine: 9, endLine: 9 },
      reconnect_succ: { startLine: 10, endLine: 10 },
      update_head: { startLine: 7, endLine: 11 },
      update_tail: { startLine: 7, endLine: 12 },
      detach: { startLine: 13, endLine: 13 },
      release: { startLine: 14, endLine: 14 },
      complete: { startLine: 14, endLine: 14 },
    },
  },
  {
    language: "typescript",
    version: 1,
    executionSupport: "canonical",
    source: `// Dropping all references in JS/TS makes unlinked nodes eligible for GC
function deleteNode(list: List, pred: Node | null, target: Node): Node {
  const successor = target.next;
  if (list.size === 1) {
    list.head = null;
    list.tail = null;
  } else {
    if (pred) pred.next = successor;
    if (successor) successor.prev = pred;
    if (target === list.head) list.head = successor;
    if (target === list.tail) list.tail = pred;
  }
  list.size -= 1;
  return target;
}`,
    locations: {
      entry: { startLine: 2, endLine: 2 },
      save_succ: { startLine: 3, endLine: 3 },
      reconnect_pred: { startLine: 8, endLine: 8 },
      reconnect_succ: { startLine: 9, endLine: 9 },
      update_head: { startLine: 5, endLine: 10 },
      update_tail: { startLine: 6, endLine: 11 },
      detach: { startLine: 13, endLine: 13 },
      release: { startLine: 14, endLine: 14 },
      complete: { startLine: 14, endLine: 14 },
    },
  },
  {
    language: "javascript",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `function deleteAllMatching(list, target) {
  let prev = null, current = list.head, steps = list.size;
  for (let i = 0; i < steps && current !== null; i++) {
    const savedNext = current.next;
    if (current.value === target) {
      if (prev) prev.next = savedNext;
      else list.head = savedNext;
      if (current === list.tail) list.tail = prev;
      list.size -= 1;
    } else {
      prev = current;
    }
    current = savedNext;
  }
}`,
    locations: {
      entry: { startLine: 1, endLine: 2 },
      locate: { startLine: 3, endLine: 5 },
      save_succ: { startLine: 4, endLine: 4 },
      reconnect_pred: { startLine: 6, endLine: 6 },
      update_head: { startLine: 7, endLine: 7 },
      update_tail: { startLine: 8, endLine: 8 },
      detach: { startLine: 9, endLine: 9 },
      release: { startLine: 9, endLine: 9 },
      complete: { startLine: 15, endLine: 15 },
    },
  },
  {
    language: "python",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `# Python reclaims unreferenced nodes via refcounting + cyclic GC
def delete_first(head, target):
    if head is None:
        return None
    if head.value == target:
        return head.next
    prev = head
    while prev.next is not None and prev.next.value != target:
        prev = prev.next
    if prev.next is not None:
        saved_next = prev.next.next
        prev.next = saved_next
    return head`,
    locations: {
      entry: { startLine: 2, endLine: 4 },
      locate: { startLine: 7, endLine: 9 },
      save_succ: { startLine: 11, endLine: 11 },
      reconnect_pred: { startLine: 12, endLine: 12 },
      update_head: { startLine: 5, endLine: 6 },
      complete: { startLine: 13, endLine: 13 },
    },
  },
  {
    language: "c",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `/* C requires explicit free(target) AFTER saving successor references */
Node* delete_head(Node* head) {
    if (!head) return NULL;
    Node* removed = head;
    Node* next = removed->next;
    free(removed);
    return next;
}`,
    locations: {
      entry: { startLine: 2, endLine: 3 },
      locate: { startLine: 4, endLine: 4 },
      save_succ: { startLine: 5, endLine: 5 },
      release: { startLine: 6, endLine: 6 },
      update_head: { startLine: 7, endLine: 7 },
      complete: { startLine: 7, endLine: 7 },
    },
  },
  {
    language: "cpp",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `// Reassigning unique_ptr<Node> automatically destroys the detached node deterministically
void deleteHead(std::unique_ptr<Node>& head) {
    if (!head) return;
    head = std::move(head->next);
}`,
    locations: {
      entry: { startLine: 2, endLine: 3 },
      update_head: { startLine: 4, endLine: 4 },
      release: { startLine: 4, endLine: 4 },
      complete: { startLine: 5, endLine: 5 },
    },
  },
  {
    language: "java",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `// JVM GC reclaims detached Node instances asynchronously
static void unlinkDoubly(DoublyNode target) {
    DoublyNode previous = target.prev;
    DoublyNode next = target.next;
    if (previous != null) previous.next = next;
    if (next != null) next.prev = previous;
}`,
    locations: {
      entry: { startLine: 2, endLine: 2 },
      save_succ: { startLine: 4, endLine: 4 },
      reconnect_pred: { startLine: 5, endLine: 5 },
      reconnect_succ: { startLine: 6, endLine: 6 },
      complete: { startLine: 7, endLine: 7 },
    },
  },
]
