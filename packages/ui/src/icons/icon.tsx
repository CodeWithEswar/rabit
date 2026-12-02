import { HugeiconsIcon } from "@hugeicons/react"

import { iconRegistry, type IconName, type IconSize } from "./registry"

interface IconProps {
  name: IconName
  size?: IconSize
  strokeWidth?: number
  className?: string
  label?: string
}

export function Icon({
  name,
  size = 18,
  strokeWidth = 1.75,
  className,
  label,
}: IconProps) {
  return (
    <HugeiconsIcon
      icon={iconRegistry[name].glyph}
      size={size}
      strokeWidth={strokeWidth}
      className={className}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
    />
  )
}
