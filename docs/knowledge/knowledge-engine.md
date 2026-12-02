# Rabit Knowledge Engine (Phase 15)

The **Rabit Knowledge Engine** turns repository MDX documents under `apps/web/content/docs/` into a validated, graph-connected computer science knowledge platform shared across the web interface, Search & Command Center, sitemap, and `@rabit/mcp-core` Model Context Protocol server.

## 1. Content Hierarchy & Naming Conventions

```text
apps/web/content/docs/
├── meta.json                             # Ordered list of published root subjects
├── getting-started/                      # Platform onboarding guides
├── authoring/                            # MDX / Shiki / Mermaid authoring reference
├── data-structures/                      # Subject folder (kebab-case)
│   ├── meta.json                         # Folder metadata ("pagesIndex": "index", "pages": [...])
│   ├── index.mdx                         # Subject overview article (cs.data-structures.overview)
│   ├── arrays/introduction.mdx           # Concept article (cs.data-structures.arrays.introduction)
│   ├── stacks/introduction.mdx
│   ├── trees/introduction.mdx
│   └── graphs/introduction.mdx
└── algorithms/
    ├── meta.json
    ├── index.mdx                         # cs.algorithms.overview
    ├── complexity/asymptotic-notation.mdx
    ├── searching/
    │   ├── linear-search.mdx
    │   └── binary-search.mdx
    ├── sorting/fundamentals.mdx
    └── dynamic-programming/memoization.mdx  # status: "draft" (excluded from web, search, sitemap, MCP)
```

Authoring templates live outside `content/docs` under `apps/web/content/templates/article.mdx`.

## 2. Frontmatter Schema & Stable Content IDs

Validated by `articleFrontmatterSchema` (`@rabit/content/knowledge`) and wired into Fumadocs (`apps/web/source.config.ts`):

- **`id`** _(optional for legacy guides, required on CS concepts)_: Lowercase dot-separated identifier (`cs.<subject>.<chapter>.<concept>`), e.g. `cs.algorithms.searching.binary-search`. Routes (`/docs/...`) remain stable even if internal metadata evolves, while prerequisite references target stable `id`s or `/docs/...` URLs.
- **`title`** & **`description`**: Required editorial headline and concise summary.
- **`status`**: Lifecycle state — `"draft"`, `"in_review"`, `"published"`, or `"archived"`. **Only `"published"` articles** (or legacy articles omitting `status`) are exposed in web routes, navigation trees, Search Command Center, `/sitemap.xml`, generated manifests, and MCP endpoints. Visiting a draft route returns HTTP 404.
- **`subject` / `chapter`**: Kebab-case taxonomy slug mapped against `csSubjectTaxonomy` (24 CS domains plus platform documentation).
- **`difficulty`**: Normalized to `Beginner`, `Intermediate`, or `Advanced`.
- **`tags` / `prerequisites` / `related` / `objectives`**: Array fields driving DAG prerequisite edges, conceptual progression links (`Recommended next`), and structured learning objectives.
- **`complexity`**: Structured bounds (`{ best, average, worst, space, notes? }`) surfaced in article metadata and via the `get_complexity` MCP tool.
- **`references`**: Structured citations (`title`, `author`, `organization`, optional `http(s)` `url`).

## 3. Reusable Educational Components

Registered cleanly in `@rabit/content/mdx`:

- `ComplexityTable`, `StaticTechnicalTable`, `TechnicalTable`, `ComparisonTable`
- `CodeGroup` (multi-language tabbed blocks respecting user code language preference), `CodeBlock`, `DiffBlock`, `Terminal`, `FileTree`
- `Mermaid` (static diagram synthesis with zoom/pan/grid/source/export controls), `MathBlock` / inline KaTeX
- `WorkedExample`, `CommonMistakes`, `UseCases`, `KnowledgeCheck`
- `GlossaryTerm` (interactive popover powered by `conceptGlossary` supporting keyboard Escape and screen readers)
- `References` (accessible structured citation list rejecting unsafe URL schemes)

## 4. Validation Pipeline, Graph Invariants & CLI Commands

All checks live in `@rabit/content/knowledge` / `@rabit/content/knowledge-node` and `scripts/content-cli.mjs`:

| Command                                                         | Purpose                                                                                                                                                                                       |
| :-------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm content:validate`                                         | Parses all MDX files against Zod schemas, validates DAG prerequisites (detecting cycles, missing targets, duplicate IDs, published-to-draft dependencies, and broken internal links/anchors). |
| `pnpm content:check-links`                                      | Verifies internal route & heading anchors (add `--external` to check external HTTP reference URLs).                                                                                           |
| `pnpm content:check-examples`                                   | Transpiles TypeScript/JavaScript examples via the TypeScript compiler and validates JSON snippets inside code fences and `<CodeGroup>` props.                                                 |
| `pnpm content:build`                                            | Generates `apps/web/.generated/knowledge-manifest.json` and `apps/mcp/.generated/docs-manifest.json` containing published articles and knowledge graph nodes/edges.                           |
| `pnpm content:index` / `pnpm content:graph`                     | Rebuilds search index and prerequisite graph artifacts.                                                                                                                                       |
| `pnpm content:new -- --subject <s> --chapter <c> --slug <slug>` | Scaffolds a new draft article from `apps/web/content/templates/article.mdx`.                                                                                                                  |

## 5. Search, Knowledge Library UI & MCP Integration

- **Knowledge Library (`/docs`)**: Solid Bevel hero with integrated `NavigationSearch`, real published subject counts (never inflating counts with empty taxonomy stubs), interactive domain tabs, and an expandable curriculum roadmap showing upcoming CS subjects.
- **Article View (`DocsArticle`)**: Displays reading time estimates (`min read (est.)`), difficulty & complexity metadata, learning objectives, interactive `<GlossaryTerm>` definitions, and `<KnowledgeConnections>` showing verified prerequisites and conceptual next steps.
- **MCP Core (`@rabit/mcp-core`)**: Exposes published concepts cleanly through `search_docs`, `get_article`, `get_prerequisites`, `get_complexity`, and `rabit://concepts/{conceptId}` while strictly rejecting `draft`/`in_review`/`archived` items.
- **Dev Playground (`/design-system/playgrounds/content` in dev)**: Includes a **Knowledge Engine** diagnostics tab reporting live corpus counts, draft isolation state, validation errors/warnings, and node/edge metrics.

## 6. Known Editorial Scope & Limitations

- Only published articles with complete technical review (`data-structures`, `algorithms`, and platform guides) appear in live navigation counts; planned subjects remain collapsed inside the roadmap until authored.
- No fake review dates or fabricated author attributions are generated when metadata is omitted.
- Full-corpus cross-example TypeScript checking runs compilation syntax diagnostics per snippet without bundling third-party npm packages.
