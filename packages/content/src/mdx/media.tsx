"use client"

import { Button, FullscreenContainer, Label, Slider } from "@rabit/ui"
import { useId, useState, type ReactNode } from "react"

function mediaUrl(src: string) {
  return /^(?:https:\/\/[^\s\\]+|\/(?!\/)[^\s\\]+)$/i.test(src)
    ? src
    : undefined
}

export function Caption({ children }: { children: ReactNode }) {
  return <figcaption>{children}</figcaption>
}
export function Figure({
  src,
  alt,
  caption,
  width,
  height,
}: {
  src: string
  alt: string
  caption?: ReactNode
  width?: number
  height?: number
}) {
  const safe = mediaUrl(src)
  if (!safe) return null
  return (
    <figure className="rc-figure">
      <img
        src={safe}
        alt={alt}
        width={width}
        height={height}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
      />
      {caption && <Caption>{caption}</Caption>}
    </figure>
  )
}
export function ImageZoom({
  src,
  alt,
  caption,
}: {
  src: string
  alt: string
  caption?: ReactNode
}) {
  return (
    <div className="rc-image-zoom">
      <Figure src={src} alt={alt} caption={caption} />
      {mediaUrl(src) && (
        <FullscreenContainer
          title={alt || "Image"}
          trigger={
            <Button size="sm" variant="outline">
              Expand image
            </Button>
          }
        >
          <Figure src={src} alt={alt} caption={caption} />
        </FullscreenContainer>
      )}
    </div>
  )
}
export function ImageComparison({
  before,
  after,
  beforeLabel = "Before",
  afterLabel = "After",
}: {
  before: string
  after: string
  beforeLabel?: string
  afterLabel?: string
}) {
  const [position, setPosition] = useState(50)
  const id = useId()
  const first = mediaUrl(before)
  const second = mediaUrl(after)
  if (!first || !second) return null
  return (
    <figure className="rc-comparison">
      <div>
        <img
          src={first}
          alt={beforeLabel}
          loading="lazy"
          referrerPolicy="no-referrer"
        />
        <img
          src={second}
          alt={afterLabel}
          loading="lazy"
          referrerPolicy="no-referrer"
          style={{ clipPath: "inset(0 0 0 " + position + "%)" }}
        />
      </div>
      <figcaption id={id}>
        {beforeLabel} / {afterLabel}
      </figcaption>
      <Label htmlFor={id + "-slider"} className="sr-only">
        Image comparison
      </Label>
      <Slider
        id={id + "-slider"}
        label="Image comparison"
        value={[position]}
        onValueChange={(values) => setPosition(values[0] ?? 50)}
      />
    </figure>
  )
}

export function VideoEmbed({
  provider,
  id,
  title,
}: {
  provider: "youtube" | "vimeo"
  id: string
  title: string
}) {
  const [load, setLoad] = useState(false)
  const src =
    provider === "youtube" && /^[A-Za-z0-9_-]{11}$/.test(id)
      ? "https://www.youtube-nocookie.com/embed/" + id
      : provider === "vimeo" && /^\d{1,12}$/.test(id)
        ? "https://player.vimeo.com/video/" + id
        : undefined
  if (!src) return null
  return (
    <figure className="rc-video">
      {load ? (
        <iframe
          title={title}
          src={src}
          referrerPolicy="no-referrer"
          allow="fullscreen; encrypted-media; picture-in-picture"
          allowFullScreen
          loading="lazy"
          sandbox="allow-scripts allow-same-origin allow-presentation"
        />
      ) : (
        <Button size="sm" variant="outline" onClick={() => setLoad(true)}>
          Load video
        </Button>
      )}
      <Caption>{title}</Caption>
    </figure>
  )
}
