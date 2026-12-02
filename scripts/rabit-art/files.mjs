import { optimize } from "svgo"

export const publicDirectory = new URL(
  "../../apps/web/public/",
  import.meta.url,
)

export function assetFile(asset) {
  return new URL(asset.path.slice(1), publicDirectory)
}

export function optimizeSvg(svg, file) {
  return (
    optimize(svg, {
      path: file,
      multipass: true,
      floatPrecision: 3,
      plugins: [
        {
          name: "preset-default",
          params: {
            overrides: {
              inlineStyles: false,
              removeDesc: false,
            },
          },
        },
      ],
    }).data.trimEnd() + "\n"
  )
}
