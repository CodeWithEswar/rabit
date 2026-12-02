import { BrandImage, type BrandImageProps } from "./brand-image"

export function RabitLogo(props: BrandImageProps) {
  const name = props.appearance ? (`logo-${props.appearance}` as const) : "logo"
  return <BrandImage name={name} {...props} />
}
