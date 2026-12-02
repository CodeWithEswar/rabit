import Link from "next/link"

import { BrandImage, type BrandImageProps } from "./brand-image"
import { RabitLogo } from "./rabit-logo"
import { RabitWordmark } from "./rabit-wordmark"

interface RabitBrandProps extends BrandImageProps {
  mode?: "combined" | "symbol" | "wordmark"
  home?: boolean
}

export function RabitBrand({
  mode = "combined",
  home,
  className,
  label,
  ...props
}: RabitBrandProps) {
  const componentProps = {
    ...props,
    className: home ? undefined : className,
    label,
    decorative: home || props.decorative,
  }
  const lockup = props.appearance
    ? (`brand-lockup-${props.appearance}` as const)
    : "brand-lockup"
  const art = {
    symbol: <RabitLogo {...componentProps} />,
    wordmark: <RabitWordmark {...componentProps} />,
    combined: <BrandImage name={lockup} {...componentProps} />,
  }[mode]

  return home ? (
    <Link href="/" className={className} aria-label={label ?? "Rabit home"}>
      {art}
    </Link>
  ) : (
    art
  )
}
