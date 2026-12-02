# Rabit Search & Command Center

The **Rabit Command Center** provides a single keyboard-first interface across every Rabit surface (`/`, `/docs`, `/design-system`, `/settings/*`, and `/search`).

## Invocation

- **Keyboard:** `Ctrl + K` (Windows/Linux) or `⌘ + K` (macOS). Ignored during IME composition and inside non-search editable fields.
- **Header trigger:** Desktop search bar pill (`Search…`) or compact icon button (`44×44px` on touch devices).
- **Dedicated page:** [`/search`](/search) for bookmarkable, shareable full-page filtering (`?q=...&mode=...&subject=...`).

## Query Syntax & Modes

| Prefix / Tab         | Scope                   | Behavior                                                                                 |
| -------------------- | ----------------------- | ---------------------------------------------------------------------------------------- |
| `All` (default)      | Combined                | Searches documentation, design system, themes, MCP capabilities, and commands.           |
| `Docs` / `@docs`     | Published MDX & UI docs | Searches `/docs` articles, heading section deep links (`#anchor`), and `/design-system`. |
| `Commands` / `>`     | Actions & Navigation    | Filters global navigation, appearance toggles, utilities, and active route actions.      |
| `Themes` / `@themes` | Theme Studio            | Filters built-in Rabit presets and your saved personal themes.                           |
| `MCP` / `@mcp`       | MCP Server              | Searches active MCP tools, resources, prompts, setup guides, and Console pages.          |

Technical strings such as `C++`, `C#`, `O(n)`, `HTTP/2`, and dotted API identifiers are preserved during tokenization alongside curated CS synonym expansions (`DSA`, `BST`, `BFS`, `DFS`, `DP`, `OS`, `DBMS`).

## Contextual Commands & Extensions

Pages can register context-aware actions automatically via `useRegisterContextualCommands(groupId, items)`:

- **Documentation articles:** Copy canonical link, copy article Markdown, print article.
- **Theme Studio:** Toggle Library/JSON/Split Compare views, plus inline confirmation before discarding unsaved drafts when switching themes.
- **MCP Console:** Jump between Overview, Connections, Tools, Resources, Prompts, Activity, Permissions, and Setup guides.

To add a new async domain provider in a future phase, implement the `SearchProvider` interface in `apps/web/src/features/search/types.ts` and register it with `orchestrateSearch`. Only live implemented categories are surfaced as tabs in the UI.

## Privacy, Security & Diagnostics

- **No private data leakage:** `/api/search` indexes strictly published documentation, design system entries, and public MCP capability contracts. Personal saved themes and local search history never cross account boundaries and are purged on sign-out (`clearSearchStorage`).
- **XSS-safe highlights:** Matched snippets render solely through React text nodes and `<mark>` elements (`HighlightText`).
- **Developer diagnostics:** `/dev/search` exposes query AST parsing, synonym expansions, and degraded-state simulation in development builds (`notFound()` in production).
