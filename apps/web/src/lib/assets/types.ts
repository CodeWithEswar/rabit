export type AssetCategory = "brand" | "landing" | "errors" | "empty" | "states"
export type AssetTheme = "adaptive" | "fixed" | "light" | "dark"
export type AssetAnimation =
  "hop" | "entrance" | "peek" | "celebrate" | "welcome"

export interface RabitAsset<
  Category extends AssetCategory = AssetCategory,
  Id extends string = string,
> {
  readonly id: Id
  readonly category: Category
  readonly path: `/assets/rabit/${Category}/${Id}.svg`
  readonly width: number
  readonly height: number
  readonly title: string
  readonly alt: string
  readonly description: string
  readonly theme: AssetTheme
  readonly animation: AssetAnimation | null
}
