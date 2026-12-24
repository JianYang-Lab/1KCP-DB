<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue'
import * as THREE from 'three'
import { storeToRefs } from 'pinia'
import { useThemeStore } from '@/stores'

const props = defineProps<{
  progress: number
}>()

const themeStore = useThemeStore()
const { isDark } = storeToRefs(themeStore)

const container = ref<HTMLDivElement | null>(null)

let renderer: THREE.WebGLRenderer | null = null
let sceneRef: THREE.Scene | null = null
let materialRef: THREE.ShaderMaterial | null = null
let animationFrameId = 0
let cleanupFns: Array<() => void> = []

const DARK_BG = '#020814'
const LIGHT_BG = '#f8fbff'

// Organic S-curve spine of the 3D pangenome corridor
function getSpinePoint(z: number) {
  return {
    x: Math.sin(z * 0.065) * 2.6 + Math.cos(z * 0.03) * 1.1,
    y: Math.cos(z * 0.055) * 1.65,
  }
}

const vertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform vec3 uMouse3D;
  uniform float uMouseForce;
  uniform float uIsDark;

  attribute float aScale;
  attribute float aPhase;
  attribute float aType;
  attribute vec3 aColor;
  attribute vec3 aLightColor;

  varying vec3 vColor;
  varying float vAlpha;
  varying float vBlur;

  void main() {
    vec3 pos = position;

    // Gentle organic molecular breathing & axial drift
    float wave = sin(uTime * 0.65 + aPhase + pos.z * 0.14);
    float wave2 = cos(uTime * 0.45 + aPhase * 1.3 + pos.z * 0.09);

    if (aType < 1.5) {
      // Helix strands & base-pair bridges: subtle living undulation
      pos.x += wave * 0.16;
      pos.y += wave2 * 0.16;
      pos.z += sin(uTime * 0.35 + aPhase) * 0.12;
    } else {
      // Ambient microscopic dust
      pos.x += sin(uTime * 0.22 + aPhase) * 0.55;
      pos.y += cos(uTime * 0.18 + aPhase * 1.7) * 0.55;
      pos.z += sin(uTime * 0.15 + aPhase * 0.9) * 0.4;
    }

    // 3D Mouse ripple & repulsion wave
    vec3 toParticle = pos - uMouse3D;
    float dist = length(toParticle);
    float interactRadius = 6.2;
    float influence = 0.0;

    if (dist < interactRadius && dist > 0.001) {
      float falloff = 1.0 - dist / interactRadius;
      float smoothFalloff = falloff * falloff;
      float ripple = sin(dist * 2.8 - uTime * 5.5) * 0.45 + 0.55;
      vec3 dir = toParticle / dist;
      pos += dir * smoothFalloff * (1.25 + uMouseForce * 1.4) * ripple;
      influence = smoothFalloff;
    }

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    float depth = -mvPosition.z;

    // Depth-of-field bokeh factor (crisp near focal plane ~10-16 units)
    float focalDist = 12.0;
    float dof = clamp(abs(depth - focalDist) / 22.0, 0.0, 1.0);
    vBlur = dof;

    // Distance fog attenuation (keep near/mid-ground vivid, gently fade deep vanishing point)
    float farFade = smoothstep(42.0, 14.0, depth);
    float nearFade = smoothstep(1.2, 4.5, depth);
    float baseAlpha = aType > 1.5
      ? mix(0.28, 0.42, uIsDark)
      : mix(0.68, 0.86, uIsDark);
    vAlpha = baseAlpha * farFade * nearFade * (1.0 - dof * 0.42) + influence * mix(0.24, 0.35, uIsDark);

    // Highlight when disturbed by mouse
    vec3 baseColor = mix(aLightColor, aColor, uIsDark);
    vec3 highlight = mix(vec3(0.08, 0.36, 0.95), vec3(0.55, 0.96, 1.0), uIsDark);
    vColor = mix(baseColor, highlight, influence * 0.72);

    float sizeBoost = 1.0 + dof * 1.65 + influence * 0.9;
    gl_PointSize = aScale * sizeBoost * uPixelRatio * (180.0 / max(depth, 1.5));
    gl_PointSize = clamp(gl_PointSize, 1.2, 42.0);
    gl_Position = projectionMatrix * mvPosition;

    // Prevent additive white-clipping only in the deep vanishing-point center
    // Foreground & midground helix strands keep 100% full brightness
    vec2 ndc = gl_Position.xy / max(gl_Position.w, 0.001);
    float centerDist = length(ndc * vec2(0.85, 1.15));
    float deepFactor = smoothstep(16.0, 28.0, depth);
    float centerGuard = mix(0.2, 1.0, smoothstep(0.08, 0.5, centerDist));
    vAlpha *= mix(1.0, centerGuard, deepFactor * uIsDark);
  }
