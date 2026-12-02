# Rabit content authoring

The [content playground](http://localhost:3000/design-system/playgrounds/content) has an editable Markdown draft and a read-only MDX showcase. Split view, the keyboard-operable panel divider, preview fullscreen, theme, and reading-width controls are available in development. The draft is stored in this browser. Use Reset example to restore the binary search sample or download the draft as Markdown.

## Choose the content entry point

- Use `MarkdownRenderer` from `@rabit/content/markdown` for externally authored content. Pass an optional distinct `idPrefix` when showing multiple documents on one screen. Up to 40,000 characters are rendered.
- Compile repository MDX with the Fumadocs `docs` collection in `apps/web/source.config.ts`. Mount the compiled body with `components={mdxComponents}` from `@rabit/content/mdx` inside `ContentArticle` from `@rabit/content`. Fumadocs supplies frontmatter and the article table of contents.
- Import `@rabit/content/styles.css` and `katex/dist/katex.min.css` once in the consuming route or layout. Styles inherit the shared Obsidian tokens.

## Markdown syntax

Use headings, GFM tables, task lists, nested lists, footnotes, blockquotes, and inline code. Headings have stable fragment anchors. The `:::note`, `:::tip`, `:::important`, `:::warning`, `:::danger`, `:::success`, and `:::remember` directives produce callouts. For definitions, put each term on its own line, add a definition prefixed with `: `, leave a blank line between pairs, and enclose the group in `:::definitions`.

Use `$x^2$` for inline math and a separate `$$` block for display math. KaTeX emits accessible MathML. Use `Sup`, `Sub`, or `MathBlock` for explicit trusted MDX composition.

## Code

Use a fenced block with a registered language. The viewer keeps the source intact for copying and downloads. The code gutter counts original lines when text wraps. Expand a long block inline or open it in a fullscreen dialog.

````md
```typescript filename="binary-search.ts" start=8 {8,10-12} added=9 removed=10 focus=11 numbers wrap=false collapsed
const midpoint = low + Math.floor((high - low) / 2)
```
````

- `filename` or `title` takes a simple filename. Unsafe filenames fall back to generated names.
- `start` sets the first displayed line. Highlight, `added`, `removed`, and `focus` ranges refer to displayed line numbers.
- `numbers`, `wrap`, and `collapsed` accept `true` and `false`. An omitted value uses the reader’s defaults.
- Use `CodeGroup examples={[{language, filename, code}, …]}` to group languages. Tabs copy and export the active source. Use `sync={false}` to isolate the group's language choice.
- Use `Terminal` with `shell="bash"` or `shell="powershell"`. The `code` prop is complete terminal text. Optional `commands` lists the commands to copy without prompts or output.
- Language IDs and aliases are in `packages/content/src/code/languages.ts`. Unknown languages use plain text.

The paired Shiki themes live in `packages/content/src/code/highlighter.ts`. Trusted fences highlight through the Fumadocs build. The live renderer loads the required grammar on demand and bounds the input used for highlighting.

## Diagrams

Use a `mermaid` fence or the trusted `Mermaid` component with a `source`, meaningful `title`, and a short `description`. Flowchart, sequence, class, ER, state, architecture, Git graph, Gantt, journey, mind map, timeline, pie, and block are available to repository authors. Editable Markdown supports the first five. Use source view, export SVG or PNG, or open fullscreen. Toggle Pan for pointer and pinch gestures. The canvas also pans with the arrow keys.

Diagram configuration directives, callbacks, embedded HTML, links, and external resources are disabled. Mermaid uses strict mode with HTML labels disabled and resource limits. Restricted diagrams render in an opaque-origin sandboxed frame at the app’s `/content-runtime/diagram` route. Its CSP blocks external resources. The engine sanitizes the SVG before display and exports that sanitized output. Descriptions and surrounding text should carry any essential information conveyed by an image.

## Tables

Plain GFM tables remain semantic and scroll independently. Use `StaticTechnicalTable` for authored headers, multiline cells, captions and sticky options. For in-memory data, pass `columns` and `rows` to `TechnicalTable`. Set `interactive` for filtering, sorting, visibility, fullscreen, and exports. A column with `sort="number"` compares numeric values. Use an explicit comparator for specialized ordering when called from a client component. `ComplexityTable` preserves the displayed mathematical notation without imposing a generic ranking.

CSV exports guard spreadsheet formula prefixes and quote every cell. Exports reflect the filtered rows and visible columns.

## Registry

- Content and pedagogy include `Callout`, `Note`, `Tip`, `Warning`, `Danger`, `Important`, `Remember`, `Accordion`, `AccordionGroup`, `Steps`, `Step`, `Tabs`, `Tab`, `Definition`, `KeyTakeaway`, `Summary`, `Example`, `Details`, `Quote`, `Footnote`, `Sup`, and `Sub`.
- Developer blocks include `CodeBlock`, `CodeGroup`, `Terminal`, `FileTree`, `Mermaid`, `ComplexityTable`, `TechnicalTable`, `StaticTechnicalTable`, `MathBlock`, `APIEndpoint`, `ParameterTable`, `ResponseExample`, and `DiffBlock`.
- Media includes `Figure`, `Caption`, `ImageZoom`, `ImageComparison`, and `VideoEmbed`. Video embeds accept a YouTube or Vimeo ID and load after the reader acts.
- Learning includes `ConceptCard`, `Prerequisites`, `LearningObjectives`, `PracticeQuestion`, `RevealAnswer`, `KnowledgeCheck`, `RelatedTopics`, and `FurtherReading`. A knowledge check validates the current response locally.

## Extending the engine

Add reusable rendering logic to `packages/content` and put Next.js/Fumadocs configuration in the app. Use shared UI controls for menus, selects, dialogs, and copy feedback. Keep data and code labels as text. Add trusted React blocks to the MDX registry and exercise changes in the development showcase.

Raw HTML is disabled for editable Markdown. The Markdown pipeline is parsed with react-markdown, restricted by a rehype schema, and passes URLs through an allowlist. Only local Rabit illustration URLs are loaded as images in editable Markdown. KaTeX runs after sanitization with trust disabled. Repository MDX is source code and belongs in reviewed repository changes.
