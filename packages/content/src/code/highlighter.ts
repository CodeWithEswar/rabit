import { createHighlighterCore, type ThemeRegistration } from "shiki/core"
import { createJavaScriptRegexEngine } from "shiki/engine/javascript"
import { findLanguage, type Grammar } from "./languages.ts"
import { syntaxScopes } from "./syntax-scopes.ts"

const grammars = {
  javascript: () => import("@shikijs/langs/javascript"),
  typescript: () => import("@shikijs/langs/typescript"),
  jsx: () => import("@shikijs/langs/jsx"),
  tsx: () => import("@shikijs/langs/tsx"),
  python: () => import("@shikijs/langs/python"),
  java: () => import("@shikijs/langs/java"),
  c: () => import("@shikijs/langs/c"),
  cpp: () => import("@shikijs/langs/cpp"),
  csharp: () => import("@shikijs/langs/csharp"),
  go: () => import("@shikijs/langs/go"),
  rust: () => import("@shikijs/langs/rust"),
  kotlin: () => import("@shikijs/langs/kotlin"),
  swift: () => import("@shikijs/langs/swift"),
  sql: () => import("@shikijs/langs/sql"),
  shellscript: () => import("@shikijs/langs/shellscript"),
  powershell: () => import("@shikijs/langs/powershell"),
  json: () => import("@shikijs/langs/json"),
  yaml: () => import("@shikijs/langs/yaml"),
  toml: () => import("@shikijs/langs/toml"),
  html: () => import("@shikijs/langs/html"),
  css: () => import("@shikijs/langs/css"),
  markdown: () => import("@shikijs/langs/markdown"),
  docker: () => import("@shikijs/langs/docker"),
  diff: () => import("@shikijs/langs/diff"),
  xml: () => import("@shikijs/langs/xml"),
}

const scopes = [
  [["comment", "punctuation"], "#A1A1AA", "#52525B"],
  [["keyword", "storage"], "#C4B5FD", "#5B21B6"],
  [["string"], "#86EFAC", "#166534"],
  [["entity.name.function", "support.function"], "#93C5FD", "#1D4ED8"],
  [["entity.name.type", "support.type"], "#67E8F9", "#155E75"],
  [["constant.numeric"], "#FDBA74", "#9A3412"],
  [["constant", "variable.other.constant"], "#FCD34D", "#854D0E"],
  [["invalid", "markup.deleted"], "#FCA5A5", "#991B1B"],
  [["markup.inserted"], "#86EFAC", "#166534"],
] as const

function makeTheme(type: "dark" | "light"): ThemeRegistration {
  const dark = type === "dark"
  return {
    name: "rabit-solid-bevel-" + type,
    type,
    colors: {
      "editor.background": dark ? "#0E0E10" : "#E9E9EC",
      "editor.foreground": dark ? "#FAFAFA" : "#09090B",
    },
    tokenColors: scopes.map(([scope, darkColor, lightColor]) => ({
      scope: [...scope],
      settings: { foreground: dark ? darkColor : lightColor },
    })),
  }
}

const dark = makeTheme("dark")
const light = makeTheme("light")
const scopeColors = Object.entries(syntaxScopes).map(([key, scope], index) => ({
  key: key as keyof typeof syntaxScopes,
  scope: [...scope],
  color: "#" + (0x010002 + index * 3).toString(16).padStart(6, "0"),
}))
const semantic: ThemeRegistration = {
  name: "rabit-token-classifier",
  type: "dark",
  colors: { "editor.foreground": "#010000", "editor.background": "#000000" },
  tokenColors: scopeColors.map(({ scope, color }) => ({
    scope,
    settings: { foreground: color },
  })),
}
const scopeByColor = new Map(scopeColors.map(({ key, color }) => [color, key]))
let engine: ReturnType<typeof createHighlighterCore> | undefined
const loaded = new Map<Grammar, Promise<void>>()

export type Token = {
  text: string
  dark?: string
  light?: string
  semantic?: keyof typeof syntaxScopes
}
export type HighlightedCode = Token[][]

export async function highlightCode(
  code: string,
  language?: string,
): Promise<HighlightedCode | undefined> {
  const grammar = findLanguage(language)
  if (
    !grammar ||
    !code ||
    code.length > 18_000 ||
    code.split("\n").some((line) => line.length > 2_000)
  )
    return
  try {
    engine ??= createHighlighterCore({
      themes: [dark, light, semantic],
      langs: [],
      engine: createJavaScriptRegexEngine({ forgiving: true }),
    })
    const highlighter = await engine
    let loading = loaded.get(grammar.id)
    if (!loading) {
      loading = highlighter.loadLanguage(grammars[grammar.id])
      loaded.set(grammar.id, loading)
    }
    await loading
    const { tokens } = highlighter.codeToTokens(code, {
      lang: grammar.id,
      themes: {
        dark: dark.name as string,
        light: light.name as string,
        semantic: semantic.name as string,
      },
      defaultColor: false,
    })
    const hex = (value: unknown) =>
      typeof value === "string" && /^#[a-f\d]{6}$/i.test(value)
        ? value
        : undefined
    return tokens.map((line) =>
      line.map(({ content, htmlStyle }) => ({
        text: content,
        dark: hex(htmlStyle?.["--shiki-dark"]),
        light: hex(htmlStyle?.["--shiki-light"]),
        semantic: scopeByColor.get(
          hex(htmlStyle?.["--shiki-semantic"])?.toLowerCase() ?? "",
        ),
      })),
    )
  } catch {
    loaded.delete(grammar.id)
    return undefined
  }
}
