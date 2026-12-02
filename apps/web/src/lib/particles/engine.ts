import { particleFragment, particleVertex } from "./shaders"
import {
  approach,
  desktopParticleCount,
  mobileParticleCount,
  mobileWidth,
  pointerPosition,
  reduceParticleCount,
  storyProgress,
  stride,
} from "./shapes"

export type ParticleOptions = {
  progress?: number
  replay?: number
  reduced?: boolean
  pointer?: boolean
  depth?: number
  yaw?: number
  pitch?: number
  vortex?: number
  adaptive?: boolean
}

export type ParticleReadout = {
  progress: number
  chapter: number
  active: number
  frameMs: number
  ready: boolean
  titleFormed: boolean
}

type RGB = [number, number, number]
const darkInk: RGB = [9 / 255, 9 / 255, 11 / 255]
const lightInk: RGB = [1, 1, 1]

function mix(from: RGB, to: RGB, amount: number): RGB {
  return [
    from[0] + (to[0] - from[0]) * amount,
    from[1] + (to[1] - from[1]) * amount,
    from[2] + (to[2] - from[2]) * amount,
  ]
}

function readHex(value: string, backdrop: RGB): RGB | undefined {
  if (!/^#[\da-f]{6}(?:[\da-f]{2})?$/i.test(value)) return
  const hex = Number.parseInt(value.slice(1, 7), 16)
  const color: RGB = [
    (hex >> 16) / 255,
    ((hex >> 8) & 255) / 255,
    (hex & 255) / 255,
  ]
  return value.length === 9
    ? mix(backdrop, color, Number.parseInt(value.slice(7), 16) / 255)
    : color
}

const attributes = [
  ["aTitle", 3],
  ["aDiscovery", 3],
  ["aVortex", 3],
  ["aMascot", 3],
  ["aSeed", 4],
] as const
const uniformNames = [
  "uProgress",
  "uOpening",
  "uTime",
  "uAspect",
  "uDpr",
  "uSizeLimit",
  "uPointerStrength",
  "uDepth",
  "uVortex",
  "uLight",
  "uPrimary",
  "uSecondary",
  "uHighlight",
  "uHighlightWeight",
  "uBrightness",
  "uOpacity",
  "uGlow",
  "uCamera",
  "uPointer",
] as const

function linkProgram(gl: WebGLRenderingContext) {
  const program = gl.createProgram()
  if (!program) throw new Error("WebGL program allocation failed")
  const shaders: WebGLShader[] = []
  try {
    for (const [type, source] of [
      [gl.VERTEX_SHADER, particleVertex],
      [gl.FRAGMENT_SHADER, particleFragment],
    ] as const) {
      const shader = gl.createShader(type)
      if (!shader) throw new Error("WebGL shader allocation failed")
      shaders.push(shader)
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
        throw new Error(
          gl.getShaderInfoLog(shader) || "Particle shader compilation failed",
        )
      gl.attachShader(program, shader)
    }
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS))
      throw new Error(
        gl.getProgramInfoLog(program) || "Particle program linking failed",
      )
    return program
  } catch (error) {
    gl.deleteProgram(program)
    throw error
  } finally {
    for (const shader of shaders) gl.deleteShader(shader)
  }
}

function allocate(gl: WebGLRenderingContext, data: Float32Array) {
  const program = linkProgram(gl)
  const buffer = gl.createBuffer()
  if (!buffer) {
    gl.deleteProgram(program)
    throw new Error("Particle buffer allocation failed")
  }
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW)
  let offset = 0
  for (const [name, size] of attributes) {
    const index = gl.getAttribLocation(program, name)
    if (index >= 0) {
      gl.enableVertexAttribArray(index)
      gl.vertexAttribPointer(
        index,
        size,
        gl.FLOAT,
        false,
        stride * 4,
        offset * 4,
      )
    }
    offset += size
  }
  const uniforms = Object.fromEntries(
    uniformNames.map((name) => [name, gl.getUniformLocation(program, name)]),
  ) as Record<(typeof uniformNames)[number], WebGLUniformLocation | null>
  const limit = Number(gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE)[1])
  gl.enable(gl.BLEND)
  gl.blendFunc(gl.ONE, gl.ONE)
  gl.disable(gl.DEPTH_TEST)
  gl.depthMask(false)
  gl.uniform1f(uniforms.uSizeLimit, Math.min(12, limit))
  return { program, buffer, uniforms }
}

