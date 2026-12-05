import type {
  SourceCodeDefinition,
  SupportedLanguage,
} from "../../../core/contracts"

export const LINKED_LIST_TRAVERSAL_SOURCE_CODE: readonly SourceCodeDefinition[] =
  [
    {
      language: "pseudocode",
      version: 1,
      executionSupport: "synchronized-reference",
      source: `procedure TraverseLinkedList(head, tail, isCircular, direction, limit k)
  start <- (direction = BACKWARD) ? tail : head
  current <- start
  visited <- 0
  if current = null or k = 0 then return result

  repeat
    node <- Dereference(current)
    value <- node.value            // omitted when op = COUNT
    UpdateAccumulatorOrMatch(node, value)
    if matchedFirstOccurrence then return (node.id, value, visited)
    visited <- visited + 1
    if bounded and visited = k then break
    current <- (direction = BACKWARD) ? node.prev : node.next
  until (isCircular ? current = start : current = null)
  return result
end procedure`,
      locations: {
        signature: { startLine: 1, endLine: 1, label: "Procedure signature" },
        init_pointer: { startLine: 2, endLine: 3, label: "Initialize CURRENT pointer" },
        init_accumulator: { startLine: 4, endLine: 5, label: "Initialize accumulator & guard" },
        visit_node: { startLine: 8, endLine: 8, label: "Dereference current node" },
        read_value: { startLine: 9, endLine: 9, label: "Read node.value" },
        update_aggregate: { startLine: 10, endLine: 10, label: "Update aggregate" },
        compare_target: { startLine: 10, endLine: 11, label: "Compare target / early return" },
        check_limit: { startLine: 13, endLine: 13, label: "Check visit limit k" },
        read_ref: { startLine: 14, endLine: 14, label: "Read outgoing reference field" },
        advance_pointer: { startLine: 14, endLine: 15, label: "Advance CURRENT reference" },
        terminate: { startLine: 15, endLine: 15, label: "Termination check (null / start)" },
        return_result: { startLine: 16, endLine: 17, label: "Return traversal result" },
      },
    },
    {
      language: "typescript",
      version: 1,
      executionSupport: "canonical",
      source: `export function traverseLinkedList<T extends { id: string; value: number; next: string | null; prev?: string | null }>(
  nodes: Readonly<Record<string, T>>,
  start: string | null,
  field: "next" | "prev",
  isCircular: boolean,
  visitLimit = Infinity,
): number[] {
  let current = start;
  const visited: number[] = [];
  if (current === null || visitLimit === 0) return visited;

  do {
    const node = nodes[current]!;
    visited.push(node.value);
    if (visited.length >= visitLimit) break;
    current = (field === "prev" ? node.prev ?? null : node.next);
  } while (isCircular ? current !== start && current !== null : current !== null);

  return visited;
}`,
      locations: {
        signature: { startLine: 1, endLine: 7, label: "Canonical function signature" },
        init_pointer: { startLine: 8, endLine: 8, label: "let current = start" },
        init_accumulator: { startLine: 9, endLine: 10, label: "Initialize result buffer" },
        visit_node: { startLine: 13, endLine: 13, label: "Lookup node by NodeId" },
        read_value: { startLine: 14, endLine: 14, label: "Read node.value" },
        update_aggregate: { startLine: 14, endLine: 14, label: "Record / update aggregate" },
        compare_target: { startLine: 14, endLine: 14, label: "Evaluate target match" },
        check_limit: { startLine: 15, endLine: 15, label: "Check visit limit before ref read" },
        read_ref: { startLine: 16, endLine: 16, label: "Read node.next / node.prev" },
        advance_pointer: { startLine: 16, endLine: 16, label: "Assign current = nextRef" },
        terminate: { startLine: 17, endLine: 17, label: "Linear null vs circular start guard" },
        return_result: { startLine: 19, endLine: 19, label: "Return visited result" },
      },
    },
    {
      language: "javascript",
      version: 1,
      executionSupport: "synchronized-reference",
      source: `// JavaScript uses object references; null marks the end of linear chains.
function traverseList(head, isCircular = false, limit = Infinity) {
  let current = head;
  const visited = [];
  if (current === null || limit === 0) return visited;

  do {
    visited.push(current.value);
    if (visited.length >= limit) break;
    current = current.next;
  } while (isCircular ? current !== head && current !== null : current !== null);

  return visited;
}`,
      locations: {
        signature: { startLine: 1, endLine: 2, label: "Function signature (JS object refs)" },
        init_pointer: { startLine: 3, endLine: 3, label: "let current = head" },
        init_accumulator: { startLine: 4, endLine: 5, label: "Initialize visited list & guard" },
        visit_node: { startLine: 8, endLine: 8, label: "Access current node" },
        read_value: { startLine: 8, endLine: 8, label: "Read current.value" },
        update_aggregate: { startLine: 8, endLine: 8, label: "Push value / aggregate" },
        compare_target: { startLine: 8, endLine: 8, label: "Compare node.value" },
        check_limit: { startLine: 9, endLine: 9, label: "Bounded stop guard" },
        read_ref: { startLine: 10, endLine: 10, label: "Follow current.next" },
        advance_pointer: { startLine: 10, endLine: 10, label: "Advance current pointer" },
        terminate: { startLine: 11, endLine: 11, label: "Loop condition" },
        return_result: { startLine: 13, endLine: 13, label: "Return result" },
      },
    },
    {
      language: "python",
      version: 1,
      executionSupport: "synchronized-reference",
      source: `# Python variables hold references to heap-allocated Node objects.
def traverse_linked_list(head, *, is_circular=False, limit=None):
    current = head
    visited = []
    if current is None or limit == 0:
        return visited

    while True:
        visited.append(current.value)
        if limit is not None and len(visited) >= limit:
            break
        current = current.next
        if current is None or (is_circular and current is head):
            break

    return visited`,
      locations: {
        signature: { startLine: 1, endLine: 2, label: "Python function definition" },
        init_pointer: { startLine: 3, endLine: 3, label: "current = head" },
        init_accumulator: { startLine: 4, endLine: 6, label: "Empty / k=0 guard" },
        visit_node: { startLine: 9, endLine: 9, label: "Visit current node" },
        read_value: { startLine: 9, endLine: 9, label: "Read current.value" },
        update_aggregate: { startLine: 9, endLine: 9, label: "Update aggregate" },
        compare_target: { startLine: 9, endLine: 9, label: "Compare target" },
        check_limit: { startLine: 10, endLine: 11, label: "Visit limit guard" },
        read_ref: { startLine: 12, endLine: 12, label: "Read current.next" },
        advance_pointer: { startLine: 12, endLine: 12, label: "Advance current" },
        terminate: { startLine: 13, endLine: 14, label: "Check None or return to head" },
        return_result: { startLine: 16, endLine: 16, label: "Return result" },
      },
    },
    {
      language: "c",
      version: 1,
      executionSupport: "synchronized-reference",
      source: `/* C nodes carry explicit struct pointers (next / prev); NULL ends linear chains. */
long long sum_list(const Node *head, int is_circular, int limit) {
    const Node *current = head;
    long long total = 0;
    int visited = 0;
    if (current == NULL || limit == 0) return 0;

    do {
        total += current->value;
        visited++;
        if (limit > 0 && visited >= limit) break;
        current = current->next;
    } while (is_circular ? (current != head && current != NULL) : (current != NULL));

    return total;
}`,
      locations: {
        signature: { startLine: 1, endLine: 2, label: "C traversal function" },
        init_pointer: { startLine: 3, endLine: 3, label: "const Node *current = head" },
        init_accumulator: { startLine: 4, endLine: 6, label: "Initialize accumulator & guard" },
        visit_node: { startLine: 9, endLine: 9, label: "Dereference current" },
        read_value: { startLine: 9, endLine: 9, label: "Read current->value" },
        update_aggregate: { startLine: 9, endLine: 10, label: "Update accumulator" },
        compare_target: { startLine: 9, endLine: 9, label: "Evaluate value" },
        check_limit: { startLine: 11, endLine: 11, label: "Visit limit guard" },
        read_ref: { startLine: 12, endLine: 12, label: "Read current->next" },
        advance_pointer: { startLine: 12, endLine: 12, label: "Advance pointer" },
        terminate: { startLine: 13, endLine: 13, label: "NULL or head cycle exit" },
        return_result: { startLine: 15, endLine: 15, label: "Return total" },
      },
    },
    {
      language: "cpp",
      version: 1,
      executionSupport: "synchronized-reference",
      source: `// C++ non-owning const Node* observes heap nodes without transferring ownership.
long long traverseSum(const Node* head, bool isCircular, int limit) {
    const Node* current = head;
    long long sum = 0;
    int visited = 0;
    if (current == nullptr || limit == 0) return 0;

    do {
        sum += current->value;
        ++visited;
        if (limit > 0 && visited >= limit) break;
        current = current->next;
    } while (isCircular ? (current != head && current != nullptr) : (current != nullptr));

    return sum;
}`,
      locations: {
        signature: { startLine: 1, endLine: 2, label: "C++ traversal signature" },
        init_pointer: { startLine: 3, endLine: 3, label: "const Node* current = head" },
        init_accumulator: { startLine: 4, endLine: 6, label: "Initialize sum & nullptr guard" },
        visit_node: { startLine: 9, endLine: 9, label: "Inspect *current" },
        read_value: { startLine: 9, endLine: 9, label: "Read current->value" },
        update_aggregate: { startLine: 9, endLine: 10, label: "Update sum" },
        compare_target: { startLine: 9, endLine: 9, label: "Compare target" },
        check_limit: { startLine: 11, endLine: 11, label: "Check visit limit" },
        read_ref: { startLine: 12, endLine: 12, label: "Read current->next" },
        advance_pointer: { startLine: 12, endLine: 12, label: "Advance current" },
        terminate: { startLine: 13, endLine: 13, label: "nullptr / head condition" },
        return_result: { startLine: 15, endLine: 15, label: "Return sum" },
      },
    },
    {
      language: "java",
      version: 1,
      executionSupport: "synchronized-reference",
      source: `// Java variables store object references to Node instances on the managed heap.
public static long traverseSum(Node head, boolean isCircular, int limit) {
    Node current = head;
    long sum = 0;
    int visited = 0;
    if (current == null || limit == 0) return 0L;

    do {
        sum += current.value;
        visited++;
        if (limit > 0 && visited >= limit) break;
        current = current.next;
    } while (isCircular ? (current != head && current != null) : (current != null));

    return sum;
}`,
      locations: {
        signature: { startLine: 1, endLine: 2, label: "Java method signature" },
        init_pointer: { startLine: 3, endLine: 3, label: "Node current = head" },
        init_accumulator: { startLine: 4, endLine: 6, label: "Initialize sum & guard" },
        visit_node: { startLine: 9, endLine: 9, label: "Inspect current reference" },
        read_value: { startLine: 9, endLine: 9, label: "Read current.value" },
        update_aggregate: { startLine: 9, endLine: 10, label: "Update sum" },
        compare_target: { startLine: 9, endLine: 9, label: "Compare target" },
        check_limit: { startLine: 11, endLine: 11, label: "Check bounded visit limit" },
        read_ref: { startLine: 12, endLine: 12, label: "Read current.next" },
        advance_pointer: { startLine: 12, endLine: 12, label: "Advance reference" },
        terminate: { startLine: 13, endLine: 13, label: "Loop condition" },
        return_result: { startLine: 15, endLine: 15, label: "Return sum" },
      },
    },
  ]

export function getLinkedListTraversalSourceCode(
  language: SupportedLanguage,
): SourceCodeDefinition | undefined {
  return LINKED_LIST_TRAVERSAL_SOURCE_CODE.find(
    (entry) => entry.language === language,
  )
}
