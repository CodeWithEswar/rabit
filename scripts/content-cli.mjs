import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { createRequire } from "node:module"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { findTaxonomySubject } from "../packages/content/src/knowledge/taxonomy.ts"
import { discoverDocsCorpus } from "../packages/content/src/knowledge/node.ts"
import { buildDocsManifestFromDirectory } from "../packages/mcp-core/src/content-index.ts"

const require = createRequire(
  new URL("../packages/content/package.json", import.meta.url),
)
const ts = require("typescript")

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const docsDir = path.join(root, "apps/web/content/docs")
const templatesDir = path.join(root, "apps/web/content/templates")
const webGeneratedDir = path.join(root, "apps/web/.generated")
const mcpGeneratedDir = path.join(root, "apps/mcp/.generated")

const command = process.argv[2] ?? "validate"
const args = process.argv.slice(3)

function getFlag(name) {
  const idx = args.indexOf(`--${name}`)
  if (idx !== -1 && args[idx + 1]) return args[idx + 1]
  const pref = args.find((a) => a.startsWith(`--${name}=`))
  return pref ? pref.slice(name.length + 3) : undefined
}

async function runValidate(strictLinksOnly = false) {
  const corpus = discoverDocsCorpus(docsDir)
  console.log(
    `[rabit-content] Checked ${corpus.validation.checkedArticles} articles ` +
      `(${corpus.validation.publishedArticles} published, ${corpus.validation.draftOrHiddenArticles} draft/hidden) ` +
      `across ${corpus.subjects.length} active subjects.`,
  )
  console.log(
    `[rabit-content] Knowledge graph: ${corpus.graph.nodes.length} nodes, ${corpus.graph.edges.length} edges.`,
  )

  for (const warn of corpus.validation.warnings) {
    console.warn(`WARN [${warn.code}] (${warn.sourcePath}): ${warn.message}`)
  }
  for (const err of corpus.validation.errors) {
    console.error(`ERROR [${err.code}] (${err.sourcePath}): ${err.message}`)
  }

  if (strictLinksOnly && args.includes("--external")) {
    const extUrls = new Set()
    for (const art of corpus.publishedArticles) {
      for (const ref of art.references) {
        if (ref.url) extUrls.add(ref.url)
      }
      const urlRegex = /\((https?:\/\/[^)\s]+)\)/g
      let m
      while ((m = urlRegex.exec(art.bodyMarkdown)) !== null) {
        extUrls.add(m[1])
      }
    }
    const urls = [...extUrls]
    console.log(
      `[rabit-content] Checking ${urls.length} external reference URLs...`,
    )
    const queue = [...urls]
    const workers = Array.from(
      { length: Math.min(4, queue.length) },
      async () => {
        while (queue.length > 0) {
          const target = queue.shift()
          if (!target) continue
          try {
            const res = await fetch(target, {
              method: "HEAD",
              signal: AbortSignal.timeout(4000),
            })
            if (res.status === 404 || res.status === 410) {
              console.error(
                `ERROR [EXTERNAL_BROKEN] ${target} -> HTTP ${res.status}`,
              )
              process.exitCode = 1
            }
          } catch (err) {
            console.warn(
              `WARN [EXTERNAL_TRANSIENT] ${target}: ${err instanceof Error ? err.message : "timeout"}`,
            )
          }
        }
      },
    )
    await Promise.all(workers)
  }

  // Verify no duplicate <KnowledgeCheck id="..."> attributes across published MDX articles
  const seenKcIds = new Map()
  let hasExtraValidationError = false
  const kcIdRegex = /<KnowledgeCheck[^>]*\bid=["']([^"']+)["']/g
  for (const art of corpus.publishedArticles) {
    let kcMatch
    while ((kcMatch = kcIdRegex.exec(art.bodyMarkdown)) !== null) {
      const kcId = kcMatch[1]
      const prevPath = seenKcIds.get(kcId)
      if (prevPath) {
        console.error(
          `ERROR [DUPLICATE_KNOWLEDGE_CHECK_ID] (${art.filePath}): Duplicate KnowledgeCheck id "${kcId}" also defined in ${prevPath}`,
        )
        hasExtraValidationError = true
      } else {
        seenKcIds.set(kcId, art.filePath)
      }
    }
  }

  if (!corpus.validation.ok || hasExtraValidationError) {
    process.exit(1)
  }
}

function runBuildArtifacts() {
  const corpus = discoverDocsCorpus(docsDir)
  if (!corpus.validation.ok) {
    for (const err of corpus.validation.errors) {
      console.error(`ERROR [${err.code}] (${err.sourcePath}): ${err.message}`)
    }
    process.exit(1)
  }

  const appUrl =
    process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000"
  const mcpManifest = buildDocsManifestFromDirectory(docsDir, appUrl)

  mkdirSync(webGeneratedDir, { recursive: true })
  mkdirSync(mcpGeneratedDir, { recursive: true })

  const knowledgePayload = {
    generatedAt: corpus.generatedAt,
    sourceVersion: corpus.sourceVersion,
    subjects: corpus.subjects,
    articles: corpus.publishedArticles.map(
      ({ bodyMarkdown: _, codeExamples: _c, diagrams: _d, ...meta }) => meta,
    ),
    graph: corpus.graph,
  }

  writeFileSync(
    path.join(webGeneratedDir, "knowledge-manifest.json"),
    JSON.stringify(knowledgePayload, null, 2),
    "utf8",
  )
  writeFileSync(
    path.join(mcpGeneratedDir, "docs-manifest.json"),
    JSON.stringify(mcpManifest, null, 2),
    "utf8",
  )

  console.log(
    `[rabit-content] Built manifests (${corpus.subjects.length} subjects, ` +
      `${corpus.publishedArticles.length} published articles, ${corpus.graph.nodes.length} graph nodes).`,
  )
}

