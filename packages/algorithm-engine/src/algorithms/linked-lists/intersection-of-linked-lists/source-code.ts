import type {
  SourceCodeDefinition,
  SourceCodeRange,
  SupportedLanguage,
} from "../../../core/contracts"

export const INTERSECTION_LOCATIONS = {
  init: "init",
  compare: "compare",
  stepA: "stepA",
  stepB: "stepB",
  done: "done",
} as const

function buildIntersectionLocations(): Record<string, SourceCodeRange> {
  return {
    init: { startLine: 2, endLine: 2 },
    compare: { startLine: 3, endLine: 3 },
    stepA: { startLine: 4, endLine: 4 },
    stepB: { startLine: 5, endLine: 5 },
    done: { startLine: 7, endLine: 7 },
  }
}

export const INTERSECTION_SOURCE_CODE: readonly SourceCodeDefinition[] = [
  {
    language: "pseudocode",
    version: 1,
    executionSupport: "canonical",
    locations: buildIntersectionLocations(),
    source: [
      "procedure FIND_INTERSECTION(headA, headB)",
      "  a <- headA; b <- headB",
      "  while a != b do",
      "    a <- (a == null) ? headB : a.next",
      "    b <- (b == null) ? headA : b.next",
      "  end while",
      "  return a",
      "end procedure",
    ].join("\n"),
  },
  {
    language: "typescript",
    version: 1,
    executionSupport: "canonical",
    locations: buildIntersectionLocations(),
    source: [
      "function getIntersectionNode(headA: Node | null, headB: Node | null): Node | null {",
      "  let a = headA, b = headB;",
      "  while (a !== b) {",
      "    a = a === null ? headB : a.next;",
      "    b = b === null ? headA : b.next;",
      "  }",
      "  return a;",
      "}",
    ].join("\n"),
  },
  {
    language: "javascript",
    version: 1,
    executionSupport: "synchronized-reference",
    locations: buildIntersectionLocations(),
    source: [
      "function getIntersectionNode(headA, headB) {",
      "  let a = headA, b = headB;",
      "  while (a !== b) {",
      "    a = a === null ? headB : a.next;",
      "    b = b === null ? headA : b.next;",
      "  }",
      "  return a;",
      "}",
    ].join("\n"),
  },
  {
    language: "python",
    version: 1,
    executionSupport: "synchronized-reference",
    locations: buildIntersectionLocations(),
    source: [
      "def get_intersection_node(head_a, head_b):",
      "    a, b = head_a, head_b",
      "    while a is not b:  # identity comparison, never value ==",
      "        a = head_b if a is None else a.next",
      "        b = head_a if b is None else b.next",
      "    return a",
    ].join("\n"),
  },
  {
    language: "c",
    version: 1,
    executionSupport: "synchronized-reference",
    locations: buildIntersectionLocations(),
    source: [
      "Node* getIntersectionNode(Node* headA, Node* headB) {",
      "    Node *a = headA, *b = headB;",
      "    while (a != b) {",
      "        a = (a == NULL) ? headB : a->next;",
      "        b = (b == NULL) ? headA : b->next;",
      "    }",
      "    return a;",
      "}",
    ].join("\n"),
  },
  {
    language: "cpp",
    version: 1,
    executionSupport: "synchronized-reference",
    locations: buildIntersectionLocations(),
    source: [
      "Node* getIntersectionNode(Node* headA, Node* headB) {",
      "    Node *a = headA, *b = headB;",
      "    while (a != b) {",
      "        a = (a == nullptr) ? headB : a->next;",
      "        b = (b == nullptr) ? headA : b->next;",
      "    }",
      "    return a;",
      "}",
    ].join("\n"),
  },
  {
    language: "java",
    version: 1,
    executionSupport: "synchronized-reference",
    locations: buildIntersectionLocations(),
    source: [
      "static Node getIntersectionNode(Node headA, Node headB) {",
      "    Node a = headA, b = headB;",
      "    while (a != b) {",
      "        a = (a == null) ? headB : a.next;",
      "        b = (b == null) ? headA : b.next;",
      "    }",
      "    return a;",
      "}",
    ].join("\n"),
  },
]

export function getIntersectionSourceCode(language: SupportedLanguage): string {
  return (
    INTERSECTION_SOURCE_CODE.find((item) => item.language === language)?.source ??
    INTERSECTION_SOURCE_CODE[0]!.source
  )
}
