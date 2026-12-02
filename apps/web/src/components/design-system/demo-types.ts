import type { ButtonProps } from "@rabit/ui"

export interface DemoControls {
  variant: NonNullable<ButtonProps["variant"]>
  size: NonNullable<ButtonProps["size"]>
  loading: boolean
  disabled: boolean
}
export interface DemoProps {
  name: string
  controls: DemoControls
}