`

const fragmentShader = /* glsl */ `
  uniform float uIsDark;

  varying vec3 vColor;
  varying float vAlpha;
  varying float vBlur;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;

    // Soft microscopic bokeh profile: crisp luminous core + translucent halo
    float core = exp(-d * d * mix(26.0, 8.0, vBlur));
    float halo = smoothstep(0.5, 0.0, d) * mix(0.32, 0.48, uIsDark);
    float strength = core * mix(0.82, 1.0, uIsDark) + halo;

    float alpha = strength * vAlpha * mix(0.62, 1.0, uIsDark);
    if (alpha < 0.01) discard;

    vec3 finalColor = mix(vColor, vColor * (0.9 + core * 0.45), uIsDark);
    gl_FragColor = vec4(finalColor, clamp(alpha, 0.0, 1.0));
  }
`

function buildParticleField() {
  const Z_START = 22
  const Z_END = -68
  const Z_LEN = Z_START - Z_END

  const STRAND_COUNT = 22000
  const RUNG_COUNT = 8500
  const BRANCH_COUNT = 3500
  const DUST_COUNT = 5000
  const TOTAL = STRAND_COUNT + RUNG_COUNT + BRANCH_COUNT + DUST_COUNT

  const positions = new Float32Array(TOTAL * 3)
  const colors = new Float32Array(TOTAL * 3)
  const lightColors = new Float32Array(TOTAL * 3)
  const scales = new Float32Array(TOTAL)
  const phases = new Float32Array(TOTAL)
  const types = new Float32Array(TOTAL)

  // Dark palette (luminous deep-sea)
  const colorDeepBlue = new THREE.Color('#1e5bff')
  const colorCyan = new THREE.Color('#22d3ee')
  const colorTeal = new THREE.Color('#14b8a6')
  const colorIce = new THREE.Color('#a5f3fc')
  const colorIndigo = new THREE.Color('#3b82f6')

  // Light palette (crisp scientific ink on bright canvas)
  const lightCobalt = new THREE.Color('#2b5ca8')
  const lightSky = new THREE.Color('#0284c7')
  const lightTeal = new THREE.Color('#0f766e')
  const lightCyan = new THREE.Color('#0d9488')
  const lightIndigo = new THREE.Color('#3b5998')

  const tmpColor = new THREE.Color()
  const tmpLightColor = new THREE.Color()

  let ptr = 0

  // Helper for Gaussian-like scatter (denser core, misty edge)
  const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) * 0.72

  // 1. Primary double helix strands
  for (let i = 0; i < STRAND_COUNT; i++) {
    const t = Math.random()
    const z = Z_START - t * Z_LEN
    const spine = getSpinePoint(z)
    const strand = i % 2
    const angle = z * 0.42 + strand * Math.PI
    const radius = 2.65 + Math.sin(z * 0.11) * 0.25

    const radialSpread = gauss() * 0.58
    const tangentSpread = gauss() * 0.45
    const x = spine.x + Math.cos(angle) * (radius + radialSpread) - Math.sin(angle) * tangentSpread
    const y = spine.y + Math.sin(angle) * (radius + radialSpread) + Math.cos(angle) * tangentSpread

    positions[ptr * 3] = x
    positions[ptr * 3 + 1] = y
    positions[ptr * 3 + 2] = z + gauss() * 0.25

    const mixFactor = Math.random()
    if (strand === 0) {
      tmpColor.lerpColors(colorDeepBlue, colorCyan, mixFactor * 0.75 + 0.15)
      tmpLightColor.lerpColors(lightCobalt, lightSky, mixFactor * 0.75 + 0.15)
    }
    else {
      tmpColor.lerpColors(colorTeal, colorIce, mixFactor * 0.65 + 0.1)
      tmpLightColor.lerpColors(lightTeal, lightCyan, mixFactor * 0.65 + 0.1)
    }

    colors[ptr * 3] = tmpColor.r
    colors[ptr * 3 + 1] = tmpColor.g
    colors[ptr * 3 + 2] = tmpColor.b

    lightColors[ptr * 3] = tmpLightColor.r
    lightColors[ptr * 3 + 1] = tmpLightColor.g
    lightColors[ptr * 3 + 2] = tmpLightColor.b

    scales[ptr] = Math.random() < 0.12 ? 1.45 + Math.random() * 1.1 : 0.45 + Math.random() * 0.75
    phases[ptr] = Math.random() * Math.PI * 2
    types[ptr] = 0
    ptr++
  }

  // 2. Base-pair bridges connecting strand A & strand B
  const rungSteps = 62
  const particlesPerRung = Math.floor(RUNG_COUNT / rungSteps)
  for (let r = 0; r < rungSteps; r++) {
    const zBase = Z_START - (r / rungSteps) * Z_LEN
    const spine = getSpinePoint(zBase)
    const angle = zBase * 0.42
    const radius = 2.65 + Math.sin(zBase * 0.11) * 0.25

    const ax = spine.x + Math.cos(angle) * radius
    const ay = spine.y + Math.sin(angle) * radius
    const bx = spine.x + Math.cos(angle + Math.PI) * radius
    const by = spine.y + Math.sin(angle + Math.PI) * radius

    for (let j = 0; j < particlesPerRung && ptr < STRAND_COUNT + RUNG_COUNT; j++) {
      const u = Math.random()
      const jitter = gauss() * 0.18
      positions[ptr * 3] = ax + (bx - ax) * u + jitter
      positions[ptr * 3 + 1] = ay + (by - ay) * u + jitter
      positions[ptr * 3 + 2] = zBase + gauss() * 0.14

      const bridgeMix = Math.sin(u * Math.PI)
      tmpColor.lerpColors(colorIndigo, colorIce, bridgeMix)
      tmpLightColor.lerpColors(lightIndigo, lightCyan, bridgeMix)

      colors[ptr * 3] = tmpColor.r
      colors[ptr * 3 + 1] = tmpColor.g
      colors[ptr * 3 + 2] = tmpColor.b

      lightColors[ptr * 3] = tmpLightColor.r
      lightColors[ptr * 3 + 1] = tmpLightColor.g
      lightColors[ptr * 3 + 2] = tmpLightColor.b

      scales[ptr] = 0.38 + Math.random() * 0.55
      phases[ptr] = r * 0.4 + u * 2.0
      types[ptr] = 1
      ptr++
    }
  }

  // 3. Pangenome structural variant "bubble" branch strand
  for (let i = 0; i < BRANCH_COUNT; i++) {
    const t = Math.random()
    const z = Z_START - t * Z_LEN
    const spine = getSpinePoint(z)
    const angle = z * 0.42 + Math.PI * 0.5
    // Periodically bulges outward like a pangenome variation bubble
    const bubble = Math.max(0, Math.sin(z * 0.24)) * 1.9
    const radius = 2.65 + bubble

    positions[ptr * 3] = spine.x + Math.cos(angle) * radius + gauss() * 0.42
    positions[ptr * 3 + 1] = spine.y + Math.sin(angle) * radius + gauss() * 0.42
    positions[ptr * 3 + 2] = z + gauss() * 0.2

    const branchMix = 0.35 + Math.random() * 0.5
    tmpColor.lerpColors(colorCyan, colorIce, branchMix)
    tmpLightColor.lerpColors(lightSky, lightTeal, branchMix)

    colors[ptr * 3] = tmpColor.r
    colors[ptr * 3 + 1] = tmpColor.g
    colors[ptr * 3 + 2] = tmpColor.b

    lightColors[ptr * 3] = tmpLightColor.r
    lightColors[ptr * 3 + 1] = tmpLightColor.g
    lightColors[ptr * 3 + 2] = tmpLightColor.b

    scales[ptr] = 0.5 + Math.random() * 0.85
    phases[ptr] = Math.random() * Math.PI * 2
    types[ptr] = 0
    ptr++
  }

  // 4. Ambient microscopic bokeh particles
  while (ptr < TOTAL) {
    const z = Z_START + 8 - Math.random() * (Z_LEN + 24)
    const spine = getSpinePoint(z)
    const angle = Math.random() * Math.PI * 2
    const dist = 4.2 + Math.random() * 14.5

    positions[ptr * 3] = spine.x + Math.cos(angle) * dist
    positions[ptr * 3 + 1] = spine.y + Math.sin(angle) * dist
    positions[ptr * 3 + 2] = z

    const dustMix = Math.random()
    tmpColor.lerpColors(colorDeepBlue, colorTeal, dustMix)
    tmpLightColor.lerpColors(lightCobalt, lightTeal, dustMix)

    colors[ptr * 3] = tmpColor.r
    colors[ptr * 3 + 1] = tmpColor.g
    colors[ptr * 3 + 2] = tmpColor.b

    lightColors[ptr * 3] = tmpLightColor.r
    lightColors[ptr * 3 + 1] = tmpLightColor.g
    lightColors[ptr * 3 + 2] = tmpLightColor.b

    scales[ptr] = 0.5 + Math.random() * 1.5
    phases[ptr] = Math.random() * Math.PI * 2
    types[ptr] = 2
    ptr++
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3))
  geometry.setAttribute('aLightColor', new THREE.BufferAttribute(lightColors, 3))
  geometry.setAttribute('aScale', new THREE.BufferAttribute(scales, 1))
  geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1))
  geometry.setAttribute('aType', new THREE.BufferAttribute(types, 1))

  return geometry
}

function applySceneTheme(dark: boolean) {
  if (sceneRef)
    sceneRef.background = new THREE.Color(dark ? DARK_BG : LIGHT_BG)

  if (materialRef) {
    materialRef.uniforms.uIsDark.value = dark ? 1.0 : 0.0
    materialRef.blending = dark ? THREE.AdditiveBlending : THREE.NormalBlending
    materialRef.needsUpdate = true
  }
}

watch(isDark, (dark) => {
  applySceneTheme(dark)
})

onMounted(() => {
  const el = container.value
  if (!el)
    return

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  const scene = new THREE.Scene()
  scene.background = new THREE.Color(isDark.value ? DARK_BG : LIGHT_BG)
  sceneRef = scene

  const camera = new THREE.PerspectiveCamera(56, el.clientWidth / el.clientHeight, 0.1, 140)

  renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
  })
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  renderer.setPixelRatio(dpr)
  renderer.setSize(el.clientWidth, el.clientHeight)
  el.appendChild(renderer.domElement)

  const geometry = buildParticleField()
  const uniforms = {
    uTime: { value: 0 },
    uPixelRatio: { value: dpr },
    uMouse3D: { value: new THREE.Vector3(999, 999, 999) },
    uMouseForce: { value: 0 },
    uIsDark: { value: isDark.value ? 1.0 : 0.0 },
  }

  const material = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: isDark.value ? THREE.AdditiveBlending : THREE.NormalBlending,
  })
  materialRef = material

  const points = new THREE.Points(geometry, material)
  scene.add(points)

  // 4-chapter cinematic camera storyboard keyframes (p in [0, 1])
  interface CameraKeyframe {
    p: number
    camZ: number
    offsetX: number
    offsetY: number
    lookDist: number
    lookOffsetX: number
    lookOffsetY: number
    roll: number
    fov: number
  }

  const keyframes: CameraKeyframe[] = [
    // Chapter 1: Centered tunnel entry (opening hero)
    { p: 0.0, camZ: 15.5, offsetX: 0.0, offsetY: 0.0, lookDist: 14.0, lookOffsetX: 0.0, lookOffsetY: 0.5, roll: 0.0, fov: 56 },
    // Chapter 2: Elevated exterior diagonal sweep (reveals 3D helix curvature)
    { p: 0.30, camZ: -2.0, offsetX: 6.2, offsetY: 3.6, lookDist: 15.5, lookOffsetX: -1.6, lookOffsetY: -1.4, roll: -0.14, fov: 52 },
    // Chapter 3: Side-orbit macro placing the luminous 3D helix on the right half while leaving the left column clean
    { p: 0.62, camZ: -23.0, offsetX: -7.6, offsetY: 1.2, lookDist: 14.5, lookOffsetX: -3.6, lookOffsetY: 0.2, roll: -0.10, fov: 52 },
    // Chapter 4: Wide low-angle panoramic pull-back showcasing the arching pangenome corridor
    { p: 1.0, camZ: -38.0, offsetX: -1.4, offsetY: -7.2, lookDist: 22.0, lookOffsetX: 0.5, lookOffsetY: 2.0, roll: -0.06, fov: 62 },
  ]

  function smoothstep01(t: number) {
    const c = Math.min(Math.max(t, 0), 1)
    return c * c * (3 - 2 * c)
  }

  function sampleStoryboard(p: number): CameraKeyframe {
    const clamped = Math.min(Math.max(p, 0), 1)
    for (let i = 0; i < keyframes.length - 1; i++) {
      const a = keyframes[i]
      const b = keyframes[i + 1]
      if (clamped <= b.p) {
        const localT = smoothstep01((clamped - a.p) / Math.max(b.p - a.p, 0.0001))
        const lerp = (v1: number, v2: number) => v1 + (v2 - v1) * localT
        return {
          p: clamped,
          camZ: lerp(a.camZ, b.camZ),
          offsetX: lerp(a.offsetX, b.offsetX),
          offsetY: lerp(a.offsetY, b.offsetY),
          lookDist: lerp(a.lookDist, b.lookDist),
          lookOffsetX: lerp(a.lookOffsetX, b.lookOffsetX),
          lookOffsetY: lerp(a.lookOffsetY, b.lookOffsetY),
          roll: lerp(a.roll, b.roll),
          fov: lerp(a.fov, b.fov),
        }
      }
    }
    return keyframes[keyframes.length - 1]
  }

  // Interaction state
  const pointer = { x: 0, y: 0, targetX: 0, targetY: 0, active: false, speed: 0 }
  const raycaster = new THREE.Raycaster()
  const mouseNdc = new THREE.Vector2()
  const interactPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0)
  const camForward = new THREE.Vector3()
  const planeCenter = new THREE.Vector3()
  const hitPoint = new THREE.Vector3()
  const smoothMouse3D = new THREE.Vector3(999, 999, 999)

  let smoothProgress = props.progress
  const clock = new THREE.Clock()

  const onMouseMove = (e: MouseEvent) => {
    const nx = (e.clientX / window.innerWidth) * 2 - 1
    const ny = -(e.clientY / window.innerHeight) * 2 + 1
    const dx = nx - pointer.targetX
    const dy = ny - pointer.targetY
    pointer.speed = Math.min(Math.hypot(dx, dy) * 18, 1.8)
    pointer.targetX = nx
    pointer.targetY = ny
    pointer.active = true
  }

  const onMouseLeave = () => {
    pointer.active = false
  }

  const onResize = () => {
    if (!el || !renderer)
      return
    const w = el.clientWidth
    const h = el.clientHeight
    const nextDpr = Math.min(window.devicePixelRatio || 1, 2)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(nextDpr)
    renderer.setSize(w, h)
    uniforms.uPixelRatio.value = nextDpr
  }

  window.addEventListener('mousemove', onMouseMove, { passive: true })
  window.addEventListener('mouseleave', onMouseLeave)
  window.addEventListener('resize', onResize)

  cleanupFns = [
    () => window.removeEventListener('mousemove', onMouseMove),
    () => window.removeEventListener('mouseleave', onMouseLeave),
    () => window.removeEventListener('resize', onResize),
    () => {
      geometry.dispose()
      material.dispose()
      renderer?.dispose()
      if (renderer?.domElement.parentNode === el)
        el.removeChild(renderer.domElement)
    },
  ]

  const render = () => {
    const elapsed = clock.getElapsedTime()
    uniforms.uTime.value = reducedMotion ? 0 : elapsed

    // Smoothly interpolate scroll progress & pointer parallax
    smoothProgress += (props.progress - smoothProgress) * 0.055
    pointer.x += (pointer.targetX - pointer.x) * 0.06
    pointer.y += (pointer.targetY - pointer.y) * 0.06
    pointer.speed *= 0.92

    // Sample 4-chapter cinematic storyboard camera pose
    const shot = sampleStoryboard(smoothProgress)
    const spine = getSpinePoint(shot.camZ)
    const lookZ = shot.camZ - shot.lookDist
    const lookSpine = getSpinePoint(lookZ)

    if (Math.abs(camera.fov - shot.fov) > 0.02) {
      camera.fov = shot.fov
      camera.updateProjectionMatrix()
    }

    camera.position.set(
      spine.x + shot.offsetX + pointer.x * 1.45,
      spine.y + shot.offsetY + pointer.y * 1.05,
      shot.camZ,
    )
    camera.lookAt(
      lookSpine.x + shot.lookOffsetX + pointer.x * 0.35,
      lookSpine.y + shot.lookOffsetY + pointer.y * 0.25,
      lookZ,
    )
    camera.rotation.z += shot.roll - pointer.x * 0.035

    // Subtle global helix rotation
    if (!reducedMotion)
      points.rotation.z = elapsed * 0.025

    // Project mouse into 3D space onto a focal plane perpendicular to camera gaze
    if (pointer.active) {
      mouseNdc.set(pointer.targetX, pointer.targetY)
      raycaster.setFromCamera(mouseNdc, camera)
      camera.getWorldDirection(camForward)
      planeCenter.copy(camera.position).addScaledVector(camForward, 12)
      interactPlane.setFromNormalAndCoplanarPoint(camForward, planeCenter)
      if (raycaster.ray.intersectPlane(interactPlane, hitPoint)) {
        if (smoothMouse3D.x > 500)
          smoothMouse3D.copy(hitPoint)
        else
          smoothMouse3D.lerp(hitPoint, 0.14)
      }
      uniforms.uMouse3D.value.copy(smoothMouse3D)
      uniforms.uMouseForce.value += (pointer.speed - uniforms.uMouseForce.value) * 0.12
    }
    else {
      uniforms.uMouseForce.value *= 0.9
    }

    renderer?.render(scene, camera)
    animationFrameId = requestAnimationFrame(render)
  }

  animationFrameId = requestAnimationFrame(render)
})

onUnmounted(() => {
  if (animationFrameId)
    cancelAnimationFrame(animationFrameId)
  cleanupFns.forEach(fn => fn())
  cleanupFns = []
  renderer = null
  sceneRef = null
  materialRef = null
})
</script>

<template>
  <div ref="container" class="pangenome-field" aria-hidden="true" />
</template>

<style scoped>
.pangenome-field {
  position: fixed;
  inset: 0;
  width: 100vw;
  height: 100vh;
  z-index: 0;
  pointer-events: none;
  background: var(--home-field-bg);
}
</style>
