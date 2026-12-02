import { pagination } from "@rabit/foundation/contracts"
import { z } from "zod"

export const catalogCategories = [
  "brand",
  "landing",
  "errors",
  "empty",
  "states",
] as const
export const catalogQuery = pagination.extend({
  category: z.enum(catalogCategories).optional(),
  sort: z.enum(["title", "category", "width"]).default("title"),
  direction: z.enum(["asc", "desc"]).default("asc"),
})

export const catalogResult = z.object({
  count: z.number().int().nonnegative(),
  assets: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      category: z.enum(catalogCategories),
      width: z.number().int().positive(),
      height: z.number().int().positive(),
      path: z.string().startsWith("/assets/rabit/"),
      description: z.string(),
    }),
  ),
})

export type CatalogAsset = z.infer<typeof catalogResult>["assets"][number]