function runCheckExamples() {
  const corpus = discoverDocsCorpus(docsDir)
  let checked = 0
  let failures = 0

  for (const article of corpus.publishedArticles) {
    for (const ex of article.codeExamples) {
      const lang = ex.language.toLowerCase()
      if (
        lang === "ts" ||
        lang === "typescript" ||
        lang === "js" ||
        lang === "javascript"
      ) {
        checked += 1
        const kind =
          lang === "js" || lang === "javascript"
            ? ts.ScriptKind.JS
            : ts.ScriptKind.TS
        const res = ts.transpileModule(ex.code, {
          compilerOptions: {
            target: ts.ScriptTarget.ES2022,
            module: ts.ModuleKind.ESNext,
          },
          reportDiagnostics: true,
          fileName: ex.filename ?? `${ex.id}.ts`,
        })
        const syntaxErrors = (res.diagnostics ?? []).filter(
          (d) => d.category === ts.DiagnosticCategory.Error,
        )
        if (syntaxErrors.length > 0 && kind) {
          failures += 1
          for (const d of syntaxErrors) {
            console.error(
              `ERROR [EXAMPLE_SYNTAX] (${article.filePath} -> ${ex.id}): ${ts.flattenDiagnosticMessageText(d.messageText, "\n")}`,
            )
          }
        }
      } else if (lang === "json") {
        checked += 1
        try {
          JSON.parse(ex.code)
        } catch (err) {
          failures += 1
          console.error(
            `ERROR [EXAMPLE_JSON] (${article.filePath} -> ${ex.id}): ${err instanceof Error ? err.message : "Invalid JSON"}`,
          )
        }
      }
    }
  }

  console.log(
    `[rabit-content] Verified ${checked} code/JSON examples across published articles (${failures} errors).`,
  )
  if (failures > 0) process.exit(1)
}

function runNewArticle() {
  const subject = getFlag("subject")
  const chapter = getFlag("chapter")
  const slug = getFlag("slug")
  const titleArg = getFlag("title")

  if (!subject || !slug) {
    console.error(
      'Usage: pnpm content:new --subject <subject> [--chapter <chapter>] --slug <slug> [--title "..."]',
    )
    process.exit(1)
  }

  if (
    !/^[a-z0-9-]+$/.test(subject) ||
    !/^[a-z0-9-]+$/.test(slug) ||
    (chapter && !/^[a-z0-9-]+$/.test(chapter))
  ) {
    console.error(
      "Subject, chapter, and slug must contain only lowercase ASCII letters, numbers, and hyphens.",
    )
    process.exit(1)
  }

  const tax = findTaxonomySubject(subject)
  if (!tax) {
    console.error(
      `Unknown taxonomy subject "${subject}". Register it in csSubjectTaxonomy first.`,
    )
    process.exit(1)
  }

  const targetDir = chapter
    ? path.join(docsDir, subject, chapter)
    : path.join(docsDir, subject)
  const targetFile = path.join(targetDir, `${slug}.mdx`)

  if (existsSync(targetFile)) {
    console.error(`Refusing to overwrite existing article: ${targetFile}`)
    process.exit(1)
  }

  const templatePath = path.join(templatesDir, "article.mdx")
  const rawTemplate = readFileSync(templatePath, "utf8")
  const cleanTitle =
    titleArg ||
    slug
      .split("-")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ")
  const stableId = chapter
    ? `cs.${subject}.${chapter}.${slug}`
    : `cs.${subject}.${slug}`

  const rendered = rawTemplate
    .replace("cs.<subject>.<chapter>.<slug>", stableId)
    .replace("<Article Title>", cleanTitle)
    .replace('subject: "<subject>"', `subject: "${subject}"`)
    .replace(
      'chapter: "<chapter>"',
      chapter ? `chapter: "${chapter}"` : `chapter: "overview"`,
    )

  mkdirSync(targetDir, { recursive: true })
  writeFileSync(targetFile, rendered, "utf8")
  console.log(
    `[rabit-content] Created draft article at ${path.relative(root, targetFile)} (status: draft).`,
  )
}

switch (command) {
  case "validate":
    await runValidate(false)
    break
  case "check-links":
    await runValidate(true)
    break
  case "build":
  case "index":
  case "graph":
    runBuildArtifacts()
    break
  case "check-examples":
    runCheckExamples()
    break
  case "new":
    runNewArticle()
    break
  default:
    console.error(`Unknown content command: ${command}`)
    process.exit(1)
}
