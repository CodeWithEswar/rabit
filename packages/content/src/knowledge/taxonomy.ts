import type {
  GlossaryConcept,
  KnowledgeDomainId,
  TaxonomySubject,
} from "./schemas.ts"

export const knowledgeDomains: Readonly<
  Record<
    KnowledgeDomainId,
    { id: KnowledgeDomainId; title: string; order: number }
  >
> = {
  "algorithms-and-ds": {
    id: "algorithms-and-ds",
    title: "Data Structures & Algorithms",
    order: 1,
  },
  systems: {
    id: "systems",
    title: "Systems & Databases",
    order: 2,
  },
  foundations: {
    id: "foundations",
    title: "CS & Math Foundations",
    order: 3,
  },
  programming: {
    id: "programming",
    title: "Programming & Paradigms",
    order: 4,
  },
  "software-and-web": {
    id: "software-and-web",
    title: "Software, Web & Cloud",
    order: 5,
  },
  "data-and-ai": {
    id: "data-and-ai",
    title: "AI & Machine Learning",
    order: 6,
  },
  theory: {
    id: "theory",
    title: "Theory of Computation",
    order: 7,
  },
  documentation: {
    id: "documentation",
    title: "Platform Guides",
    order: 8,
  },
}

/**
 * Extensible 24-subject computer science taxonomy plus core platform guides.
 * Subjects without published articles remain hidden from public navigation
 * until reviewed material is added.
 */
