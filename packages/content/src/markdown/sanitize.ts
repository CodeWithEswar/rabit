import { defaultUrlTransform } from "react-markdown"
import { defaultSchema } from "rehype-sanitize"

export const schema: typeof defaultSchema = {
  ...defaultSchema,
  // Identifiers are produced by the GFM and heading plugins. Raw HTML never enters this tree.
  clobber: [],
  attributes: {
    ...defaultSchema.attributes,
    div: [
      ["className", "rc-directive"],
      [
        "dataTone",
        "note",
        "tip",
        "important",
        "warning",
        "danger",
        "success",
        "remember",
        "information",
      ],
    ],
    code: [
      ["className", /^language-[\w+#-]+$/, "math-inline", "math-display"],
      "dataFenceMeta",
    ],
  },
  protocols: { href: ["http", "https", "mailto"], src: [] },
}

export function safeContentUrl(url: string, key: string) {
  const value = url.trim()
  // ASCII controls can disrupt browser and sanitizer protocol parsing.
  // eslint-disable-next-line no-control-regex
  if (!value || /[\u0000-\u001f\u007f\\]/.test(value) || value.startsWith("//"))
    return ""
  if (key === "src") {
    if (
      !/^\/assets\/rabit\/(?:[a-z\d][a-z\d-]*\/)*[a-z\d][a-z\d.-]*\.svg$/i.test(
        value,
      )
    )
      return ""
    return value
  }
  const scheme = /^([a-z][a-z\d+.-]*):/i.exec(value)?.[1]?.toLowerCase()
  if (scheme && !["http", "https", "mailto"].includes(scheme)) return ""
  return defaultUrlTransform(value)
}
