import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  Group,
  Mesh,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  Scene,
  ShaderMaterial,
  Vector2,
  WebGLRenderer,
} from "three"
import "./styles.css"

const vertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uAspect;
  uniform vec2 uPointer;
  uniform float uMagnetStrength;
  attribute vec3 aTint;
  attribute float aSize;
  attribute float aLight;
  attribute float aSeed;
  attribute float aAttraction;
  varying vec3 vTint;
  varying float vLight;
  varying float vSize;
  void main() {
    vec4 view = modelViewMatrix * vec4(position, 1.0);
    vec4 projected = projectionMatrix * view;
    vec2 offset = uPointer - projected.xy / projected.w;
    vec2 isotropic = offset * vec2(uAspect, 1.0);
    float influence = (1.0 - smoothstep(.015, .34, length(isotropic))) * uMagnetStrength * aAttraction;
    vec2 swirl = vec2(-isotropic.y / uAspect, isotropic.x);
    projected.xy += (offset * .66 + swirl * .12) * influence * projected.w;
    gl_Position = projected;
    gl_PointSize = clamp(aSize * uPixelRatio * 13.0 / -view.z, .75, 160.0);
    vTint = aTint;
    vLight = aLight * (.86 + .14 * sin(uTime * (1.0 + aSeed * 1.2) + aSeed * 53.0) + influence * .7);
    vSize = aSize;
  }
`

const fragmentShader = /* glsl */ `
  varying vec3 vTint;
  varying float vLight;
  varying float vSize;
  void main() {
    vec2 offset = gl_PointCoord - .5;
    float distanceToCenter = length(offset) * 2.0;
    float edge = 1.0 - smoothstep(.55, 1.0, distanceToCenter);
    float light = exp(-distanceToCenter * distanceToCenter * mix(4.0, 2.7, step(20.0, vSize))) * edge;
    if (vSize > 8.0 && vSize < 20.0) {
      vec2 rays = exp(-abs(offset) * vec2(95.0, 8.0));
      vec2 crossRays = exp(-abs(offset) * vec2(8.0, 95.0));
      light += (rays.x * rays.y + crossRays.x * crossRays.y) * edge * .47;
    }
    gl_FragColor = vec4(vTint, light * vLight);
  }