export const csSubjectTaxonomy: readonly TaxonomySubject[] = [
  {
    id: "getting-started",
    slug: "getting-started",
    title: "Getting started",
    description:
      "Orientation and reading workflows for exploring the Rabit Knowledge Library.",
    domain: "documentation",
    icon: "book",
    order: 1,
  },
  {
    id: "aptitude",
    slug: "aptitude",
    title: "Aptitude",
    description:
      "Quantitative aptitude, proportional motion models, and analytical problem solving.",
    domain: "foundations",
    icon: "brain",
    order: 25,
  },
  {
    id: "authoring",
    slug: "authoring",
    title: "Content authoring",
    description:
      "Authoring conventions, frontmatter metadata, diagrams, and math notation in Rabit.",
    domain: "documentation",
    icon: "code",
    order: 2,
  },
  {
    id: "data-structures",
    slug: "data-structures",
    title: "Data Structures",
    description:
      "Arrays, linked structures, stacks, queues, hashing, trees, and graph representations.",
    domain: "algorithms-and-ds",
    icon: "folder",
    order: 3,
    prerequisiteSubjects: ["programming-fundamentals"],
  },
  {
    id: "algorithms",
    slug: "algorithms",
    title: "Algorithms",
    description:
      "Asymptotic analysis, searching, sorting, recursion, divide-and-conquer, and dynamic programming.",
    domain: "algorithms-and-ds",
    icon: "sort",
    order: 4,
    prerequisiteSubjects: ["data-structures"],
  },
  {
    id: "cs-fundamentals",
    slug: "cs-fundamentals",
    title: "Computer Science Fundamentals",
    description:
      "Computation models, Boolean logic, binary representations, and abstraction.",
    domain: "foundations",
    icon: "terminal",
    order: 5,
  },
  {
    id: "programming-fundamentals",
    slug: "programming-fundamentals",
    title: "Programming Fundamentals",
    description:
      "Variables, types, functions, control flow, memory scope, and debugging.",
    domain: "programming",
    icon: "code",
    order: 6,
  },
  {
    id: "programming-languages",
    slug: "programming-languages",
    title: "Programming Languages",
    description:
      "C, C++, Java, Python, JavaScript, TypeScript, Rust, and Go semantics.",
    domain: "programming",
    icon: "terminal",
    order: 7,
  },
  {
    id: "object-oriented-programming",
    slug: "object-oriented-programming",
    title: "Object-Oriented Programming",
    description:
      "Encapsulation, interfaces, composition, inheritance, and polymorphism.",
    domain: "programming",
    icon: "code",
    order: 8,
  },
  {
    id: "functional-programming",
    slug: "functional-programming",
    title: "Functional Programming",
    description:
      "Pure functions, immutability, higher-order composition, and type safety.",
    domain: "programming",
    icon: "code",
    order: 9,
  },
  {
    id: "discrete-mathematics",
    slug: "discrete-mathematics",
    title: "Discrete Mathematics",
    description:
      "Sets, relations, combinatorics, recurrences, logic, and graph theory.",
    domain: "foundations",
    icon: "brain",
    order: 10,
  },
  {
    id: "engineering-mathematics",
    slug: "engineering-mathematics",
    title: "Engineering Mathematics",
    description:
      "Linear algebra, calculus, probability distributions, and optimization.",
    domain: "foundations",
    icon: "brain",
    order: 11,
  },
  {
    id: "computer-architecture",
    slug: "computer-architecture",
    title: "Computer Architecture",
    description:
      "CPU instruction pipelines, caches, virtual memory, and ISA design.",
    domain: "systems",
    icon: "terminal",
    order: 12,
  },
  {
    id: "operating-systems",
    slug: "operating-systems",
    title: "Operating Systems",
    description:
      "Processes, threads, scheduling, synchronization, deadlocks, and file systems.",
    domain: "systems",
    icon: "settings",
    order: 13,
  },
  {
    id: "computer-networks",
    slug: "computer-networks",
    title: "Computer Networks",
    description:
      "Layered protocols, TCP/IP, DNS, HTTP/2, routing, and congestion control.",
    domain: "systems",
    icon: "terminal",
    order: 14,
  },
  {
    id: "database-management-systems",
    slug: "database-management-systems",
    title: "Database Management Systems",
    description:
      "Relational algebra, SQL, B+ tree indexing, query planning, and ACID transactions.",
    domain: "systems",
    icon: "folder",
    order: 15,
  },
  {
    id: "distributed-systems",
    slug: "distributed-systems",
    title: "Distributed Systems",
    description:
      "Logical clocks, consensus protocols, replication, partitioning, and consistency.",
    domain: "systems",
    icon: "terminal",
    order: 16,
  },
  {
    id: "system-design",
    slug: "system-design",
    title: "System Design",
    description:
      "Scalability trade-offs, caching strategies, load balancing, and rate limiting.",
    domain: "software-and-web",
    icon: "settings",
    order: 17,
  },
  {
    id: "software-engineering",
    slug: "software-engineering",
    title: "Software Engineering",
    description:
      "Modular architecture, automated testing, refactoring, and reliability practices.",
    domain: "software-and-web",
    icon: "task",
    order: 18,
  },
  {
    id: "web-development",
    slug: "web-development",
    title: "Web Development",
    description:
      "Browsers, rendering pipelines, APIs, state synchronization, and web security.",
    domain: "software-and-web",
    icon: "code",
    order: 19,
  },
  {
    id: "mobile-development",
    slug: "mobile-development",
    title: "Mobile Development",
    description:
      "Native Android/iOS lifecycles, responsive layout, and cross-platform engines.",
    domain: "software-and-web",
    icon: "code",
    order: 20,
  },
  {
    id: "cloud-computing",
    slug: "cloud-computing",
    title: "Cloud Computing",
    description:
      "Compute primitives, containers, storage models, and cluster orchestration.",
    domain: "software-and-web",
    icon: "folder",
    order: 21,
  },
  {
    id: "devops",
    slug: "devops",
    title: "DevOps",
    description:
      "Continuous integration, reproducible builds, observability, and automation.",
    domain: "software-and-web",
    icon: "settings",
    order: 22,
  },
  {
    id: "cybersecurity",
    slug: "cybersecurity",
    title: "Cybersecurity",
    description:
      "Authentication protocols, applied cryptography, least privilege, and AppSec.",
    domain: "systems",
    icon: "shield",
    order: 23,
  },
  {
    id: "artificial-intelligence",
    slug: "artificial-intelligence",
    title: "Artificial Intelligence",
    description:
      "State-space search, heuristic planning, constraint satisfaction, and agents.",
    domain: "data-and-ai",
    icon: "brain",
    order: 24,
  },
  {
    id: "machine-learning",
    slug: "machine-learning",
    title: "Machine Learning",
    description:
      "Supervised generalization, optimization, evaluation metrics, and neural architectures.",
    domain: "data-and-ai",
    icon: "brain",
    order: 25,
  },
  {
    id: "theory-of-computation",
    slug: "theory-of-computation",
    title: "Theory of Computation",
    description:
      "Finite automata, context-free grammars, Turing machines, and decidability.",
    domain: "theory",
    icon: "terminal",
    order: 26,
  },
] as const

