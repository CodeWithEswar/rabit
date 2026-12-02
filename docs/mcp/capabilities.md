# Capabilities Reference

## Registered Tools (Active at Runtime)

Only capabilities backed by implemented data and services are registered:

### Documentation (`docs:read`, `public`, `readOnlyHint: true`)

- `search_docs`: Orama search with subject/tag filtering, excerpts, cursor pagination.
- `get_article`: Bounded article/section Markdown retrieval with path-traversal protection and untrusted-content marker.
- `list_subjects`: Published documentation subjects and article counts.
- `list_chapters`: Hierarchical chapter entries for a subject.
- `get_code_examples`: Original code snippets extracted from fenced blocks and `<CodeGroup />`.
- `get_related_topics`: Validated `related` article references.
- `get_diagram`: Stored Mermaid diagram definitions without script execution.
- `get_article_metadata`: Frontmatter metadata, tags, headings, counts, and canonical URL.

### Account & Theme Read Tools (`authenticated`)

_(Active when `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SECRET_KEY` are configured)_

- `get_profile` (`profile:read`): Authenticated user's own profile and `avatarPublicId`.
- `list_themes` (`themes:read`): User's own saved cloud Theme Studio presets.
- `get_active_theme` (`themes:read`): Active cloud Theme Studio settings and font keys.

## Registered Resources & Prompts

- **Resources**: `rabit://docs/index`, `rabit://subjects/{subject}`, `rabit://docs/{subject}/{article}`, plus authenticated `rabit://user/profile` and `rabit://themes/active` (omitted/unreadable when unauthenticated).
- **Prompts**: `explain_concept`, `teach_algorithm`, `compare_algorithms`, `prepare_interview`, `teach_system_design`.

Planned tools across Learning, Workspace, Practice, Community, Theme mutations, `get_prerequisites`, and `get_complexity` remain disabled inside `plannedCapabilitiesManifest` until their domain services ship.