`

function makeNebula() {
  const material = new ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    side: DoubleSide,
    blending: AdditiveBlending,
    vertexShader: /* glsl */ `
      varying vec2 vDisk;
      void main() {
        vDisk = uv * 2.0 - 1.0;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vDisk;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 t = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), t.x),
                   mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), t.x), t.y);
      }
      void main() {
        float radius = length(vDisk);
        float angle = atan(vDisk.y, vDisk.x);
        float clouds = noise(vDisk * 11.0) * 0.65 + noise(vDisk * 28.0) * 0.35;
        float spiral = 4.0 * (angle - radius * 4.55) + clouds * 1.25;
        float ridge = pow(0.5 + 0.5 * cos(spiral), 3.0);
        float halo = exp(-radius * 2.75) * (1.0 - smoothstep(.45, 1.0, radius));
        float gap = smoothstep(.06, .27, radius);
        float density = halo * gap * (.035 + ridge * (.19 + clouds * .35));
        vec3 tint = mix(vec3(.30, .17, .68), vec3(.72, .26, .81), smoothstep(.22, .78, clouds));
        gl_FragColor = vec4(tint, density);
      }
    `,
  })
  const nebula = new Mesh(new PlaneGeometry(24, 24), material)
  nebula.renderOrder = -1
  return nebula
}

function makePoints(count, attraction, sample) {
  const xyz = new Float32Array(count * 3)
  const tint = new Float32Array(count * 3)
  const size = new Float32Array(count)
  const light = new Float32Array(count)
  const seed = new Float32Array(count)
  const magnet = new Float32Array(count)
  for (let i = 0; i < count; i += 1) {
    const point = sample(i)
    xyz.set(point.position, i * 3)
    tint.set(point.tint, i * 3)
    size[i] = point.size
    light[i] = point.light
    seed[i] = point.seed
    magnet[i] = (0.72 + point.seed * 0.28) * attraction
  }

  const geometry = new BufferGeometry()
  geometry.setAttribute("position", new BufferAttribute(xyz, 3))
  geometry.setAttribute("aTint", new BufferAttribute(tint, 3))
  geometry.setAttribute("aSize", new BufferAttribute(size, 1))
  geometry.setAttribute("aLight", new BufferAttribute(light, 1))
  geometry.setAttribute("aSeed", new BufferAttribute(seed, 1))
  geometry.setAttribute("aAttraction", new BufferAttribute(magnet, 1))
  return geometry
}

function startGalaxy(canvas, motionButton, field) {
  const context = canvas.getContext("webgl2", {
    alpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: "low-power",
  })
  if (!context) return

  const renderer = new WebGLRenderer({ canvas, context, alpha: true })
  renderer.setClearColor(0, 0)
  const scene = new Scene()
  const camera = new PerspectiveCamera(46, 1, 0.1, 70)
  camera.position.z = 15
  const grid = new Group()
  const disk = new Group()
  disk.add(makeNebula())
  grid.add(disk)
  scene.add(grid)

  let state = 0x41c6ce57
  const random = () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0
    return state / 4294967296
  }
  const noise = () => random() + random() + random() - 1.5
  const isPortrait = () => canvas.clientWidth < 680
  const material = new ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: 1 },
      uAspect: { value: 1 },
      uPointer: { value: new Vector2() },
      uMagnetStrength: { value: 0 },
    },
    vertexShader,
    fragmentShader,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: AdditiveBlending,
  })

  const stars = makePoints(isPortrait() ? 950 : 1550, 0.65, () => {
    const bright = random() > 0.987
    return {
      position: [noise() * 22, noise() * 16, random() * -12],
      tint: random() > 0.62 ? [0.69, 0.73, 1] : [0.81, 0.67, 1],
      size: bright ? 8.5 + random() * 6 : 0.7 + random() ** 3.7 * 3.1,
      light: bright ? 0.62 : 0.19 + random() * 0.56,
      seed: random(),
    }
  })
  scene.add(new Points(stars, material))

  const arms = makePoints(isPortrait() ? 10000 : 21500, 1, (i) => {
    const radius = Math.pow(random(), 1.55) * 11.3
    const center = Math.exp(-radius * 0.4)
    const arm = (i % 4) * (Math.PI / 2)
    const angle = arm + radius * 0.39 + noise() * (0.55 + center * 1.9)
    const jitter = (0.11 + radius * 0.07) * noise()
    const cool = random() > 0.6
    const vivid = random()
    return {
      position: [
        Math.cos(angle) * (radius + jitter) + noise() * 0.45,
        Math.sin(angle) * (radius + jitter) + noise() * 0.45,
        noise() * (0.22 + center * 0.8),
      ],
      tint: cool
        ? [0.27 + center * 0.31, 0.37 + vivid * 0.15, 0.98]
        : [0.64 + vivid * 0.31, 0.27 + center * 0.34, 0.93],
      size: 0.9 + random() ** 3.9 * (radius < 4 ? 5.3 : 4.1),
      light: (0.12 + vivid * 0.33) * (1 - radius / 16),
      seed: random(),
    }
  })
  disk.add(new Points(arms, material))

  const glow = makePoints(280, 0, (i) => {
    const radius = i === 0 ? 0 : Math.pow(random(), 1.2) * 8.5
    const angle = random() * Math.PI * 2
    return {
      position: [
        Math.cos(angle) * radius,
        Math.sin(angle) * radius,
        noise() * 0.42,
      ],
      tint: i === 0 ? [0.85, 0.65, 1] : [0.52 + random() * 0.22, 0.22, 0.82],
      size: i === 0 ? 87 : 14 + random() * 48,
      light: i === 0 ? 0.57 : 0.018 + random() * 0.055,
      seed: random(),
    }
  })
  disk.add(new Points(glow, material))

  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)")
  let paused = reducedMotion.matches
  let contextLost = false
  let elapsed = 0
  let previousTime = 0
  let frame = 0
  const pointer = new Vector2()
  let pointerActive = false

  const draw = () => {
    disk.rotation.z = elapsed * 0.065
    grid.rotation.x = 0.98 + camera.position.y * 0.08
    grid.rotation.z = 0.28 + camera.position.x * 0.08
    material.uniforms.uTime.value = elapsed
    renderer.render(scene, camera)
  }

  function animate(now) {
    const delta = previousTime ? Math.min((now - previousTime) / 1000, 0.04) : 0
    elapsed += delta
    previousTime = now
    const active = pointerActive && !reducedMotion.matches
    const uniforms = material.uniforms
    const attraction = 1 - Math.exp(-delta * (active ? 11 : 5))
    uniforms.uMagnetStrength.value +=
      (Number(active) - uniforms.uMagnetStrength.value) * attraction
    uniforms.uPointer.value.lerp(pointer, 1 - Math.exp(-delta * 16))
    camera.position.x +=
      ((active ? pointer.x * 0.39 : 0) - camera.position.x) * 0.035
    camera.position.y +=
      ((active ? pointer.y * 0.26 : 0) - camera.position.y) * 0.035
    camera.lookAt(0, 0, 0)
    draw()
    frame = requestAnimationFrame(animate)
  }

  function syncMotion() {
    cancelAnimationFrame(frame)
    previousTime = 0
    if (!paused && !contextLost && !document.hidden) {
      frame = requestAnimationFrame(animate)
    } else {
      clearPointer()
      material.uniforms.uMagnetStrength.value = 0
      if (!contextLost && !document.hidden) draw()
    }
    motionButton.dataset.paused = String(paused)
    const label = paused ? "Play" : "Pause"
    motionButton.querySelector("span").textContent = label
    motionButton.setAttribute("aria-label", `${label} galaxy motion`)
    motionButton.title = `${label} galaxy motion`
  }

  function resize() {
    const width = Math.max(canvas.clientWidth, 1)
    const height = Math.max(canvas.clientHeight, 1)
    const pixelRatio = Math.min(
      window.devicePixelRatio || 1,
      isPortrait() ? 1.35 : 1.6,
    )
    camera.aspect = width / height
    material.uniforms.uAspect.value = camera.aspect
    camera.updateProjectionMatrix()
    grid.scale.setScalar(isPortrait() ? 0.76 : 1)
    renderer.setPixelRatio(pixelRatio)
    renderer.setSize(width, height, false)
    material.uniforms.uPixelRatio.value = pixelRatio
    draw()
  }

  function move(event) {
    if (
      event.pointerType !== "mouse" ||
      paused ||
      reducedMotion.matches ||
      contextLost ||
      event.target.closest?.("a, button, .endpoint, .topbar, .footer")
    ) {
      clearPointer()
      return
    }
    pointer.set(
      (event.clientX / canvas.clientWidth) * 2 - 1,
      1 - (event.clientY / canvas.clientHeight) * 2,
    )
    if (!pointerActive) material.uniforms.uPointer.value.copy(pointer)
    pointerActive = true
    field.style.transform = `translate3d(${event.clientX}px, ${event.clientY}px, 0)`
    field.dataset.active = "true"
  }

  function clearPointer() {
    pointerActive = false
    delete field.dataset.active
  }

  const toggle = () => {
    paused = !paused
    syncMotion()
  }
  const applyPreference = (event) => {
    paused = event.matches
    syncMotion()
  }
  const restore = () => {
    contextLost = false
    resize()
    document.documentElement.classList.add("galaxy-ready")
    motionButton.hidden = false
    syncMotion()
  }

  resize()
  document.documentElement.classList.add("galaxy-ready")
  motionButton.hidden = false
  syncMotion()
  motionButton.addEventListener("click", toggle)
  window.addEventListener("resize", resize, { passive: true })
  window.addEventListener("pointermove", move, { passive: true })
  document.documentElement.addEventListener("pointerleave", clearPointer)
  window.addEventListener("blur", clearPointer)
  document.addEventListener("visibilitychange", syncMotion)
  reducedMotion.addEventListener("change", applyPreference)
  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault()
    contextLost = true
    clearPointer()
    cancelAnimationFrame(frame)
    document.documentElement.classList.remove("galaxy-ready")
    motionButton.hidden = true
  })
  canvas.addEventListener("webglcontextrestored", restore)
}

const copy = document.querySelector("#copy-endpoint")
const endpoint = document.querySelector("#endpoint")
const status = document.querySelector("#copy-status")
let copiedTimer
copy.hidden = false
copy.addEventListener("click", async () => {
  clearTimeout(copiedTimer)
  try {
    await navigator.clipboard.writeText(endpoint.textContent.trim())
    copy.dataset.copied = "true"
    status.textContent = "MCP endpoint copied"
    copiedTimer = setTimeout(() => {
      delete copy.dataset.copied
      status.textContent = ""
    }, 1800)
  } catch {
    const range = document.createRange()
    range.selectNodeContents(endpoint)
    const selection = window.getSelection()
    selection.removeAllRanges()
    selection.addRange(range)
    status.textContent = "MCP endpoint selected for copying"
  }
})

try {
  startGalaxy(
    document.querySelector("#galaxy"),
    document.querySelector("#motion"),
    document.querySelector("#magnetic-field"),
  )
} catch {
  // The CSS star field stays visible when WebGL cannot initialize.
}
