import "server-only"

import { publicEnv } from "@/config/env"

const origin = new URL(publicEnv.NEXT_PUBLIC_APP_URL)
export const docsOrigin = ["localhost", "127.0.0.1", "[::1]"].includes(
  origin.hostname,
)
  ? undefined
  : origin.origin

const repo = process.env.NEXT_PUBLIC_DOCS_GITHUB_REPOSITORY?.trim().replace(
  /\/$/,
  "",
)
const branch = process.env.NEXT_PUBLIC_DOCS_GITHUB_BRANCH?.trim()
const issue = process.env.NEXT_PUBLIC_DOCS_ISSUES_URL?.trim()
export const repository =
  repo && /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+$/i.test(repo)
    ? repo
    : undefined

function secureUrl(value: string | undefined) {
  if (!value) return
  try {
    const url = new URL(value)
    if (url.protocol === "https:" && !url.username && !url.password)
      return url.href
  } catch {
    return undefined
  }
}

export function repositoryActions(path: string) {
  const report = secureUrl(issue)
  if (!repository || !branch) return { report }
  const file = ["apps", "web", "content", "docs", ...path.split("/")]
    .map(encodeURIComponent)
    .join("/")
  return {
    report,
    edit: repository + "/edit/" + encodeURIComponent(branch) + "/" + file,
    source: repository + "/blob/" + encodeURIComponent(branch) + "/" + file,
  }
}
