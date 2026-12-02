export const particleVertex = `
precision highp float;

attribute vec3 aTitle;
attribute vec3 aDiscovery;
attribute vec3 aVortex;
attribute vec3 aMascot;
attribute vec4 aSeed;

uniform float uProgress;
uniform float uOpening;
uniform float uTime;
uniform float uAspect;
uniform float uDpr;
uniform float uSizeLimit;
uniform float uPointerStrength;
uniform float uDepth;
uniform float uVortex;
uniform vec2 uCamera;
uniform vec2 uPointer;

varying float vTone;
varying float vAlpha;
varying float vSoftness;
varying float vTint;

const float PI = 3.14159265359;
const float DISTANCE = 4.4;
const float PERSPECTIVE = 2.74747742;
const float SILVER = 0.78;
const float PEAK = 0.98;
const float SOFT = 0.66;
const float MID = 0.43;
const float SHADOW = 0.23;

mat2 rotation(float angle) {
  float c = cos(angle);
  float s = sin(angle);
  return mat2(c, s, -s, c);
}

vec3 flowField(vec3 p) {
  vec3 first = sin(p.yzx * vec3(2.1, 2.4, 1.9) + uTime * vec3(0.18, -0.14, 0.12));
  vec3 second = sin(p.zxy * vec3(4.3, 4.1, 4.7) + uTime * vec3(0.11, -0.16, 0.13));
  return first * 0.68 + second * 0.32;
}

float region(vec2 p, vec2 center, vec2 radii) {
  vec2 q = (p - center) / radii;
  return dot(q, q);
}

float mascotLight(vec3 raw, out float intensity) {
  vec3 center = vec3(0.0, 0.13, 0.0);
  vec3 radius = vec3(0.64, 0.48, 0.40);
  if (raw.y > 0.56) {
    center = vec3(sign(raw.x)*0.48, 0.79, -0.04);
    radius = vec3(0.35, 0.62, 0.16);
  } else if (raw.y < -0.26) {
    center = vec3(0.0, -0.49, -0.09);
    radius = vec3(0.48, 0.44, 0.36);
  }
  vec3 normal = normalize((raw - center) / (radius * radius) + vec3(0.0001));
  normal.xz = rotation(uCamera.x) * normal.xz;
  normal.yz = rotation(uCamera.y) * normal.yz;
  float diffuse = pow(max(dot(normal, normalize(vec3(-0.72, 0.58, 0.86))), 0.0), 1.3);
  float face = min(region(raw.xy, vec2(-0.235, 0.155), vec2(0.07, 0.095)), region(raw.xy, vec2(0.222, 0.155), vec2(0.073, 0.095)));
  float nose = region(raw.xy, vec2(0.0, 0.025), vec2(0.08, 0.05));
  float mask = mix(0.075, 1.0, smoothstep(0.71, 1.35, min(nose, face)));
  float front = smoothstep(-0.44, 0.48, normal.z);
  float body = smoothstep(0.31, 0.41, region(raw.xy, vec2(0.0, 0.13), vec2(0.64, 0.48)));
  float seam = raw.y < -0.10 ? mix(0.35, 1.0, body) : 1.0;
  intensity = mix(0.015, 0.54, front) * (0.48 + diffuse * 0.75) * mask * seam;
  return mix(mix(SHADOW, SOFT, 0.28 + diffuse * 0.55), PEAK, diffuse * diffuse * 0.85);
}

void main() {
  bool farGrain = aSeed.w < 0.02;
  bool portal = aSeed.w > 0.6864;
  float portrait = 1.0 - smoothstep(0.76, 1.13, uAspect);
  float centeredScale = mix(0.65, clamp(uAspect * 0.73, 0.35, 0.57), portrait);
  vec3 centeredOffset = vec3(0.0, mix(-0.57, -0.62, portrait), 0.0);

  float titleScale = min(2.85, uAspect * DISTANCE / PERSPECTIVE * mix(0.83, 0.90, portrait));
  vec3 title = aTitle * vec3(titleScale, titleScale, 1.0);
  title.y += mix(0.43, 0.49, portrait);
  title += sin(aSeed.xyz * 38.0 + uTime * 0.55) * (uTime > 0.0 ? 0.008 : 0.0);

  vec3 discovery = aDiscovery;
  float aura = smoothstep(0.85, 1.42, length(discovery.xy - vec2(0.0, 0.21)));
  discovery += flowField(discovery) * (uTime > 0.0 ? 0.018 + aura * 0.17 : 0.0);
  discovery *= 1.0 + 0.012 * sin(uTime * 0.53);
  discovery = discovery * (centeredScale * 0.83) + centeredOffset;
  discovery.y -= mix(0.21, 0.33, portrait);

  vec3 vortex = aVortex;
  float radius = length(vortex.xz);
  float orbitSpeed = 0.22 / pow(max(0.31, radius), 1.5);
  vortex.xz = rotation(uTime * orbitSpeed * uVortex) * vortex.xz;
  vortex.yz = rotation(0.78) * vortex.yz;
  vortex.xy = rotation(-0.28) * vortex.xy;

  vec3 mascot = aMascot;
  if (portal) {
    mascot.xz = rotation(uTime * 0.11) * mascot.xz;
    mascot.yz = rotation(0.32) * mascot.yz;
  } else {
    float ear = smoothstep(0.58, 1.32, mascot.y);
    mascot.x += sin(uTime * 0.9 + sign(mascot.x)) * 0.026 * ear * step(0.001, uTime);
    mascot.xz = rotation(sin(uTime * 0.26) * 0.13) * mascot.xz;
  }

  float lit;
  float mascotColor = mascotLight(mascot, lit);
  if (portal) {
    float portalRadius = length(aMascot.xz);
    float rim = smoothstep(1.78, 2.14, portalRadius);
    mascotColor = mix(MID, SILVER, rim * 0.65 + aSeed.y * 0.25);
    float behind = (1.0 - smoothstep(-0.21, 0.28, mascot.z)) * (1.0 - smoothstep(0.32, 0.56, abs(mascot.x)));
    lit = mix(0.20, 0.48, rim) * (1.0 - 0.9 * behind);
  }
  float titleAlpha = mix(0.20, 0.46, aSeed.y);
  float discoveryAlpha = mix(0.31, 0.065, aura) * (0.72 + aSeed.z * 0.55);
  float core = 1.0 - smoothstep(0.10, 0.9, radius);
  float vortexAlpha = mix(0.22, 0.44, core) * (0.62 + aSeed.y * 0.73);
  float titleColor = mix(SOFT, PEAK, 0.38 + aSeed.z * 0.62);
  float discoveryColor = mix(mix(SOFT, PEAK, aSeed.x * 0.78), mix(SHADOW, MID, aSeed.y), aura);
  float vortexColor = mix(mix(SHADOW, mix(MID, SOFT, aSeed.y * 0.62), 1.0 - smoothstep(1.15, 2.40, radius) * 0.33), PEAK, core * 0.92);

  float chapter = floor(min(uProgress, 2.99999));
  float progress = uProgress - chapter;
  float t = smoothstep(aSeed.x * 0.5, aSeed.x * 0.5 + 0.5, progress);
  vec3 particle;
  float intensity;
  if (chapter < 0.5) {
    particle = mix(title, discovery, t);
    vTone = mix(titleColor, discoveryColor, t);
    intensity = mix(titleAlpha, discoveryAlpha, t);
  } else if (chapter < 1.5) {
    particle = mix(discovery, vortex * centeredScale + centeredOffset, t);
    vTone = mix(discoveryColor, vortexColor, t);
    intensity = mix(discoveryAlpha, vortexAlpha, t);
  } else {
    particle = mix(vortex, mascot, t) * centeredScale + centeredOffset;
    vTone = mix(vortexColor, mascotColor, t);
    intensity = mix(vortexAlpha, lit, t);
  }
  particle += flowField(particle) * sin(PI * t) * 0.42;
  if (uOpening < 1.0) {
    vec3 scatter = (aSeed.xyz - 0.5) * vec3(13.0, 8.0, 6.0);
    float intro = smoothstep(aSeed.y * 0.42, aSeed.y * 0.42 + 0.58, uOpening);
    particle = mix(scatter, particle, intro) + flowField(scatter) * sin(PI * intro) * 0.25;
    intensity *= mix(0.095, 1.0, intro);
  }

  if (farGrain) {
    particle = aTitle;
    vTone = mix(SHADOW, SOFT, 0.22);
    intensity = 0.035 + aSeed.z * 0.025;
  }
  float cameraWeight = farGrain ? 0.45 : smoothstep(0.04, 0.83, uProgress);
  particle.xz = rotation(uCamera.x * cameraWeight) * particle.xz;
  particle.yz = rotation(uCamera.y * cameraWeight) * particle.yz;

  float depth = max(0.8, DISTANCE - particle.z);
  vec2 projected = particle.xy * PERSPECTIVE / (depth * vec2(uAspect, 1.0));
  vec2 delta = (projected - uPointer) * vec2(uAspect, 1.0);
  float distanceSquared = dot(delta, delta);
  float push = farGrain ? 0.0 : 0.17 * exp(-16.0 * distanceSquared) * uPointerStrength;
  projected += delta * inversesqrt(max(distanceSquared, 0.0001)) * push / vec2(uAspect, 1.0);
  gl_Position = vec4(projected, 0.0, 1.0);

  float finalShape = smoothstep(2.55, 3.0, uProgress);
  float focusDepth = mix(DISTANCE, DISTANCE - 0.25, finalShape);
  float blur = abs(depth - focusDepth) * mix(1.28, 0.87, max(finalShape * (portal ? 1.0 : 0.0), 1.0 - abs(uProgress - 2.0))) * uDepth * (farGrain ? 0.6 : smoothstep(0.08, 0.82, uProgress));
  float sharp = mix(1.14, 1.62, finalShape * (portal ? 0.0 : 1.0));
  float pointSize = (0.75 + aSeed.x * 0.89) * sharp * clamp(DISTANCE / depth, 0.38, 1.7);
  gl_PointSize = clamp((pointSize + blur * 2.2 + push * 2.4) * uDpr, 1.0, uSizeLimit);
  vAlpha = intensity / (1.0 + 5.0 * blur * blur);
  vSoftness = min(0.76, blur * 0.53);
  vTint = smoothstep(0.02, 0.9, uProgress) * (0.18 + aSeed.y * 0.72) * (1.0 - smoothstep(0.78, 1.0, vTone) * 0.8);
}
`

export const particleFragment = `
precision mediump float;
varying float vTone;
varying float vAlpha;
varying float vSoftness;
varying float vTint;
uniform float uLight;
uniform vec3 uPrimary;
uniform vec3 uSecondary;
uniform vec3 uHighlight;
uniform float uHighlightWeight;
uniform float uBrightness;
uniform float uOpacity;
uniform float uGlow;

void main() {
  float radius = length(gl_PointCoord * 2.0 - 1.0);
  float falloff = (1.0 - smoothstep(0.23 - vSoftness * 0.25, 1.0, radius));
  float intensity = vAlpha * falloff * mix(1.0, falloff, clamp(vSoftness + 0.5 - uGlow, 0.0, 1.0));
  vec3 grain = mix(uPrimary, uSecondary, vTint * mix(0.85, 0.67, uLight));
  grain = mix(grain, uHighlight, smoothstep(0.56, 1.0, vTone) * uHighlightWeight);
  gl_FragColor = vec4(grain * vTone * intensity * uBrightness * uOpacity, intensity * uOpacity);
}
`
