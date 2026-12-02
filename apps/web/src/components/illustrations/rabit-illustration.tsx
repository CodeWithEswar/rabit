import { getRabitAsset } from "@/lib/assets"

import { AssetImage, IllustrationFrame } from "./illustration-frame"
import type { RabitIllustrationProps } from "./illustration-types"

export function RabitIllustration({
  name,
  size = "md",
  className,
  animate,
  ...imageProps
}: RabitIllustrationProps) {
  const animation = animate ? getRabitAsset(name).animation : null

  return (
    <IllustrationFrame className={className} size={size} animation={animation}>
      <AssetImage name={name} {...imageProps} />
    </IllustrationFrame>
  )
}
