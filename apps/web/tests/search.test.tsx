// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { render } from "@testing-library/react"
import path from "node:path"
import { beforeEach, describe, expect, it } from "vitest"
import {
  buildDocsManifestFromDirectory,
  DocumentationService,
} from "@rabit/mcp-core"
import {
  expandTechnicalSynonyms,
  tokenizeTechnicalSearch,
} from "@rabit/mcp-core/search"
import { HighlightText } from "@/features/search/components/highlight-text"
import {
  deduplicateSearchItems,
  extractHighlightSegments,
  orchestrateSearch,
  parseSearchQuery,
  scoreSearchItem,
} from "@/features/search/engine"
import {
  clearRecentSearchHistory,
  clearSearchStorage,
  readSearchStorage,
  recordSearchHistoryEntry,
  togglePinnedCommand,
} from "@/features/search/storage"
import type { SearchItem, SearchProvider } from "@/features/search/types"

describe("Phase 14 Rabit Search & Command Center", () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it("parses command and domain prefixes while preserving technical symbols", () => {
    const cmd = parseSearchQuery("> dark mode", "all")
    expect(cmd.mode).toBe("commands")
    expect(cmd.isCommandPrefix).toBe(true)
    expect(cmd.text).toBe("dark mode")

    const mcp = parseSearchQuery("@mcp search_docs", "all")
    expect(mcp.mode).toBe("mcp")
    expect(mcp.isTagMention).toBe(true)
    expect(mcp.text).toBe("search_docs")

    const themes = parseSearchQuery("@themes Rabit White", "all")
    expect(themes.mode).toBe("themes")
    expect(themes.text).toBe("Rabit White")

    const cpp = parseSearchQuery("C++ O(n) HTTP/2 React.useEffect", "docs")
    expect(cpp.mode).toBe("docs")
    expect(cpp.tokens).toContain("c++")
    expect(cpp.tokens).toContain("o(n)")
    expect(cpp.tokens).toContain("http/2")
    expect(cpp.tokens).toContain("react.useeffect")
  })

  it("expands curated technical synonyms and ranks direct hits above synonyms", () => {
    const tokens = tokenizeTechnicalSearch("DSA")
    const synonyms = expandTechnicalSynonyms(tokens)
    expect(synonyms.phrases).toContain("data structures")
    expect(synonyms.phrases).toContain("algorithms")

    const parsed = parseSearchQuery("DSA", "docs")
    const exactItem: SearchItem = {
      id: "doc:dsa",
      kind: "doc",
      domain: "docs",
      title: "DSA Fundamentals",
      breadcrumb: "Docs / CS",
      category: "Documentation",
      icon: "book",
      score: 0,
    }
    const synonymItem: SearchItem = {
      id: "doc:algo",
      kind: "doc",
      domain: "docs",
      title: "Algorithms Overview",
      description: "Foundations of asymptotic complexity",
      breadcrumb: "Docs / CS",
      category: "Documentation",
      icon: "book",
      score: 0,
    }

    expect(scoreSearchItem(exactItem, parsed)).toBeGreaterThan(
      scoreSearchItem(synonymItem, parsed),
    )
  })

  it("searches real published Rabit documentation with heading deep links", () => {
    const manifest = buildDocsManifestFromDirectory(
      path.resolve(process.cwd(), "content/docs"),
      "http://localhost:3000",
    )
    const service = new DocumentationService(manifest)

    const result = service.searchDetailed({ query: "Mermaid" })
    expect(result.articles.length).toBeGreaterThan(0)
    expect(result.articles[0]!.article.slug).toContain("code-and-diagrams")
    expect(result.headings.some((h) => h.heading.anchor.length > 0)).toBe(true)
  })

  it("deduplicates duplicate hits across providers while keeping highest score", () => {
    const deduped = deduplicateSearchItems([
      {
        id: "dup-low",
        kind: "doc",
        domain: "docs",
        title: "Code and diagrams",
        href: "/docs/authoring/syntax/code-and-diagrams",
        breadcrumb: "Docs",
        category: "Documentation",
        icon: "book",
        score: 20,
      },
      {
        id: "dup-high",
        kind: "doc",
        domain: "docs",
        title: "Code and diagrams",
        href: "/docs/authoring/syntax/code-and-diagrams/",
        breadcrumb: "Docs / Authoring",
        category: "Documentation",
        icon: "book",
        score: 80,
      },
    ])
    expect(deduped).toHaveLength(1)
    expect(deduped[0]!.score).toBe(80)
  })

  it("renders query highlights via JSX text nodes without executing untrusted markup", () => {
    const payload = '<script>alert("xss")</script> Mermaid diagrams'
    const segments = extractHighlightSegments(payload, "script Mermaid")
    expect(segments.some((s) => s.match)).toBe(true)

    const { container } = render(
      <HighlightText text={payload} query="script Mermaid" />,
    )
    expect(container.querySelector("script")).toBeNull()
    expect(container.textContent).toContain('<script>alert("xss")</script>')
    expect(container.querySelectorAll("mark").length).toBeGreaterThan(0)
  })

  it("isolates storage by user scope and purges all search state on sign-out", () => {
    recordSearchHistoryEntry("alice", {
      query: "binary search",
      title: "Binary Search",
      href: "/docs/getting-started",
      mode: "docs",
    })
    togglePinnedCommand("alice", {
      id: "cmd:theme:change",
      title: "Change Theme",
      category: "Commands",
    })

    expect(readSearchStorage("bob").recent).toHaveLength(0)
    expect(readSearchStorage("bob").pinned).toHaveLength(0)
    expect(readSearchStorage("alice").recent).toHaveLength(1)
    expect(readSearchStorage("alice").pinned).toHaveLength(1)

    clearRecentSearchHistory("alice")
    expect(readSearchStorage("alice").recent).toHaveLength(0)
    expect(readSearchStorage("alice").pinned).toHaveLength(1)

    clearSearchStorage()
    expect(readSearchStorage("alice").pinned).toHaveLength(0)
  })

  it("isolates provider failures and respects AbortController cancellation", async () => {
    const okProvider: SearchProvider = {
      id: "local",
      domain: "commands",
      supportsMode: () => true,
      search: async () => [
        {
          id: "cmd:dark",
          kind: "command",
          domain: "commands",
          title: "Switch appearance to Dark",
          breadcrumb: "Appearance",
          category: "Commands",
          icon: "moon",
          score: 90,
        },
      ],
    }
    const failingProvider: SearchProvider = {
      id: "broken",
      domain: "docs",
      supportsMode: () => true,
      search: async () => {
        throw new Error("Network unavailable")
      },
    }

    const controller = new AbortController()
    const outcome = await orchestrateSearch({
      providers: [okProvider, failingProvider],
      parsed: parseSearchQuery("dark", "all"),
      signal: controller.signal,
      authenticated: false,
    })

    expect(outcome.items).toHaveLength(1)
    expect(outcome.items[0]!.id).toBe("cmd:dark")
    expect(
      outcome.diagnostics.find((d) => d.providerId === "broken")?.status,
    ).toBe("error")

    // Verify pre-aborted request produces aborted diagnostic cleanly
    const abortController = new AbortController()
    abortController.abort()
    const slowProvider: SearchProvider = {
      id: "slow",
      domain: "docs",
      supportsMode: () => true,
      search: async ({ signal }) => {
        if (signal.aborted) throw new DOMException("Aborted", "AbortError")
        return []
      },
    }
    const aborted = await orchestrateSearch({
      providers: [slowProvider],
      parsed: parseSearchQuery("test", "all"),
      signal: abortController.signal,
      authenticated: false,
    })
    expect(aborted.diagnostics[0]?.status).toBe("aborted")
  })
})
