const entries = {
  javascript: ["JavaScript", "js,cjs,mjs"],
  typescript: ["TypeScript", "ts,cts,mts"],
  jsx: ["JSX", "jsx"],
  tsx: ["TSX", "tsx"],
  python: ["Python", "py,pyw"],
  java: ["Java", "java"],
  c: ["C", "c,h"],
  cpp: ["C++", "cpp,c++,cc,cxx,hpp"],
  csharp: ["C#", "cs,c#"],
  go: ["Go", "go,golang"],
  rust: ["Rust", "rs"],
  kotlin: ["Kotlin", "kt,kts"],
  swift: ["Swift", "swift"],
  sql: ["SQL", "sql"],
  shellscript: ["Bash", "sh,bash,shell,zsh"],
  powershell: ["PowerShell", "ps1,psm1,pwsh,ps,psd1"],
  json: ["JSON", "json"],
  yaml: ["YAML", "yaml,yml"],
  toml: ["TOML", "toml"],
  html: ["HTML", "html,htm"],
  css: ["CSS", "css"],
  markdown: ["Markdown", "md,mdx,markdown"],
  docker: ["Dockerfile", "dockerfile,docker"],
  diff: ["Diff", "diff,patch"],
  xml: ["XML", "xml,svg"],
} as const

export type Grammar = keyof typeof entries
export const languages = Object.entries(entries).map(
  ([id, [name, aliases]]) => ({
    id: id as Grammar,
    name,
    aliases: aliases.split(","),
    extensions: aliases.split(",").filter((alias) => /^[a-z\d]+$/.test(alias)),
  }),
)
export function findLanguage(input?: string) {
  const term = input?.toLowerCase()
  return languages.find(
    (language) =>
      language.id === term || (term && language.aliases.includes(term)),
  )
}
