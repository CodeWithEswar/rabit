import { indexedDbTable } from "@rabit/foundation/storage"
import { fontAssets } from "./font-assets"

type Category = "sans" | "mono" | "serif"
type Face = { url: () => string; weight: string; style: string }
export type FontAsset = {
  id: string
  name: string
  category: Category
  variable: boolean
  weights: readonly number[]
  italic: boolean
  ligatures: boolean
  license: string
  faces: readonly Face[]
}

export type FontDefinition = Omit<FontAsset, "faces" | "license"> & {
  license?: string
  source: "bundled" | "local" | "uploaded"
  family: string
  fallback: string
}

const fallback = {
  sans: "system-ui, sans-serif",
  mono: "ui-monospace, monospace",
  serif: "ui-serif, Georgia, serif",
}

const baseFonts: readonly FontDefinition[] = [
  {
    id: "geist-sans",
    name: "Geist Sans",
    category: "sans",
    family: "var(--font-geist-sans)",
    fallback: fallback.sans,
    source: "bundled",
    weights: [100, 900],
    variable: true,
    italic: false,
    ligatures: false,
    license: "OFL-1.1",
  },
  {
    id: "geist-mono",
    name: "Geist Mono",
    category: "mono",
    family: "var(--font-geist-mono)",
    fallback: fallback.mono,
    source: "bundled",
    weights: [100, 900],
    variable: true,
    italic: false,
    ligatures: false,
    license: "OFL-1.1",
  },
  ...(["sans", "mono", "serif"] as const).map((category) => ({
    id: "system-" + category,
    name: {
      sans: "System UI",
      mono: "System Monospace",
      serif: "System Serif",
    }[category],
    category,
    family: fallback[category],
    fallback: fallback[category],
    source: "local" as const,
    weights: [400, 500, 600, 700],
    variable: false,
    italic: true,
    ligatures: false,
  })),
]

const bundled = fontAssets.map((font) => ({
  ...font,
  source: "bundled" as const,
  family: '"Rabit ' + font.id + '"',
  fallback: fallback[font.category],
}))

export const fonts: readonly FontDefinition[] = [...baseFonts, ...bundled]
const assetsById = new Map(fontAssets.map((asset) => [asset.id, asset]))
const fontsById = new Map(fonts.map((font) => [font.id, font]))

export const pairings = [
  ["Rabit default", "geist-sans", "geist-sans", "geist-mono"],
  ["Developer focus", "inter", "inter", "jetbrains-mono"],
  ["Technical editorial", "ibm-plex-sans", "source-serif-4", "ibm-plex-mono"],
  ["Modern engineering", "manrope", "source-sans-3", "fira-code"],
  ["Deep reading", "inter", "literata", "source-code-pro"],
  ["Minimal system", "system-sans", "system-sans", "system-mono"],
] as const

export function fontById(id: string) {
  return fontsById.get(id)
}

export function fontStack(font: FontDefinition) {
  return font.source === "local"
    ? font.family
    : font.family + ", " + font.fallback
}

export function supportedWeight(font: FontDefinition, weight: number) {
  if (font.variable)
    return Math.max(font.weights[0]!, Math.min(font.weights.at(-1)!, weight))
  return font.weights.reduce((best, candidate) =>
    Math.abs(candidate - weight) < Math.abs(best - weight) ? candidate : best,
  )
}

export type UploadedFont = {
  id: string
  name: string
  category: Category
  bytes: ArrayBuffer
}

const fontTransaction = indexedDbTable({
  name: "rabit-fonts",
  version: 1,
  table: "fonts",
  keyPath: "id",
})

export const listUploadedFonts = () =>
  fontTransaction<UploadedFont[]>("readonly", (store) => store.getAll())
const readUploadedFont = (id: string) =>
  fontTransaction<UploadedFont | undefined>("readonly", (store) =>
    store.get(id),
  )

export function uploadedDefinition(font: UploadedFont): FontDefinition {
  return {
    id: font.id,
    name: font.name,
    category: font.category,
    family: '"Rabit ' + font.id + '"',
    fallback: fallback[font.category],
    source: "uploaded",
    weights: [400],
    variable: false,
    italic: false,
    ligatures: false,
  }
}

