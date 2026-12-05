import type { SourceCodeDefinition } from "../../../core/contracts"

export const LINKED_LIST_REVERSAL_SOURCE_CODE: readonly SourceCodeDefinition[] = [
  {
    language: "pseudocode",
    version: 1,
    executionSupport: "canonical",
    source: `procedure REVERSE_ITERATIVE(list):
  oldHead <- list.head
  previous <- null; current <- oldHead
  while current != null do
    next <- current.next
    current.next <- previous
    previous <- current
    current <- next
  list.head <- previous
  list.tail <- oldHead`,
    locations: {
      entry: { startLine: 1, endLine: 2 },
      init: { startLine: 2, endLine: 3 },
      loop: { startLine: 4, endLine: 4 },
      save_next: { startLine: 5, endLine: 5 },
      reverse_link: { startLine: 6, endLine: 6 },
      advance: { startLine: 7, endLine: 8 },
      update_boundaries: { startLine: 9, endLine: 10 },
      search: { startLine: 4, endLine: 4 },
      rec_enter: { startLine: 1, endLine: 4 },
      rec_base: { startLine: 5, endLine: 5 },
      rec_call: { startLine: 4, endLine: 8 },
      rec_unwind: { startLine: 6, endLine: 6 },
      rec_return: { startLine: 9, endLine: 10 },
      complete: { startLine: 10, endLine: 10 },
    },
  },
  {
    language: "typescript",
    version: 1,
    executionSupport: "canonical",
    source: `// 0 heap allocations & 0 GC pressure: pointers flip in place
function reverseSinglyIterative(list: LinkedList): void {
  const oldHead = list.head;
  let previous: Node | null = null;
  let current: Node | null = oldHead;
  while (current !== null) {
    const next = current.next;
    current.next = previous;
    previous = current;
    current = next;
  }
  list.head = previous;
  list.tail = oldHead;
}`,
    locations: {
      entry: { startLine: 2, endLine: 3 },
      init: { startLine: 4, endLine: 5 },
      loop: { startLine: 6, endLine: 6 },
      save_next: { startLine: 7, endLine: 7 },
      reverse_link: { startLine: 8, endLine: 8 },
      advance: { startLine: 9, endLine: 10 },
      update_boundaries: { startLine: 12, endLine: 13 },
      search: { startLine: 6, endLine: 6 },
      rec_enter: { startLine: 6, endLine: 7 },
      rec_base: { startLine: 6, endLine: 7 },
      rec_call: { startLine: 7, endLine: 8 },
      rec_unwind: { startLine: 8, endLine: 8 },
      rec_return: { startLine: 12, endLine: 13 },
      complete: { startLine: 13, endLine: 13 },
    },
  },
  {
    language: "javascript",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `function reverseDoubly(list) {
  let current = list.head;
  while (current !== null) {
    const originalNext = current.next;
    current.next = current.prev;
    current.prev = originalNext;
    current = originalNext;
  }
  [list.head, list.tail] = [list.tail, list.head];
}`,
    locations: {
      entry: { startLine: 1, endLine: 2 },
      init: { startLine: 2, endLine: 2 },
      loop: { startLine: 3, endLine: 3 },
      save_next: { startLine: 4, endLine: 4 },
      reverse_link: { startLine: 5, endLine: 6 },
      advance: { startLine: 7, endLine: 7 },
      update_boundaries: { startLine: 9, endLine: 9 },
      complete: { startLine: 10, endLine: 10 },
    },
  },
  {
    language: "python",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `# Recursive reversal uses Theta(n) call stack frames in Python
def reverse_recursive(node):
    if node is None or node.next is None:
        return node
    successor = node.next
    new_head = reverse_recursive(successor)
    successor.next = node
    node.next = None
    return new_head`,
    locations: {
      entry: { startLine: 2, endLine: 2 },
      rec_enter: { startLine: 2, endLine: 2 },
      rec_base: { startLine: 3, endLine: 4 },
      rec_call: { startLine: 5, endLine: 6 },
      rec_unwind: { startLine: 7, endLine: 8 },
      rec_return: { startLine: 9, endLine: 9 },
      complete: { startLine: 9, endLine: 9 },
    },
  },
  {
    language: "c",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `/* C reverses struct pointers in place without free() or malloc() */
Node* reverse_list(Node* head) {
    Node *previous = NULL, *current = head, *next = NULL;
    while (current != NULL) {
        next = current->next;
        current->next = previous;
        previous = current;
        current = next;
    }
    return previous;
}`,
    locations: {
      entry: { startLine: 2, endLine: 3 },
      init: { startLine: 3, endLine: 3 },
      loop: { startLine: 4, endLine: 4 },
      save_next: { startLine: 5, endLine: 5 },
      reverse_link: { startLine: 6, endLine: 6 },
      advance: { startLine: 7, endLine: 8 },
      update_boundaries: { startLine: 10, endLine: 10 },
      complete: { startLine: 10, endLine: 10 },
    },
  },
  {
    language: "cpp",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `// With unique_ptr<Node>, pointer transfers preserve single ownership cleanly
std::unique_ptr<Node> reverseList(std::unique_ptr<Node> head) {
    std::unique_ptr<Node> previous = nullptr;
    while (head) {
        auto next = std::move(head->next);
        head->next = std::move(previous);
        previous = std::move(head);
        head = std::move(next);
    }
    return previous;
}`,
    locations: {
      entry: { startLine: 2, endLine: 3 },
      loop: { startLine: 4, endLine: 4 },
      save_next: { startLine: 5, endLine: 5 },
      reverse_link: { startLine: 6, endLine: 6 },
      advance: { startLine: 7, endLine: 8 },
      update_boundaries: { startLine: 10, endLine: 10 },
      complete: { startLine: 10, endLine: 10 },
    },
  },
  {
    language: "java",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `static Node reverseList(Node head) {
    Node previous = null;
    Node current = head;
    while (current != null) {
        Node next = current.next;
        current.next = previous;
        previous = current;
        current = next;
    }
    return previous;
}`,
    locations: {
      entry: { startLine: 1, endLine: 1 },
      init: { startLine: 2, endLine: 3 },
      loop: { startLine: 4, endLine: 4 },
      save_next: { startLine: 5, endLine: 5 },
      reverse_link: { startLine: 6, endLine: 6 },
      advance: { startLine: 7, endLine: 8 },
      update_boundaries: { startLine: 10, endLine: 10 },
      complete: { startLine: 10, endLine: 10 },
    },
  },
]