const subjectBySlugMap = new Map(
  csSubjectTaxonomy.map((subject) => [subject.slug, subject]),
)

export function findTaxonomySubject(slug: string): TaxonomySubject | undefined {
  return subjectBySlugMap.get(slug)
}

/**
 * Shared technical glossary and terminology distinction registry.
 */
export const conceptGlossary: readonly GlossaryConcept[] = [
  {
    id: "time-complexity",
    term: "Time Complexity",
    definition:
      "A mathematical description of how the number of elementary operations grows relative to input size n.",
    example: "Binary search runs in O(log n) comparisons on a sorted array.",
    aliases: ["asymptotic time", "runtime growth"],
    articleId: "cs.algorithms.complexity.asymptotic-notation",
  },
  {
    id: "auxiliary-space",
    term: "Auxiliary Space",
    definition:
      "Extra working memory allocated by an algorithm beyond the input itself, including call-stack frames.",
    distinction:
      "Distinct from total space complexity, which counts both the input buffer and auxiliary allocations.",
    articleId: "cs.algorithms.complexity.asymptotic-notation",
  },
  {
    id: "search-invariant",
    term: "Loop Invariant",
    definition:
      "A boolean condition that holds before the first iteration, after every iteration, and implies correctness upon termination.",
    example:
      "If the target exists in the array, it always lies within [left, right].",
    articleId: "cs.algorithms.searching.binary-search",
  },
  {
    id: "lifo",
    term: "LIFO (Last-In, First-Out)",
    definition:
      "An ordering discipline where the most recently inserted element is the next element removed.",
    articleId: "cs.data-structures.stacks.introduction",
  },
  {
    id: "stack-memory-vs-stack-ds",
    term: "Call Stack vs. Stack Data Structure",
    definition:
      "A stack is an abstract LIFO container; the call stack is the OS/runtime execution segment using that LIFO discipline for activation frames.",
    distinction:
      "Abstract stacks can be array-backed or linked-list-backed anywhere in memory.",
    articleId: "cs.data-structures.stacks.introduction",
  },
  {
    id: "adjacency-list",
    term: "Adjacency List",
    definition:
      "A graph representation mapping each vertex v to the collection of vertices reachable by a single edge from v.",
    example: "Uses O(|V| + |E|) memory cleanly for sparse graphs.",
    articleId: "cs.data-structures.graphs.introduction",
  },
  {
    id: "idempotency",
    term: "Idempotency",
    definition:
      "The property where applying an operation multiple times produces the same final state as applying it once.",
  },
  {
    id: "deadlock",
    term: "Deadlock",
    definition:
      "A stalled concurrency state in which two or more tasks wait indefinitely for resources held by one another.",
  },
  {
    id: "normalization",
    term: "Normalization",
    definition:
      "Structuring relational database schemas to eliminate update anomalies and redundant functional dependencies.",
  },
  {
    id: "concurrency-vs-parallelism",
    term: "Concurrency vs. Parallelism",
    definition:
      "Concurrency is structuring computation to manage multiple overlapping tasks; parallelism is executing independent computations simultaneously across physical hardware cores.",
  },
  {
    id: "authentication-vs-authorization",
    term: "Authentication vs. Authorization",
    definition:
      "Authentication verifies who an actor is; authorization determines which actions and resources that verified actor may access.",
  },
  {
    id: "process-vs-thread",
    term: "Process vs. Thread",
    definition:
      "A process owns an isolated virtual address space and OS resources, whereas threads share a process address space while keeping separate execution stacks and registers.",
  },
]

const glossaryMap = new Map(conceptGlossary.map((c) => [c.id, c]))

export function findGlossaryConcept(id: string): GlossaryConcept | undefined {
  return glossaryMap.get(id)
}
