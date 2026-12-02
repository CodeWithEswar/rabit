import { cn } from "@rabit/ui/lib/utils"

import { AssetImage } from "@/components/illustrations/illustration-frame"
import type { IllustrationAppearance } from "@/components/illustrations"
import type { AssetNameIn } from "@/lib/assets"

export interface BrandImageProps {
  size?: "sm" | "md" | "lg"
  appearance?: IllustrationAppearance
  className?: string
  label?: string
  decorative?: boolean
}

export function BrandImage({
  name,
  size = "md",
  appearance,
  className,
  label = "Rabit",
  decorative,
}: BrandImageProps & { name: AssetNameIn<"brand"> }) {
  const accessibility = decorative
    ? ({ decorative: true } as const)
    : { alt: label }
  return (
    <span className={cn("rabit-brand-image", className)} data-size={size}>
      <AssetImage
        name={name}
        appearance={appearance}
        priority
        {...accessibility}
      />
    </span>
  )
}