export function createParticleEngine(
  canvas: HTMLCanvasElement,
  data: Float32Array,
  {
    story,
    onFrame,
    onError,
  }: {
    story?: HTMLElement
    onFrame: (sample: ParticleReadout) => void
    onError: (error?: unknown) => void
  },
) {
  const gl = canvas.getContext("webgl", {
    alpha: false,
    depth: false,
    antialias: false,
    stencil: false,
    premultipliedAlpha: false,
    powerPreference: "high-performance",
  })
  if (!gl) throw new Error("WebGL is unavailable")
  let resources: ReturnType<typeof allocate> | undefined = allocate(gl, data)
  let options: ParticleOptions = {}
  const media = window.matchMedia("(prefers-reduced-motion: reduce)")
  const root =
    canvas.closest<HTMLElement>("[data-theme-scope]") ??
    document.documentElement
  const stops: number[] = []
  const sections = story
    ? Array.from(story.querySelectorAll<HTMLElement>("[data-particle-chapter]"))
    : []
  let frame = 0
  let active = 0
  let capacity = 0
  let slowFrames = 0
  let smoothedFrame = 0
  let previousTime = 0
  let time = 0
  let started = 0
  let previousOpening = 0
  let openingComplete = false
  let nextProgress = 0
  let progress = 0
  let viewpoint: DOMRect
  let dpr = 1
  let inView = false
  let drawable = false
  let disposed = false
  let yaw = 0
  let pitch = 0
  let usePointer = false
  let strength = 0
  let pointerX = 0
  let pointerY = 0
  let targetX = 0
  let targetY = 0
  let paletteDirty = true
  let pointerIntensity = 1
  let motionDisabled = false
  let intersection: IntersectionObserver | undefined
  let observedInset = -1

  function updatePalette() {
    if (!gl || !resources) return
    const { uniforms } = resources
    const lightTheme = root.dataset.theme === "light"
    const style = getComputedStyle(canvas)
    const prop = (key: string) => style.getPropertyValue(key).trim()
    const base = lightTheme ? lightInk : darkInk
    const canvasColor = readHex(prop("--background"), base) ?? base
    const background =
      readHex(prop("--studio-particle-background"), canvasColor) ?? canvasColor
    const light =
      background[0] * 0.2126 + background[1] * 0.7152 + background[2] * 0.0722 >
      0.54
    const defaultInk = light ? darkInk : lightInk
    const foreground =
      lightTheme === light
        ? (readHex(prop("--foreground"), background) ?? defaultInk)
        : defaultInk
    const accent = readHex(prop("--primary"), background) ?? foreground
    const color = (key: string, fallback: RGB): RGB => {
      const target =
        readHex(prop("--studio-particle-" + key), background) ?? fallback
      // The shader brightens a dark canvas and darkens a light one.
      const contribution = (channel: 0 | 1 | 2) =>
        Math.max(0, (target[channel] - background[channel]) * (light ? -1 : 1))
      return [contribution(0), contribution(1), contribution(2)]
    }
    const scalar = (key: string, fallback: number) => {
      const value = prop("--studio-particle-" + key)
      return value ? Number(value) : fallback
    }
    gl.clearColor(...background, 1)
    gl.blendEquation(light ? gl.FUNC_REVERSE_SUBTRACT : gl.FUNC_ADD)
    gl.uniform1f(uniforms.uLight, light ? 1 : 0)
    gl.uniform3f(
      uniforms.uPrimary,
      ...color("primary", mix(foreground, accent, 0.38)),
    )
    gl.uniform3f(
      uniforms.uSecondary,
      ...color("secondary", mix(foreground, accent, 0.82)),
    )
    gl.uniform3f(uniforms.uHighlight, ...color("highlight", foreground))
    gl.uniform1f(
      uniforms.uHighlightWeight,
      prop("--studio-particle-highlight") ? 1 : 0.35,
    )
    gl.uniform1f(uniforms.uBrightness, scalar("brightness", 1))
    gl.uniform1f(uniforms.uOpacity, scalar("opacity", 1))
    gl.uniform1f(uniforms.uGlow, scalar("glow", 0.5))
    pointerIntensity = scalar("pointer", 1)
    motionDisabled =
      root.hasAttribute("data-studio-motion") ||
      prop("--studio-particles-motion") === "0"
    paletteDirty = false
  }

  function schedule() {
    if (
      !frame &&
      resources &&
      !disposed &&
      drawable &&
      inView &&
      !document.hidden
    )
      frame = window.requestAnimationFrame(render)
  }

  function stop() {
    window.cancelAnimationFrame(frame)
    frame = 0
    previousTime = 0
  }

  function measure() {
    viewpoint = canvas.getBoundingClientRect()
    drawable = viewpoint.width > 0 && viewpoint.height > 0
    if (!drawable) return
    dpr = Math.min(window.devicePixelRatio || 1, 2)
    const width = Math.max(1, Math.round(viewpoint.width * dpr))
    const height = Math.max(1, Math.round(viewpoint.height * dpr))
    if (canvas.width !== width) canvas.width = width
    if (canvas.height !== height) canvas.height = height
    const budget = Math.min(
      data.length / stride,
      viewpoint.width < mobileWidth
        ? mobileParticleCount
        : desktopParticleCount,
    )
    if (budget !== capacity) {
      capacity = budget
      active = budget
      slowFrames = 0
    }
    const inset =
      Number.parseFloat(
        getComputedStyle(canvas).getPropertyValue("--cinema-inset"),
      ) || 0
    if (observedInset !== inset) {
      observedInset = inset
      intersection?.disconnect()
      inView = false
      stop()
      const threshold = 0.001
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (intersection !== observer) return
          inView = (entry?.intersectionRatio ?? 0) >= threshold
          if (inView) schedule()
          else stop()
        },
        { threshold, rootMargin: `${-inset}px 0px 0px` },
      )
      intersection = observer
      observer.observe(story ?? canvas)
    }
    if (sections.length) {
      for (const [index, section] of sections.entries()) {
        stops[index] =
          section.getBoundingClientRect().top + window.scrollY - inset
      }
    }
    scroll()
  }

  function scroll() {
    if (sections.length > 1) nextProgress = storyProgress(window.scrollY, stops)
    schedule()
  }

  function render(now: number) {
    frame = 0
    if (!gl || !resources || disposed || !inView || document.hidden) return
    const { uniforms } = resources
    if (paletteDirty) updatePalette()
    const reduced = media.matches || motionDisabled || options.reduced === true
    const rawFrame = previousTime ? now - previousTime : 0
    const delta = Math.min(rawFrame || 17, 100) / 1000
    previousTime = now
    started ||= now
    time += reduced ? 0 : delta
    if (rawFrame > 0 && !reduced) {
      smoothedFrame = smoothedFrame
        ? approach(smoothedFrame, rawFrame, Math.min(delta, 0.1), 3)
        : rawFrame
      slowFrames = rawFrame > 30 ? slowFrames + 1 : 0
      if (options.adaptive !== false && slowFrames >= 24) {
        active = reduceParticleCount(active, capacity)
        slowFrames = 0
      }
    }
    const target = options.progress ?? nextProgress
    progress = reduced ? Math.round(target) : approach(progress, target, delta)
    if (Math.abs(progress - target) < 0.0004 && !reduced) progress = target
    const introTarget =
      reduced || openingComplete || target > 0.025
        ? 1
        : Math.min(1, (now - started) / 2600)
    const opening = reduced
      ? 1
      : Math.max(
          previousOpening,
          target > 0.025
            ? approach(previousOpening, introTarget, delta, 8)
            : introTarget,
        )
    previousOpening = opening
    openingComplete ||= opening >= 0.995
    const interactive = !reduced && options.pointer !== false && usePointer
    const sway = reduced ? 0 : Math.sin(time * 0.23) * 0.035
    strength = reduced ? 0 : approach(strength, interactive ? 1 : 0, delta, 7.2)
    pointerX = approach(pointerX, targetX, delta, 9)
    pointerY = approach(pointerY, targetY, delta, 9)
    yaw = approach(
      yaw,
      (options.yaw ?? 0) + (interactive ? 0.3 * targetX : 0) + sway,
      delta,
      5.3,
    )
    pitch = approach(
      pitch,
      (options.pitch ?? 0) + (interactive ? 0.16 * targetY : 0),
      delta,
      5.3,
    )
    if (reduced) {
      yaw = options.yaw ?? 0
      pitch = options.pitch ?? 0
    }

    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.uniform1f(uniforms.uProgress, progress)
    gl.uniform1f(uniforms.uOpening, opening)
    gl.uniform1f(uniforms.uTime, reduced ? 0 : time)
    gl.uniform1f(uniforms.uAspect, canvas.width / canvas.height)
    gl.uniform1f(uniforms.uDpr, dpr)
    gl.uniform1f(uniforms.uPointerStrength, strength * pointerIntensity)
    gl.uniform1f(uniforms.uDepth, options.depth ?? 1)
    gl.uniform1f(uniforms.uVortex, options.vortex ?? 1)
    gl.uniform2f(uniforms.uCamera, yaw, pitch)
    gl.uniform2f(uniforms.uPointer, pointerX, pointerY)
    gl.drawArrays(gl.POINTS, 0, active)
    onFrame({
      progress,
      chapter: Math.round(target),
      active,
      frameMs: smoothedFrame,
      ready: true,
      titleFormed: openingComplete || opening >= 0.995,
    })
    if (!reduced) schedule()
  }

  function onPointer(event: PointerEvent) {
    if (
      !inView ||
      event.pointerType === "touch" ||
      !viewpoint ||
      (options.reduced ?? media.matches) ||
      options.pointer === false
    )
      return
    // The sticky stage has a fixed origin while active. Recheck the bounds at sequence edges.
    const bounds =
      viewpoint.top === 0 && story ? canvas.getBoundingClientRect() : viewpoint
    usePointer =
      event.clientX >= bounds.left &&
      event.clientX <= bounds.right &&
      event.clientY >= bounds.top &&
      event.clientY <= bounds.bottom
    if (usePointer) {
      const [x, y] = pointerPosition(event.clientX, event.clientY, bounds)
      targetX = Math.min(1, Math.max(-1, x))
      targetY = Math.min(1, Math.max(-1, y))
    }
  }

  function pointerLeave() {
    usePointer = false
  }

  function visibility() {
    if (document.hidden) stop()
    else schedule()
  }

  function lost(event: Event) {
    event.preventDefault()
    resources = undefined
    stop()
    onError()
  }

  function restored() {
    if (disposed || !gl) return
    try {
      resources = allocate(gl, data)
      paletteDirty = true
      measure()
      schedule()
    } catch (error) {
      onError(error)
    }
  }

  const resize = new ResizeObserver(measure)
  const appearance = new MutationObserver(() => {
    paletteDirty = true
    schedule()
  })
  appearance.observe(root, {
    attributes: true,
    attributeFilter: ["data-theme", "data-studio-revision"],
  })
  resize.observe(canvas)
  if (story) resize.observe(story)
  window.addEventListener("resize", measure, { passive: true })
  window.addEventListener("scroll", scroll, { passive: true })
  window.addEventListener("pointermove", onPointer, { passive: true })
  document.documentElement.addEventListener("pointerleave", pointerLeave)
  document.addEventListener("visibilitychange", visibility)
  canvas.addEventListener("webglcontextlost", lost)
  canvas.addEventListener("webglcontextrestored", restored)
  media.addEventListener("change", visibility)
  measure()

  return {
    update(next: ParticleOptions) {
      if (next.replay !== options.replay && next.replay !== undefined) {
        started = 0
        previousOpening = 0
        openingComplete = false
      }
      options = next
      if (next.adaptive === false) active = capacity
      schedule()
    },
    destroy() {
      disposed = true
      stop()
      intersection?.disconnect()
      resize.disconnect()
      appearance.disconnect()
      window.removeEventListener("resize", measure)
      window.removeEventListener("scroll", scroll)
      window.removeEventListener("pointermove", onPointer)
      document.documentElement.removeEventListener("pointerleave", pointerLeave)
      document.removeEventListener("visibilitychange", visibility)
      canvas.removeEventListener("webglcontextlost", lost)
      canvas.removeEventListener("webglcontextrestored", restored)
      media.removeEventListener("change", visibility)
      if (resources) {
        gl.deleteBuffer(resources.buffer)
        gl.deleteProgram(resources.program)
      }
    },
  }
}
