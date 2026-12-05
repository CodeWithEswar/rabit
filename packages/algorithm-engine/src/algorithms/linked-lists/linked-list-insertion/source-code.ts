import type { SourceCodeDefinition } from "../../../core/contracts"

export const LINKED_LIST_INSERTION_SOURCE_CODE: readonly SourceCodeDefinition[] = [
  {
    language: "pseudocode",
    version: 1,
    executionSupport: "canonical",
    source: `procedure INSERT_LINKED_LIST(list, mode, value, param):
  if list.size >= 128 then error "Capacity exceeded"
  pred, succ <- FIND_BOUNDARY(list, mode, param)
  newNode <- ALLOCATE_NODE(value)
  newNode.next <- succ
  if list.supportsPrev then newNode.prev <- pred
  if pred = null and not list.circular then
    list.head <- newNode
  else
    pred.next <- newNode
  if list.supportsPrev and succ != null then succ.prev <- newNode
  if mode = "tail" or list.tail = null then list.tail <- newNode
  list.size <- list.size + 1`,
    locations: {
      entry: { startLine: 1, endLine: 2, label: "Validate capacity" },
      search: { startLine: 3, endLine: 3, label: "Discover predecessor/successor" },
      alloc: { startLine: 4, endLine: 4, label: "Allocate detached node" },
      init: { startLine: 4, endLine: 4, label: "Initialize value" },
      link_new: { startLine: 5, endLine: 5, label: "Attach newNode.next = succ" },
      link_prev: { startLine: 6, endLine: 10, label: "Attach prev links" },
      link_next: { startLine: 9, endLine: 9, label: "Rewire pred.next = newNode" },
      update_head: { startLine: 8, endLine: 8, label: "Update head" },
      update_tail: { startLine: 11, endLine: 11, label: "Update tail" },
      update_size: { startLine: 12, endLine: 12, label: "Increment size" },
      complete: { startLine: 12, endLine: 12, label: "Commit transaction" },
    },
  },
  {
    language: "typescript",
    version: 1,
    executionSupport: "canonical",
    source: `// JS/TS runtimes manage node lifetimes via garbage collection once reachable
function insertAfter(list: List, pred: Node | null, value: number): Node {
  const newNode: Node = { value, next: null, prev: null };
  const succ = pred ? pred.next : list.head;
  newNode.next = succ;
  if (pred) {
    pred.next = newNode;
    newNode.prev = pred;
  } else {
    list.head = newNode;
  }
  if (succ) succ.prev = newNode;
  if (!pred || pred === list.tail) list.tail = newNode;
  list.size += 1;
  return newNode;
}`,
    locations: {
      entry: { startLine: 2, endLine: 2 },
      alloc: { startLine: 3, endLine: 3 },
      init: { startLine: 3, endLine: 3 },
      search: { startLine: 4, endLine: 4 },
      link_new: { startLine: 5, endLine: 5 },
      link_next: { startLine: 6, endLine: 7 },
      link_prev: { startLine: 8, endLine: 12 },
      update_head: { startLine: 10, endLine: 10 },
      update_tail: { startLine: 13, endLine: 13 },
      update_size: { startLine: 14, endLine: 14 },
      complete: { startLine: 15, endLine: 15 },
    },
  },
  {
    language: "javascript",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `function insertAtHead(list, value) {
  const newNode = { value, next: list.head };
  list.head = newNode;
  if (list.size === 0) list.tail = newNode;
  list.size += 1;
  return newNode;
}`,
    locations: {
      entry: { startLine: 1, endLine: 1 },
      alloc: { startLine: 2, endLine: 2 },
      init: { startLine: 2, endLine: 2 },
      link_new: { startLine: 2, endLine: 2 },
      update_head: { startLine: 3, endLine: 3 },
      update_tail: { startLine: 4, endLine: 4 },
      update_size: { startLine: 5, endLine: 5 },
      complete: { startLine: 6, endLine: 6 },
    },
  },
  {
    language: "python",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `# Python tracks reference counts + cyclic GC automatically
def insert_at_index(head, index, value):
    new_node = Node(value)
    if index == 0:
        new_node.next = head
        return new_node
    prev = head
    for _ in range(index - 1):
        prev = prev.next
    successor = prev.next
    new_node.next = successor
    prev.next = new_node
    return head`,
    locations: {
      entry: { startLine: 2, endLine: 2 },
      alloc: { startLine: 3, endLine: 3 },
      init: { startLine: 3, endLine: 3 },
      search: { startLine: 7, endLine: 10 },
      link_new: { startLine: 11, endLine: 11 },
      link_next: { startLine: 12, endLine: 12 },
      update_head: { startLine: 5, endLine: 6 },
      complete: { startLine: 13, endLine: 13 },
    },
  },
  {
    language: "c",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `/* C requires explicit malloc allocation and checked NULL pointer safety */
Node* insert_head(Node* head, int value) {
    Node* newNode = (Node*)malloc(sizeof(Node));
    if (!newNode) return head;
    newNode->value = value;
    newNode->next = head;
    return newNode;
}`,
    locations: {
      entry: { startLine: 2, endLine: 2 },
      alloc: { startLine: 3, endLine: 4 },
      init: { startLine: 5, endLine: 5 },
      link_new: { startLine: 6, endLine: 6 },
      update_head: { startLine: 7, endLine: 7 },
      complete: { startLine: 7, endLine: 7 },
    },
  },
  {
    language: "cpp",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `// C++ RAII / smart pointers (e.g. unique_ptr<Node>) tie node lifetime to owning link
void insertHead(std::unique_ptr<Node>& head, int value) {
    auto newNode = std::make_unique<Node>(value);
    newNode->next = std::move(head);
    head = std::move(newNode);
}`,
    locations: {
      entry: { startLine: 2, endLine: 2 },
      alloc: { startLine: 3, endLine: 3 },
      init: { startLine: 3, endLine: 3 },
      link_new: { startLine: 4, endLine: 4 },
      update_head: { startLine: 5, endLine: 5 },
      complete: { startLine: 6, endLine: 6 },
    },
  },
  {
    language: "java",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `// JVM manages heap objects via tracing garbage collection
static Node insertAfter(Node prev, int value) {
    Node newNode = new Node(value);
    Node successor = prev.next;
    newNode.next = successor;
    prev.next = newNode;
    return newNode;
}`,
    locations: {
      entry: { startLine: 2, endLine: 2 },
      alloc: { startLine: 3, endLine: 3 },
      init: { startLine: 3, endLine: 3 },
      search: { startLine: 4, endLine: 4 },
      link_new: { startLine: 5, endLine: 5 },
      link_next: { startLine: 6, endLine: 6 },
      complete: { startLine: 7, endLine: 7 },
    },
  },
]