export function validateFontSignature(bytes: ArrayBuffer) {
  if (bytes.byteLength < 24 || bytes.byteLength > 4 * 1024 * 1024) return false
  const view = new DataView(bytes)
  const sig = view.getUint32(0)
  if (sig === 0x774f4632 || sig === 0x774f4646)
    return (
      view.getUint32(8) === bytes.byteLength &&
      view.getUint16(12) > 0 &&
      view.getUint16(12) <= 128 &&
      view.getUint32(16) <= 16 * 1024 * 1024
    )
  if (sig !== 0x00010000 && sig !== 0x4f54544f) return false
  const tables = view.getUint16(4)
  if (!tables || tables > 128 || 12 + tables * 16 > bytes.byteLength)
    return false
  for (let index = 0; index < tables; index++) {
    const offset = 12 + index * 16
    if (
      view.getUint32(offset + 8) + view.getUint32(offset + 12) >
      bytes.byteLength
    )
      return false
  }
  return true
}

const loaded = new Map<string, Promise<FontDefinition>>()
const registered = new Map<string, FontFace[]>()

export async function loadThemeFont(
  id: string,
  weight = 400,
): Promise<FontDefinition> {
  const definition = fontsById.get(id)
  const asset = assetsById.get(id)
  if (definition && !asset) return definition
  const fontWeight = definition ? supportedWeight(definition, weight) : 400
  const key = id + "/" + (definition?.variable ? "variable" : fontWeight)
  let loading = loaded.get(key)
  if (!loading) {
    loading = (async () => {
      if (definition && asset) {
        let faces = registered.get(id)
        if (!faces) {
          faces = asset.faces.map(
            ({ url, weight, style }) =>
              new FontFace(
                definition.family.replaceAll('"', ""),
                'url("' + url() + '") format("woff2")',
                { weight, style, display: "swap" },
              ),
          )
          faces.forEach((face) => document.fonts.add(face))
          registered.set(id, faces)
        }
        const match = faces.find(
          (face) =>
            face.style === "normal" &&
            (definition.variable || Number(face.weight) === fontWeight),
        )
        if (!match) throw new Error("This font weight is unavailable.")
        await match.load()
        return definition
      }
      const font = await readUploadedFont(id)
      if (!font || !validateFontSignature(font.bytes))
        throw new Error("The uploaded font is unavailable on this device.")
      const custom = uploadedDefinition(font)
      const face = await new FontFace(
        custom.family.replaceAll('"', ""),
        font.bytes,
      ).load()
      document.fonts.add(face)
      registered.set(id, [face])
      return custom
    })().catch((error) => {
      loaded.delete(key)
      throw error
    })
    loaded.set(key, loading)
  }
  const resolved = await loading
  if (resolved.source === "uploaded")
    return uploadedDefinition((await readUploadedFont(id))!)
  return resolved
}

export async function uploadFont(
  file: File,
  category: Category,
  permitted: boolean,
) {
  if (!permitted)
    throw new Error("Confirm that you have permission to use this font.")
  if (file.size > 4 * 1024 * 1024) throw new Error("Fonts must be under 4 MB.")
  const bytes = await file.arrayBuffer()
  if (!validateFontSignature(bytes))
    throw new Error("Choose a valid WOFF2, WOFF, TTF or OTF font.")
  const digest = await crypto.subtle.digest("SHA-256", bytes)
  const id =
    "font-" +
    Array.from(new Uint8Array(digest).slice(0, 16), (byte) =>
      byte.toString(16).padStart(2, "0"),
    ).join("")
  if (await readUploadedFont(id))
    throw new Error("This font is already in your library.")
  if ((await listUploadedFonts()).length >= 20)
    throw new Error("The local font library can hold 20 uploaded fonts.")
  const name =
    Array.from(file.name.replace(/\.[^.]+$/, ""))
      .filter(isNameCharacter)
      .join("")
      .slice(0, 56) || "Uploaded font"
  const font = { id, name, category, bytes }
  const face = await new FontFace("Rabit " + id, bytes).load()
  await fontTransaction("readwrite", (store) => store.add(font))
  document.fonts.add(face)
  registered.set(id, [face])
  loaded.set(id + "/400", Promise.resolve(uploadedDefinition(font)))
  return font
}

export async function renameUploadedFont(id: string, value: string) {
  const font = await readUploadedFont(id)
  const name = value.trim()
  if (
    !font ||
    !name ||
    name.length > 56 ||
    !Array.from(name).every(isNameCharacter)
  )
    throw new Error("Enter a valid font name.")
  await fontTransaction("readwrite", (store) => store.put({ ...font, name }))
}

function isNameCharacter(value: string) {
  return value.charCodeAt(0) >= 32 && value !== "<" && value !== ">"
}

export async function removeUploadedFont(id: string) {
  await fontTransaction("readwrite", (store) => store.delete(id))
  registered.get(id)?.forEach((face) => document.fonts.delete(face))
  registered.delete(id)
  loaded.delete(id + "/400")
}
