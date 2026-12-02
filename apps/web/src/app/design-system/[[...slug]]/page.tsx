import {
  DesignReference,
  designMetadata,
} from "@/components/design-system/reference"
import { designSource } from "@/lib/design-system/source"

type Props = { params: Promise<{ slug?: string[] }> }

export const dynamicParams = false

export function generateStaticParams() {
  return designSource.generateParams()
}
export async function generateMetadata({ params }: Props) {
  return designMetadata((await params).slug)
}

export default async function Page({ params }: Props) {
  return <DesignReference slug={(await params).slug} />
}
