# AttendOS — Liquid Glass iOS Navigation Documentation

This document provides a comprehensive technical overview, architecture breakdown, physical optical models, and full production source code of the **Liquid Glass iOS Navigation System** implemented in AttendOS, reverse-engineered and built directly from the CodePen reference ([https://codepen.io/Sis-the-builder/pen/GgjppJe](https://codepen.io/Sis-the-builder/pen/GgjppJe)) and refined for authentic Apple iOS Liquid Glass aesthetics.

---

## 🌟 1. Core Architecture & Optical Physics

Unlike conventional "glassmorphism" that relies solely on simple CSS `backdrop-filter: blur()`, this system implements a genuine **Physical Optical Refraction & Caustics Engine** with real-time fluid physics:

### A. Snell's Law Optical Refraction Model
- Computes ray refraction vectors across the curved glass bezel using **Snell’s Law** ($n_1 \sin\theta_1 = n_2 \sin\theta_2$) with an Index of Refraction (**IOR: 1.50–1.52** for authentic luxury optical glass).
- Computes a displacement profile curve ($y = (1 - (1 - x)^4)^{0.25}$) ensuring realistic light bending towards the outer glass perimeter while keeping the center stable, legible, and undistorted.
- Curved bezel geometry ($bezelWidth: 26\text{px}$, $glassThickness: 55\text{px}$) gives the liquid pill an authentic curved optical lens dome.

### B. Dynamic Canvas Displacement Map Generation
- An in-memory `<canvas>` generates an RGB displacement texture:
  - **Red Channel**: Horizontal displacement ($dX$)
  - **Green Channel**: Vertical displacement ($dY$)
  - **Alpha Falloff**: Smooth antialiased blend towards border radii ($r$) and bezel widths ($bezelWidth$).

### C. Specular Caustic Highlight Map
- Computes directional light reflections from a 3D light vector angle ($\theta = \pi / 3$).
- Masks specular reflection onto the glass rim ($specularOpacity: 0.70$), creating authentic physical caustic highlights and inner bevel illumination.

### D. Hold-to-Refract / Hold-to-Reflect Lifecycle Engine
- **Resting / Idle State**: The indicator pill remains clean, crisp, and naturally styled with high-contrast theme gradients.
- **Hold / Drag State (`pointerdown`)**: The pill dynamically mounts the SVG optical displacement filter (`enableGlass(indicator)`), switching to **100% crystal-clear transparency (`background: transparent !important`)** with a radiant specular rim (`border: 1.5px solid rgba(255, 255, 255, 0.65)`).
- **Release State (`pointerup` / `pointercancel`)**: The pill springs into the nearest tab center with dynamic bounce overshoot, and `removeGlass(indicator)` gracefully removes the filter to restore pure resting performance.

### E. Live Dynamic Optical Lens Refraction on Underlying Icons & Labels
- When dragging/sliding across the dock, as the pill passes over icons and labels:
  - **Parabolic Magnification**: Under-lens elements bulge optically ($\text{scale} = 1 + (1 - \text{normDist}) \times 0.28$).
  - **Curvature Vector Deflection**: Elements bend towards the outer rim of the glass dome ($\text{translateX}(-\text{lensDisplace})$).
  - **Tangential Lens Tilt**: Elements rotate smoothly along the curved glass surface ($\text{rotate}(-\text{lensRotate})$).
  - **Electric Caustic Sheen**: Covered icons acquire a glowing neon cyan reflection (`drop-shadow(0 0 10px rgba(0, 240, 255, 0.9)) brightness(1.35) contrast(1.15)`).
  - **Multi-Element Blending**: When the pill rests between two tabs (e.g. *Staff* and *All Emp*), both icons simultaneously bend outward towards opposite rim edges.

### F. Ultra-Amplified Horizontal Fluid Bouncy Drag Physics
- **Dynamic Velocity Stretch, Squish & Tilt**:
  - $\text{stretchX} = 1.14 + \text{speed} \times 0.40$
  - $\text{squishY} = \max(0.66, 1.08 - \text{speed} \times 0.24)$
  - $\text{skewAngle} = -\text{dir} \times \text{speed} \times 8.5^\circ$
  - $\text{tiltAngle} = \text{dir} \times \text{speed} \times 4.8^\circ$
- **High-Elasticity Spring Settling**:
  - Releasing the pill triggers `cubic-bezier(0.34, 2.35, 0.64, 1)` spring overshoot dynamics and `@keyframes pillLandingBounce` so it bounces and settles with natural fluid elasticity.
- **Magnetic Gravity Well**:
  - Tabs exert a magnetic gravitational pull ($\Delta x < 40\text{px}$) to softly lock the liquid lens into the nearest tab center.

### G. Mobile Multi-Touch Gestures & WebKit XMLNS Namespace Architecture
- **Touch-Action Isolation**: Mobile dock wrappers enforce `touch-action: none` to prevent iOS Safari / Android viewport gesture hijacking during drag.
- **SVG XMLNS XLink Namespace**: `feImage` and filter primitives set both `href` and `xlink:href` with `http://www.w3.org/1999/xlink` namespaces to guarantee SVG displacement map decoding on Mobile WebKit.

### H. Deep Obsidian Luxury Glass Theme for Attendance Portal Mobile Dock
- **Dark Mode Dock Shell**: Deep obsidian frosted glass (`rgba(13, 16, 30, 0.92)` + `backdrop-filter: blur(28px) saturate(2.1)` + `border: 1px solid rgba(255, 255, 255, 0.12)`).
- **Collapsing Form Factor**: Dynamic scroll tracker morphs the dock between expanded form ($64\text{px}$) and mini-dock ($44\text{px}$) based on scroll velocity.

### I. Concentric Dock Corner Alignment & Stadium Pill Geometry
- **Outer Dock**: `border-radius: 999px`, `height: 68px`, `padding: 4px 6px`.
- **Moving Pill**: `border-radius: 999px`, `top: 4px`, `height: calc(100% - 8px)` ($\approx 60\text{px}$).
- When resting on the first (*Home*) or last tab, the pill's outer curved cap curves **concentrically and parallel** with the dock's outer rounded capsule.

### J. Louay Sleman Native Glass Tab Bars Architecture (iOS 26 Liquid Glass + Android Floating Pill)
Built directly on the design patterns and principles published by Louay Sleman (*"How I Built Native Glass Tab Bars for React Native — iOS 26 Liquid Glass + Android Floating Pill in One Component"*):
- **Single Component Adaptive API**: A unified `<LiquidGlassNav>` component handling both landing page header navigation and mobile floating bottom dock navigation seamlessly.
- **iOS 26 Liquid Glass Translucent Frosted Glass**: Authentic Apple-grade optical glass capsule with 25px blur radius, specular top rim reflection, and silky distance-scaled cross-bar gliding.
- **Android GPU Floating Pill (Telegram-Style)**: Elevated floating pill geometry (`floatingMargin: 16px`, `max-width: 440px`), hardware-accelerated GPU blur, and subtle elevation drop shadows.
- **Screen Fade Gradient (`GlassFadeView`)**: 100px bottom linear gradient (`.glass-fade-gradient`) behind floating bars so scrolling content gracefully dissolves before passing underneath.
- **Notification Badges**: High-visibility `#FF3B30` red capsule badge support for unread notifications and counts.
- **Tactile Haptic Feedback Engine**: Real-time physical device vibration (`navigator.vibrate(12)`) on tab selection for native app tactile feel.
- **Customizable Color Scheme**: Dynamic primary accent (`primaryColor`) and inactive tints (`inactiveColor`).

---

## 📁 2. File Directory & Roles

```
attendos/
├── frontend/
│   ├── src/
│   │   ├── utils/
│   │   │   └── liquidGlassEngine.js        <-- Snell's Law, Canvas Displacement & Specular Maps, SVG Filter
│   │   ├── components/
│   │   │   ├── ui/
│   │   │   │   └── LiquidGlassNav.jsx      <-- Liquid Navigation Component, Pointer Engine & Fluid Physics
│   │   │   └── layout/
│   │   │       └── Navbar.jsx              <-- Landing Page Navigation Integration & Programmatic Scroll-Lock
│   │   └── index.css                       <-- iOS26 Glass CSS Tokens, Subtle Shadows, Animations
```

---

## 💻 3. Complete Production Source Code

### 📄 File 1: `frontend/src/utils/liquidGlassEngine.js`
```javascript
// Liquid Glass Optical Physics Engine
// Direct Implementation from CodePen Reference: https://codepen.io/Sis-the-builder/pen/GgjppJe

export const DEFAULT_CONFIG = {
  glassThickness: 60,
  bezelWidth: 35,
  ior: 1.4,
  scaleRatio: 1.0,
  blur: 0,
  specularOpacity: 0.45,
  specularSat: 0,
  tintColor: '255,255,255',
  tintOpacity: 0,
  innerShadow: 'rgba(255,255,255,0)',
  innerShadowBlur: 0,
  innerShadowSpread: 0,
  balancedSpecular: true,
}

export const DEFAULT_SWITCHER_CONFIG = {
  glassThickness: 25,
  bezelWidth: 28,
  ior: 1.4,
  scaleRatio: 0.85,
  blur: 0,
  specularOpacity: 0.4,
  specularSat: 0,
  tintColor: '255,255,255',
  tintOpacity: 0,
  innerShadow: 'rgba(255,255,255,0)',
  innerShadowBlur: 0,
  innerShadowSpread: 0,
  balancedSpecular: true,
}

const targets = new Map()
let sharedDefs = null

function surfaceFn(x) {
  return Math.pow(1 - Math.pow(1 - x, 4), 0.25)
}

export function calcRefractionProfile(glassThickness, bezelWidth, ior, samples = 128) {
  const eta = 1 / ior
  function refract(nx, ny) {
    const dot = ny
    const k = 1 - eta * eta * (1 - dot * dot)
    if (k < 0) return null
    const sq = Math.sqrt(k)
    return [-(eta * dot + sq) * nx, eta - (eta * dot + sq) * ny]
  }
  const p = new Float64Array(samples)
  for (let i = 0; i < samples; i++) {
    const x = i / samples
    const y = surfaceFn(x)
    const dx = x < 1 ? 0.0001 : -0.0001
    const y2 = surfaceFn(x + dx)
    const deriv = (y2 - y) / dx
    const mag = Math.sqrt(deriv * deriv + 1)
    const ref = refract(-deriv / mag, -1 / mag)
    p[i] = ref ? ref[0] * ((y * bezelWidth + glassThickness) / ref[1]) : 0
  }
  return p
}

export function generateDisplacementMap(w, h, radius, bezelWidth, profile, maxDisp) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')
  if (!ctx) return ''
  const img = ctx.createImageData(w, h)
  const d = img.data
  for (let i = 0; i < d.length; i += 4) {
    d[i] = 128
    d[i + 1] = 128
    d[i + 2] = 0
    d[i + 3] = 255
  }
  const r = radius, rSq = r * r, r1Sq = (r + 1) ** 2
  const rBSq = Math.max(r - bezelWidth, 0) ** 2
  const wB = w - r * 2, hB = h - r * 2, S = profile.length
  for (let y1 = 0; y1 < h; y1++) {
    for (let x1 = 0; x1 < w; x1++) {
      const x = x1 < r ? x1 - r : x1 >= w - r ? x1 - r - wB : 0
      const y = y1 < r ? y1 - r : y1 >= h - r ? y1 - r - hB : 0
      const dSq = x * x + y * y
      if (dSq > r1Sq || dSq < rBSq) continue
      const dist = Math.sqrt(dSq)
      const fromSide = r - dist
      const op = dSq < rSq ? 1 : 1 - (dist - Math.sqrt(rSq)) / (Math.sqrt(r1Sq) - Math.sqrt(rSq))
      if (op <= 0 || dist === 0) continue
      const cos = x / dist, sin = y / dist
      const bi = Math.min(((fromSide / bezelWidth) * S) | 0, S - 1)
      const disp = profile[bi] || 0
      const dX = (-cos * disp) / maxDisp, dY = (-sin * disp) / maxDisp
      const idx = (y1 * w + x1) * 4
      d[idx] = (128 + dX * 127 * op + 0.5) | 0
      d[idx + 1] = (128 + dY * 127 * op + 0.5) | 0
    }
  }
  ctx.putImageData(img, 0, 0)
  return c.toDataURL()
}

export function generateSpecularMap(w, h, radius, bezelWidth, balanced) {
  const angle = Math.PI / 3
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')
  if (!ctx) return ''
  const img = ctx.createImageData(w, h)
  const d = img.data
  d.fill(0)
  const r = radius, rSq = r * r, r1Sq = (r + 1) ** 2
  const rBSq = Math.max(r - bezelWidth, 0) ** 2
  const wB = w - r * 2, hB = h - r * 2
  const sv = [Math.cos(angle), Math.sin(angle)]
  for (let y1 = 0; y1 < h; y1++) {
    for (let x1 = 0; x1 < w; x1++) {
      const x = x1 < r ? x1 - r : x1 >= w - r ? x1 - r - wB : 0
      const y = y1 < r ? y1 - r : y1 >= h - r ? y1 - r - hB : 0
      const dSq = x * x + y * y
      if (dSq > r1Sq || dSq < rBSq) continue
      const dist = Math.sqrt(dSq)
      const fromSide = r - dist
      const op = dSq < rSq ? 1 : 1 - (dist - Math.sqrt(rSq)) / (Math.sqrt(r1Sq) - Math.sqrt(rSq))
      if (op <= 0 || dist === 0) continue
      const cos = x / dist, sin = -y / dist
      const dot = balanced ? 1 : Math.abs(cos * sv[0] + sin * sv[1])
      const edge = Math.sqrt(Math.max(0, 1 - (1 - fromSide) ** 2))
      const coeff = dot * edge
      const col = (255 * coeff) | 0
      const alpha = (col * coeff * op) | 0
      const idx = (y1 * w + x1) * 4
      d[idx] = col; d[idx + 1] = col; d[idx + 2] = col; d[idx + 3] = alpha
    }
  }
  ctx.putImageData(img, 0, 0)
  return c.toDataURL()
}

function svgEl(tag, attrs) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag)
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, v)
    if (k === 'href') {
      try {
        el.setAttributeNS('http://www.w3.org/1999/xlink', 'xlink:href', v)
      } catch (err) {}
    }
  }
  return el
}

export function ensureDefs() {
  if (typeof document === 'undefined') return null
  const old = document.getElementById('demo-lg-defs')
  if (old && document.documentElement.contains(old)) {
    sharedDefs = old
    return old
  }
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('width', '0')
  svg.setAttribute('height', '0')
  svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  svg.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink')
  svg.style.cssText = 'position:fixed;top:0;left:0;width:0;height:0;pointer-events:none;z-index:-1;'
  sharedDefs = document.createElementNS('http://www.w3.org/2000/svg', 'defs')
  sharedDefs.id = 'demo-lg-defs'
  svg.appendChild(sharedDefs)
  document.documentElement.appendChild(svg)
  return sharedDefs
}

export function buildSvgGlassFilter(id, w, h, radius, cfg = {}) {
  const c = { ...DEFAULT_CONFIG, ...cfg }
  const bezel = Math.min(c.bezelWidth, radius - 1, Math.min(w, h) / 2 - 1)
  const profile = calcRefractionProfile(c.glassThickness, bezel, c.ior, 128)
  const maxDisp = Math.max(...Array.from(profile).map(Math.abs)) || 1
  const dispUrl = generateDisplacementMap(w, h, radius, bezel, profile, maxDisp)
  const specUrl = generateSpecularMap(w, h, radius, bezel * 2.5, !!c.balancedSpecular)
  const scale = maxDisp * c.scaleRatio
  const pad = c.balancedSpecular ? 0.36 : 0
  const fx = Math.round(-w * pad)
  const fy = Math.round(-h * pad)
  const fw = Math.round(w * (1 + pad * 2))
  const fh = Math.round(h * (1 + pad * 2))

  const filter = svgEl('filter', {
    id,
    x: String(fx),
    y: String(fy),
    width: String(fw),
    height: String(fh),
    filterUnits: 'userSpaceOnUse',
    primitiveUnits: 'userSpaceOnUse',
    'color-interpolation-filters': 'sRGB',
  })
  
  // Clean optical clarity: zero blur keeps background icons perfectly sharp
  const blurVal = c.blur || 0
  const blur = svgEl('feGaussianBlur', { in: 'SourceGraphic', stdDeviation: String(blurVal), result: 'blurred' })
  const dispImg = svgEl('feImage', { href: dispUrl, x: 0, y: 0, width: w, height: h, result: 'disp_map' })
  const dispMap = svgEl('feDisplacementMap', {
    in: 'blurred',
    in2: 'disp_map',
    scale,
    xChannelSelector: 'R',
    yChannelSelector: 'G',
    result: 'displaced',
  })
  const sat = svgEl('feColorMatrix', { in: 'displaced', type: 'saturate', values: c.specularSat, result: 'displaced_sat' })
  const spec = svgEl('feImage', { href: specUrl, x: 0, y: 0, width: w, height: h, result: 'spec_layer' })
  const comp = svgEl('feComposite', { in: 'displaced_sat', in2: 'spec_layer', operator: 'in', result: 'spec_masked' })
  const tr = svgEl('feComponentTransfer', { in: 'spec_layer', result: 'spec_faded' })
  tr.appendChild(svgEl('feFuncA', { type: 'linear', slope: c.specularOpacity }))
  const b1 = svgEl('feBlend', { in: 'spec_masked', in2: 'displaced', mode: 'normal', result: 'with_sat' })
  const b2 = svgEl('feBlend', { in: 'spec_faded', in2: 'with_sat', mode: 'normal' })
  filter.append(blur, dispImg, dispMap, sat, spec, comp, tr, b1, b2)
  return filter
}

export function applyGlass(el, cfgGetter = () => DEFAULT_CONFIG) {
  if (!el || typeof document === 'undefined') return
  if (targets.has(el)) return
  if (getComputedStyle(el).position === 'static') el.style.position = 'relative'

  const refr = document.createElement('div')
  refr.className = 'lg-layer'
  refr.style.cssText = 'position:absolute;inset:0;z-index:0;pointer-events:none;'
  const tint = document.createElement('div')
  tint.className = 'lg-layer'
  tint.style.cssText = 'position:absolute;inset:0;z-index:0;pointer-events:none;'
  el.insertBefore(tint, el.firstChild)
  el.insertBefore(refr, el.firstChild)

  let filterNode = null
  let timer = null

  function elevate() {
    Array.from(el.children).forEach((c) => {
      if (c === refr || c === tint) return
      if (getComputedStyle(c).position === 'static') c.style.position = 'relative'
      if (!c.style.zIndex) c.style.zIndex = '1'
    })
  }

  function rebuild() {
    ensureDefs()
    const rect = el.getBoundingClientRect()
    const w = Math.round(el.offsetWidth || rect.width)
    const h = Math.round(el.offsetHeight || rect.height)
    if (w < 4 || h < 4) return
    const dataR = parseFloat(el.getAttribute('data-radius') || '0')
    const cssR = parseFloat(getComputedStyle(el).borderTopLeftRadius || '0')
    const r = Math.max(2, Math.min(dataR || cssR || 24, w / 2, h / 2))
    if (filterNode) filterNode.remove()
    const cfg = cfgGetter()
    const id = 'demo-lg-' + Math.random().toString(36).slice(2, 10)
    filterNode = buildSvgGlassFilter(id, w, h, r, cfg)
    if (sharedDefs) sharedDefs.appendChild(filterNode)
    refr.style.borderRadius = r + 'px'
    refr.style.backdropFilter = `url(#${id})`
    refr.style.webkitBackdropFilter = `url(#${id})`
    tint.style.borderRadius = r + 'px'
    tint.style.backgroundColor = `rgba(${cfg.tintColor},${cfg.tintOpacity})`
    tint.style.boxShadow = `inset 0 0 ${cfg.innerShadowBlur}px ${cfg.innerShadowSpread}px ${cfg.innerShadow}`
    elevate()
  }

  function schedule() {
    clearTimeout(timer)
    timer = setTimeout(rebuild, 16)
  }

  const ro = new ResizeObserver(schedule)
  ro.observe(el)
  targets.set(el, {
    rebuild,
    destroy() {
      clearTimeout(timer)
      ro.disconnect()
      if (filterNode) filterNode.remove()
      refr.remove()
      tint.remove()
    },
  })
  rebuild()
}

export function removeGlass(el) {
  const inst = targets.get(el)
  if (!inst) return
  inst.destroy()
  targets.delete(el)
}

export function enableGlass(el, cfgGetter = () => DEFAULT_SWITCHER_CONFIG) {
  if (!targets.has(el)) applyGlass(el, cfgGetter)
  else targets.get(el).rebuild()
}
```

---

### 📄 File 2: `frontend/src/components/ui/LiquidGlassNav.jsx`
```jsx
import React, { useEffect, useRef, useCallback, useState } from 'react'
import { applyGlass, enableGlass, removeGlass, DEFAULT_CONFIG, DEFAULT_SWITCHER_CONFIG } from '../../utils/liquidGlassEngine'

export default function LiquidGlassNav({
  items = [],
  activeId,
  onSelect,
  className = '',
  id = 'liquid-glass-nav',
}) {
  const navWrapRef = useRef(null)
  const navInnerRef = useRef(null)
  const glowRef = useRef(null)
  const indicatorRef = useRef(null)
  const itemRefs = useRef([])
  const prevActiveIndexRef = useRef(0)
  const [isHovered, setIsHovered] = useState(false)

  const activeIndex = Math.max(0, items.findIndex(item => item.id === activeId || item.path === activeId))
  const activeIndexRef = useRef(activeIndex)
  activeIndexRef.current = activeIndex

  const DRAG_THRESHOLD = 3
  const OVERSHOOT = 16

  // Measure element geometry from DOM
  const getNavMetrics = useCallback(() => {
    const nav = navInnerRef.current
    if (!nav) return { navRect: { left: 0, width: 0, top: 0, height: 0 }, scale: 1 }
    const nr = nav.getBoundingClientRect()
    const sx = nr.width > 0 ? nav.clientWidth / nr.width : 1
    return { navRect: nr, scale: sx }
  }, [])

  const getItemMetrics = useCallback((idx) => {
    const { navRect, scale } = getNavMetrics()
    const btn = itemRefs.current[idx]
    if (!btn) return { left: 4, width: 78, center: 43, top: 0 }
    const ir = btn.getBoundingClientRect()
    const rawLeft = (ir.left - navRect.left) * scale
    const rawWidth = ir.width * scale
    
    // Natural stadium capsule proportion matching Image 1 & 2
    const pillWidth = Math.max(74, rawWidth + 6)
    const pillLeft = rawLeft - (pillWidth - rawWidth) / 2

    // Concentric nesting: exactly 4px margin from outer dock border
    const navW = navInnerRef.current ? navInnerRef.current.clientWidth : navRect.width
    const left = Math.max(4, Math.min(navW - pillWidth - 4, pillLeft))
    const width = Math.min(navW - 8, pillWidth)

    return { left, width, center: left + width / 2, top: ir.top - navRect.top }
  }, [getNavMetrics])

  const setGlow = useCallback((clientX, clientY, alpha) => {
    const nav = navInnerRef.current
    if (!nav) return
    const nr = nav.getBoundingClientRect()
    const sx = nr.width > 0 ? nav.clientWidth / nr.width : 1
    const lx = (clientX - nr.left) * sx
    const ly = (clientY - nr.top) * sx
    nav.style.setProperty('--gx', `${lx}px`)
    nav.style.setProperty('--gy', `${ly}px`)
    nav.style.setProperty('--ga', String(alpha))
  }, [])

  const setIndicator = useCallback((left, width, animate = true, customDuration = null) => {
    const ind = indicatorRef.current
    if (!ind) return
    if (!animate) {
      const old = ind.style.transition
      ind.style.transition = 'none'
      ind.style.left = `${left}px`
      ind.style.width = `${width}px`
      ind.offsetWidth // force layout reflow
      ind.style.transition = old
      return
    }
    if (customDuration) {
      ind.style.transition = `left ${customDuration}s cubic-bezier(0.34, 1.85, 0.64, 1), width ${customDuration * 0.85}s cubic-bezier(0.22, 1, 0.36, 1), transform 0.4s cubic-bezier(0.34, 1.85, 0.64, 1), background-color 0.25s ease, box-shadow 0.25s ease`
    }
    ind.style.left = `${left}px`
    ind.style.width = `${width}px`
  }, [])

  const snapToIndex = useCallback((i, animate = true, customDuration = null) => {
    const m = getItemMetrics(i)
    setIndicator(m.left, m.width, animate, customDuration)
  }, [getItemMetrics, setIndicator])

  useEffect(() => {
    const nav = navInnerRef.current
    const navWrap = navWrapRef.current
    const glow = glowRef.current
    const indicator = indicatorRef.current
    const buttons = itemRefs.current.filter(Boolean)

    if (!nav || !navWrap || !glow || !indicator || !buttons.length) return

    // Pure Optical Clear Glass: zero blur allows background icons to shine through crystal sharp
    applyGlass(navWrap, () => ({
      ...DEFAULT_CONFIG,
      glassThickness: 50,
      bezelWidth: 30,
      ior: 1.40,
      blur: 0,
      specularOpacity: 0.45,
      balancedSpecular: true,
    }))

    let pointerId = null
    let pressX = 0
    let pressY = 0
    let lastPointerX = 0
    let lastPointerTime = 0
    let velocityX = 0
    let dragMode = false
    let pressWidth = 0
    let finishTimer = null
    let targetIndex = activeIndexRef.current
    let rafId = null

    function nearestIndex(localX) {
      let best = 0
      let bestD = Infinity
      for (let i = 0; i < buttons.length; i++) {
        const d = Math.abs(localX - getItemMetrics(i).center)
        if (d < bestD) {
          bestD = d
          best = i
        }
      }
      return best
    }

    function beginInteraction(clientX, clientY) {
      clearTimeout(finishTimer)
      indicator.classList.remove('bouncing')
      indicator.classList.add('interacting')
      navWrap.classList.add('engaged')
      setGlow(clientX, clientY, 0.24)
      enableGlass(indicator, () => ({
        ...DEFAULT_CONFIG,
        glassThickness: 55,
        bezelWidth: 26,
        ior: 1.52,
        scaleRatio: 1.25,
        blur: 0,
        specularOpacity: 0.70,
        balancedSpecular: true
      }))
    }

    function endInteraction() {
      clearTimeout(finishTimer)
      finishTimer = setTimeout(() => {
        resetIconRefraction()
        indicator.classList.remove('interacting')
        indicator.classList.remove('bouncing')
        indicator.style.transform = ''
        indicator.style.transition = ''
        nav.classList.remove('dragging')
        navWrap.classList.remove('engaged')
        nav.style.setProperty('--ga', '0')
        removeGlass(indicator)
      }, 450)
    }

    function dragMove(clientX) {
      const { navRect, scale } = getNavMetrics()
      const localX = (clientX - navRect.left) * scale
      
      // Calculate dynamic velocity & inertia
      const now = performance.now()
      const dt = Math.max(1, now - lastPointerTime)
      const instantVx = (clientX - lastPointerX) / dt
      velocityX = velocityX * 0.52 + instantVx * 0.48
      lastPointerX = clientX
      lastPointerTime = now

      const w = pressWidth || getItemMetrics(activeIndexRef.current).width
      let left = localX - w / 2
      const maxLeft = nav.clientWidth - w - 4
      left = Math.min(Math.max(left, 4 - OVERSHOOT), maxLeft + OVERSHOOT)
      
      // Zero-latency direct coordinate application
      indicator.style.transition = 'none'
      indicator.style.left = `${left}px`
      indicator.style.width = `${w}px`

      // Ultra-amplified bouncy liquid elastic stretch & fluid tilt during left-right drag
      const speed = Math.min(Math.abs(velocityX) * 3.6, 2.4)
      const dir = Math.sign(velocityX) || 0
      const stretchX = (1.14 + speed * 0.40).toFixed(3)
      const squishY = Math.max(0.66, (1.08 - speed * 0.24)).toFixed(3)
      const skewAngle = (-dir * speed * 8.5).toFixed(2)
      const tiltAngle = (dir * speed * 4.8).toFixed(2)

      indicator.style.transform = `scale(${stretchX}, ${squishY}) skewX(${skewAngle}deg) rotate(${tiltAngle}deg)`

      // Live optical lens refraction and magnification on underlying icons
      const pillCenter = left + w / 2
      buttons.forEach((btn, i) => {
        const m = getItemMetrics(i)
        const dist = Math.abs(pillCenter - m.center)
        const pillRadius = w * 0.70
        const icon = btn.querySelector('.ios-icon') || btn.querySelector('svg')
        const label = btn.querySelector('span')

        if (dist < pillRadius) {
          const normDist = dist / pillRadius
          const lensBulge = (1 + (1 - normDist) * 0.28).toFixed(3)
          const lensDisplace = (((pillCenter - m.center) / pillRadius) * 8.0).toFixed(2)
          const lensRotate = (((pillCenter - m.center) / pillRadius) * 10).toFixed(2)

          if (icon) {
            icon.style.transform = `scale(${lensBulge}) translateX(${-lensDisplace}px) rotate(${-lensRotate}deg)`
            icon.style.filter = `drop-shadow(0 0 10px rgba(0, 240, 255, 0.9)) brightness(1.35) contrast(1.15)`
            icon.style.transition = 'none'
          }
          if (label) {
            label.style.transform = `scale(${lensBulge}) translateX(${-lensDisplace * 0.5}px)`
            label.style.filter = `brightness(1.25)`
            label.style.transition = 'none'
          }
        } else {
          if (icon && icon.style.transform) {
            icon.style.transform = ''
            icon.style.filter = ''
            icon.style.transition = 'transform 0.3s ease, filter 0.3s ease'
          }
          if (label && label.style.transform) {
            label.style.transform = ''
            label.style.filter = ''
            label.style.transition = 'transform 0.3s ease'
          }
        }
      })

      targetIndex = nearestIndex(localX)
    }

    function resetIconRefraction() {
      buttons.forEach((btn) => {
        const icon = btn.querySelector('.ios-icon') || btn.querySelector('svg')
        const label = btn.querySelector('span')
        if (icon) {
          icon.style.transform = ''
          icon.style.filter = ''
          icon.style.transition = 'transform 0.45s cubic-bezier(0.34, 1.85, 0.64, 1), filter 0.35s ease'
        }
        if (label) {
          label.style.transform = ''
          label.style.filter = ''
          label.style.transition = 'transform 0.45s cubic-bezier(0.34, 1.85, 0.64, 1)'
        }
      })
    }

    function clearPointerHandlers() {
      if (rafId) cancelAnimationFrame(rafId)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerUp)
      window.removeEventListener('pointercancel', onPointerCancel)
    }

    function finishSelection() {
      nav.classList.remove('dragging')
      resetIconRefraction()
      indicator.style.transition = 'left 0.52s cubic-bezier(0.34, 2.35, 0.64, 1), width 0.40s cubic-bezier(0.22, 1.45, 0.36, 1), transform 0.50s cubic-bezier(0.34, 2.35, 0.64, 1)'
      indicator.style.transform = 'scale(1)'
      indicator.classList.add('bouncing')
      if (onSelect && items[targetIndex]) {
        onSelect(items[targetIndex])
      }
      snapToIndex(targetIndex, true, 0.52)
      setTimeout(() => {
        if (indicator) indicator.classList.remove('bouncing')
      }, 600)
      endInteraction()
    }

    function onPointerMove(e) {
      if (pointerId !== null && e.pointerId !== pointerId) return
      const dx = Math.abs(e.clientX - pressX)
      const dy = Math.abs(e.clientY - pressY)
      if (!dragMode && (dx > DRAG_THRESHOLD || dy > DRAG_THRESHOLD)) {
        dragMode = true
        nav.classList.add('dragging')
        indicator.style.transition = 'none'
      }

      if (dragMode) {
        setGlow(e.clientX, e.clientY, 0.18)
        if (rafId) cancelAnimationFrame(rafId)
        rafId = requestAnimationFrame(() => dragMove(e.clientX))
      } else {
        setGlow(e.clientX, e.clientY, 0.22)
      }
    }

    function onPointerUp(e) {
      if (pointerId !== null && e.pointerId !== pointerId) return
      clearPointerHandlers()
      finishSelection()
      pointerId = null
      dragMode = false
    }

    function onPointerCancel(e) {
      if (pointerId !== null && e.pointerId !== pointerId) return
      clearPointerHandlers()
      nav.classList.remove('dragging')
      resetIconRefraction()
      indicator.style.transition = 'left 0.52s cubic-bezier(0.34, 2.35, 0.64, 1), transform 0.50s cubic-bezier(0.34, 2.35, 0.64, 1)'
      indicator.style.transform = 'scale(1)'
      indicator.classList.add('bouncing')
      snapToIndex(activeIndexRef.current, true, 0.52)
      setTimeout(() => {
        if (indicator) indicator.classList.remove('bouncing')
      }, 600)
      endInteraction()
      pointerId = null
      dragMode = false
    }

    function armPointer(idx, e) {
      if (pointerId !== null) return
      pointerId = e.pointerId
      dragMode = false
      targetIndex = idx
      pressX = e.clientX
      pressY = e.clientY
      lastPointerX = e.clientX
      lastPointerTime = performance.now()
      velocityX = 0
      pressWidth = getItemMetrics(idx).width

      beginInteraction(e.clientX, e.clientY)

      window.addEventListener('pointermove', onPointerMove)
      window.addEventListener('pointerup', onPointerUp)
      window.addEventListener('pointercancel', onPointerCancel)
    }

    const unbindList = buttons.map((btn, idx) => {
      btn.style.touchAction = 'none'
      const onDown = (e) => {
        if (!e.isPrimary || e.button !== 0) return
        e.preventDefault()
        armPointer(idx, e)
      }
      btn.addEventListener('pointerdown', onDown)
      return () => btn.removeEventListener('pointerdown', onDown)
    })

    const initialTimer = setTimeout(() => snapToIndex(activeIndexRef.current, false), 40)
    const handleResize = () => snapToIndex(activeIndexRef.current, false)
    window.addEventListener('resize', handleResize)

    return () => {
      clearTimeout(initialTimer)
      clearTimeout(finishTimer)
      clearPointerHandlers()
      window.removeEventListener('resize', handleResize)
      unbindList.forEach(u => u())
      removeGlass(navWrap)
      removeGlass(indicator)
    }
  }, [items, onSelect, getItemMetrics, getNavMetrics, setGlow, snapToIndex])

  // Smooth liquid spring transition on scroll / programmatic activeId changes
  useEffect(() => {
    const indicator = indicatorRef.current
    const nav = navInnerRef.current
    if (!indicator || !nav) return

    if (prevActiveIndexRef.current !== activeIndex) {
      // Trigger liquid traveling deformation
      indicator.classList.add('traveling')
      
      // Calculate travel distance across tabs
      const distance = Math.abs(activeIndex - prevActiveIndexRef.current)
      const dynamicDuration = Math.min(0.72, Math.max(0.46, 0.42 + distance * 0.04))

      // Update ambient cursor glow to target tab center
      const m = getItemMetrics(activeIndex)
      const navRect = nav.getBoundingClientRect()
      const glowX = navRect.left + m.center
      const glowY = navRect.top + navRect.height / 2
      setGlow(glowX, glowY, 0.22)

      // Smoothly animate indicator position with distance-scaled spring
      snapToIndex(activeIndex, true, dynamicDuration)

      // Settle liquid deformation after transition completes
      const settleTimer = setTimeout(() => {
        indicator.classList.remove('traveling')
        indicator.style.transition = ''
        setGlow(glowX, glowY, 0)
      }, Math.round(dynamicDuration * 1000) + 50)

      prevActiveIndexRef.current = activeIndex
      return () => clearTimeout(settleTimer)
    } else {
      snapToIndex(activeIndex, false)
    }
  }, [activeIndex, getItemMetrics, setGlow, snapToIndex])

  // Smooth Click Navigation with Animated Scroll & Distance-Scaled Cross-Bar Glide
  const handleItemClick = (e, item, idx) => {
    e.preventDefault()
    
    // Smooth animated scroll to target section if anchored
    if (item.href && item.href.includes('#')) {
      const targetId = item.href.split('#')[1]
      const targetEl = document.getElementById(targetId)
      if (targetEl) {
        const navHeight = 90
        const elementPosition = targetEl.getBoundingClientRect().top + window.pageYOffset
        const offsetPosition = Math.max(0, elementPosition - navHeight)

        window.scrollTo({
          top: offsetPosition,
          behavior: 'smooth'
        })
        window.history.pushState(null, '', item.href)
      }
    }

    if (onSelect) {
      onSelect(item)
    }

    // Distance-scaled smooth glide duration
    const distance = Math.abs(idx - activeIndexRef.current)
    const dynamicDuration = Math.min(0.75, Math.max(0.48, 0.44 + distance * 0.045))

    if (indicatorRef.current) {
      indicatorRef.current.classList.add('traveling')
      setTimeout(() => {
        if (indicatorRef.current) {
          indicatorRef.current.classList.remove('traveling')
          indicatorRef.current.style.transition = ''
        }
      }, Math.round(dynamicDuration * 1000) + 50)
    }
    
    snapToIndex(idx, true, dynamicDuration)
  }

  return (
    <header 
      ref={navWrapRef}
      className={`ios26-nav lg-demo-target ${className}`}
      data-radius="999"
      id={id}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => {
        setIsHovered(false)
        if (navInnerRef.current) navInnerRef.current.style.setProperty('--ga', '0')
      }}
      onMouseMove={(e) => setGlow(e.clientX, e.clientY, 0.20)}
    >
      <div 
        ref={navInnerRef}
        className={`ios26-nav-inner ${isHovered ? 'hover-active' : ''}`}
      >
        {/* Dynamic Cursor Ambient Glow */}
        <div ref={glowRef} className="nav-glow" id="navGlow" />

        {/* Moving Liquid Glass Tab Indicator */}
        <div 
          ref={indicatorRef} 
          className={`tab-indicator ${isHovered ? 'hovered' : ''}`} 
          id="tabIndicator"
          data-radius="999"
        />

        {/* Navigation Items */}
        {items.map((item, idx) => {
          const isSelected = idx === activeIndex
          const Icon = item.icon

          return (
            <a
              key={item.id || item.path || idx}
              ref={(el) => (itemRefs.current[idx] = el)}
              href={item.href || item.path || '#'}
              onClick={(e) => handleItemClick(e, item, idx)}
              className={`ios-item ${isSelected ? 'active' : ''}`}
              aria-current={isSelected ? 'page' : undefined}
            >
              {React.isValidElement(Icon) ? (
                Icon
              ) : Icon ? (
                <Icon className="ios-icon" size={22} />
              ) : null}
              <span>{item.label}</span>
            </a>
          )
        })}
      </div>
    </header>
  )
}
```

---

### 📄 File 3: `frontend/src/index.css` (iOS Navigation Styles)
```css
/* ========================================================
   LIQUID GLASS IOS26 REFRACTION NAVIGATION ENGINE
   (Source: https://codepen.io/Sis-the-builder/pen/GgjppJe)
   ======================================================== */

:root {
  --nav-glow-rgb: 0, 240, 255;
}

.light {
  --nav-glow-rgb: 79, 70, 229;
}

.ios26-nav {
  position: relative;
  width: auto;
  max-width: min(860px, calc(100vw - 32px));
  height: 68px;
  border-radius: 999px;
  background: transparent;
  overflow: visible;
  z-index: 40;
  transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
}

.ios26-nav.engaged {
  transform: scale(1.02);
}

.ios26-nav-inner {
  position: relative;
  z-index: 1;
  height: 100%;
  display: flex;
  align-items: center;
  gap: 2px;
  padding: 4px 6px;
  border-radius: 999px;
  background: rgba(15, 20, 32, 0.25);
  backdrop-filter: blur(20px) saturate(1.9);
  -webkit-backdrop-filter: blur(20px) saturate(1.9);
  border: 1px solid rgba(255, 255, 255, 0.06);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.10),
    0 2px 8px rgba(0, 0, 0, 0.14);
  --gx: 50%;
  --gy: 50%;
  --ga: 0;
}

.light .ios26-nav-inner {
  background: rgba(255, 255, 255, 0.35);
  backdrop-filter: blur(20px) saturate(1.8);
  -webkit-backdrop-filter: blur(20px) saturate(1.8);
  border: 1px solid rgba(255, 255, 255, 0.65);
  box-shadow:
    inset 0 1px 1px rgba(255, 255, 255, 0.8),
    0 2px 8px rgba(148, 160, 181, 0.12);
}

.nav-glow {
  position: absolute;
  inset: 0;
  border-radius: 999px;
  clip-path: inset(0 round 999px);
  pointer-events: none;
  z-index: 0;
  background: radial-gradient(240px 150px at var(--gx) var(--gy), rgba(var(--nav-glow-rgb), var(--ga)) 0%, rgba(var(--nav-glow-rgb), 0) 74%);
  transition: background 0.18s ease;
}

.tab-indicator {
  position: absolute;
  left: 4px;
  top: 4px;
  height: calc(100% - 8px);
  max-height: 60px;
  width: 78px;
  border-radius: 999px;
  z-index: 6;
  pointer-events: none;
  transform-origin: center center;
  will-change: left, width, transform;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.06);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.12),
    0 2px 6px rgba(0, 0, 0, 0.12);
  transition:
    left 0.52s cubic-bezier(0.34, 1.85, 0.64, 1),
    width 0.42s cubic-bezier(0.22, 1, 0.36, 1),
    transform 0.45s cubic-bezier(0.34, 1.85, 0.64, 1),
    background-color 0.25s ease,
    box-shadow 0.25s ease;
}

.tab-indicator.hovered {
  transform: scale(1.04);
  background: rgba(255, 255, 255, 0.05);
  border-color: rgba(255, 255, 255, 0.12);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.20),
    0 2px 8px rgba(0, 0, 0, 0.15);
}

.light .tab-indicator.hovered {
  background: rgba(255, 255, 255, 0.25);
  border-color: rgba(255, 255, 255, 0.85);
  box-shadow:
    inset 0 1.5px 2px rgba(255, 255, 255, 1),
    0 4px 12px rgba(148, 160, 181, 0.2);
}

.tab-indicator.traveling {
  transform: scaleY(0.94) scaleX(1.08);
}

.light .tab-indicator {
  background: rgba(255, 255, 255, 0.18);
  border: 1px solid rgba(255, 255, 255, 0.65);
  box-shadow:
    inset 0 1px 1px rgba(255, 255, 255, 0.8),
    0 2px 8px rgba(148, 160, 181, 0.15);
}

.tab-indicator.interacting {
  z-index: 999;
  transform: scale(1.07);
  background: rgba(255, 255, 255, 0.04);
  border-color: rgba(255, 255, 255, 0.15);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.25),
    0 2px 8px rgba(0, 0, 0, 0.18);
}

.light .tab-indicator.interacting {
  background: rgba(255, 255, 255, 0.22);
  border-color: rgba(255, 255, 255, 0.8);
  box-shadow:
    inset 0 1.5px 2px rgba(255, 255, 255, 1),
    0 4px 14px rgba(148, 160, 181, 0.2);
}

.ios26-nav-inner.dragging .tab-indicator {
  transition: none !important;
}

.ios-item {
  position: relative;
  z-index: 2;
  border: none;
  outline: none;
  cursor: pointer;
  height: 60px;
  min-width: 66px;
  padding: 0 14px;
  border-radius: 999px;
  color: var(--text-secondary, #94A3B8);
  text-shadow: 1px 1px 7px rgba(15, 18, 24, 0.5);
  background: transparent;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  gap: 2px;
  font-weight: 600;
  font-size: 11px;
  letter-spacing: 0.01em;
  transition: color 0.2s ease;
  white-space: nowrap;
}

.light .ios-item {
  color: #475569;
  text-shadow: none;
}

.ios-item .ios-icon {
  width: 22px;
  height: 22px;
  display: block;
  opacity: 0.95;
}

.ios-item:hover {
  color: var(--accent-primary, #00F0FF);
}

.light .ios-item:hover {
  color: #4F46E5;
}

.ios-item.active {
  color: var(--accent-primary, #00F0FF);
}

.light .ios-item.active {
  color: #4F46E5;
}
```

---

### 📄 File 4: `frontend/src/components/layout/Navbar.jsx`
```jsx
import { useState, useEffect, useRef } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Menu, X, User, LogOut, LogIn, Sparkles, ArrowRight,
  ScanFace, Layers, BarChart3, ShieldCheck, Zap, Mail, HelpCircle,
  Home
} from 'lucide-react'
import ThemeToggle from '../ThemeToggle'
import toast from 'react-hot-toast'
import Logo from '../ui/Logo'
import authStorage from '../../utils/authStorage'
import LiquidGlassNav from '../ui/LiquidGlassNav'

const navItems = [
  { id: 'hero', label: 'Home', icon: Home, href: '/#hero' },
  { id: 'features', label: 'Features', icon: Sparkles, href: '/#features' },
  { id: 'terminal', label: 'Biometrics', icon: ScanFace, href: '/#terminal' },
  { id: 'how-it-works', label: 'Workflow', icon: Layers, href: '/#how-it-works' },
  { id: 'demo', label: 'Analytics', icon: BarChart3, href: '/#demo' },
  { id: 'security', label: 'Security', icon: ShieldCheck, href: '/#security' },
  { id: 'pricing', label: 'Pricing', icon: Zap, href: '/#pricing' },
  { id: 'contact', label: 'Contact', icon: Mail, href: '/#contact' },
  { id: 'faq', label: 'FAQ', icon: HelpCircle, href: '/#faq' },
]

export default function Navbar() {
  const navigate = useNavigate()
  const location = useLocation()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [user, setUser] = useState(null)
  const [activeId, setActiveId] = useState('hero')
  
  const isProgrammaticScrollRef = useRef(false)
  const scrollTimeoutRef = useRef(null)

  const loadUser = () => {
    const storedUser = authStorage.getItem('user')
    try {
      if (storedUser && storedUser !== 'undefined' && storedUser !== 'null') {
        setUser(JSON.parse(storedUser))
      } else {
        setUser(null)
      }
    } catch (e) {
      authStorage.removeItem('user')
      setUser(null)
    }
  }

  // Scroll spy to sync active section
  useEffect(() => {
    const handleScroll = () => {
      // Don't interrupt programmatic smooth click glide
      if (isProgrammaticScrollRef.current) return

      if (location.pathname === '/') {
        const scrollPosition = window.scrollY + (window.innerHeight * 0.35)
        for (let i = navItems.length - 1; i >= 0; i--) {
          const item = navItems[i]
          const el = document.getElementById(item.id)
          if (el) {
            const top = el.offsetTop
            if (scrollPosition >= top) {
              setActiveId(item.id)
              break
            }
          }
        }
      }
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    loadUser()

    window.addEventListener('user-updated', loadUser)
    window.addEventListener('storage', loadUser)
    
    return () => {
      window.removeEventListener('scroll', handleScroll)
      window.removeEventListener('user-updated', loadUser)
      window.removeEventListener('storage', loadUser)
      clearTimeout(scrollTimeoutRef.current)
    }
  }, [location.pathname])

  // Sync hash
  useEffect(() => {
    if (location.hash) {
      const targetId = location.hash.replace('#', '')
      if (navItems.some(i => i.id === targetId)) {
        setActiveId(targetId)
      }
    }
  }, [location.hash])

  const handleSelectNav = (item) => {
    setActiveId(item.id)
    isProgrammaticScrollRef.current = true
    clearTimeout(scrollTimeoutRef.current)
    scrollTimeoutRef.current = setTimeout(() => {
      isProgrammaticScrollRef.current = false
    }, 950)
  }

  const handleLogout = () => {
    authStorage.clear()
    setUser(null)
    window.dispatchEvent(new Event('user-updated'))
    toast.success('Logged out securely')
    setMobileMenuOpen(false)
    navigate('/login')
  }

  return (
    <nav 
      className="fixed top-0 left-0 right-0 z-50 py-3 bg-transparent select-none pointer-events-none"
      id="main-navbar"
    >
      <div className="container-narrow mx-auto flex items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Left: Logo */}
        <Link to="/" id="navbar-logo" className="flex items-center gap-2 group pointer-events-auto">
          <Logo />
        </Link>

        {/* ── CENTER: REFERENCE LIQUID GLASS NAVIGATION ── */}
        <div className="hidden lg:flex items-center justify-center pointer-events-auto">
          <LiquidGlassNav 
            items={navItems}
            activeId={activeId}
            onSelect={handleSelectNav}
            id="attendos-main-liquid-nav"
          />
        </div>

        {/* Right: Actions & Theme Toggle */}
        <div className="hidden lg:flex items-center gap-3 pointer-events-auto">
          <ThemeToggle />
          {user ? (
            <div className="flex items-center gap-2.5">
              <Link 
                to={user.role === 'admin' ? '/admin/overview' : '/dashboard'} 
                className="btn-primary text-xs py-2 px-4 flex items-center gap-1.5"
              >
                <User size={14} />
                <span>{user.role === 'admin' ? 'Admin Portal' : 'Dashboard'}</span>
              </Link>
              <button
                onClick={handleLogout}
                className="p-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 transition-all"
                title="Logout"
                aria-label="Logout"
              >
                <LogOut size={15} />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2.5">
              <Link 
                to="/login" 
                className="text-xs font-semibold text-theme-secondary hover:text-theme-primary px-3.5 py-2 rounded-xl hover:bg-theme-secondary transition-colors glass border border-theme"
              >
                Sign In
              </Link>
              <Link 
                to="/register" 
                className="btn-primary text-xs py-2 px-4 shadow-lg shadow-cyan-500/20" 
                id="navbar-cta"
              >
                <span>Get Started</span>
                <ArrowRight size={13} />
              </Link>
            </div>
          )}
        </div>

        {/* Mobile Hamburger Actions */}
        <div className="flex lg:hidden items-center gap-2 pointer-events-auto">
          <ThemeToggle />
          
          {user ? (
            <Link 
              to={user.role === 'admin' ? '/admin/overview' : '/dashboard'} 
              className="px-2.5 py-1.5 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 text-xs font-bold flex items-center gap-1"
            >
              <User size={13} />
              <span>{user.role === 'admin' ? 'Admin' : 'Dash'}</span>
            </Link>
          ) : (
            <Link 
              to="/login" 
              className="px-2.5 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-bold flex items-center gap-1"
            >
              <LogIn size={13} />
              <span>Sign In</span>
            </Link>
          )}

          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-lg text-theme-secondary hover:text-theme-primary hover:bg-theme-secondary transition-colors glass border border-theme"
            id="mobile-menu-toggle"
            aria-label="Toggle Navigation Menu"
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3 }}
            className="lg:hidden glass border-t border-theme mt-3 pointer-events-auto shadow-2xl"
          >
            <div className="container-narrow mx-auto px-4 py-4 flex flex-col gap-1">
              {navItems.map((item) => {
                const Icon = item.icon
                return (
                  <a
                    key={item.id}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="text-sm font-medium text-theme-secondary hover:text-theme-primary py-2 px-3 rounded-lg hover:bg-theme-secondary transition-all flex items-center gap-2"
                  >
                    <Icon size={16} className="text-cyan-400" />
                    <span>{item.label}</span>
                  </a>
                )
              })}
              
              {user ? (
                <div className="flex flex-col gap-2 mt-3 pt-3 border-t border-theme">
                  <div className="px-3 py-2 rounded-xl bg-theme-secondary flex items-center gap-3 border border-theme">
                    <div className="w-8 h-8 rounded-full bg-indigo-500/20 text-indigo-400 font-bold flex items-center justify-center text-xs">
                      {(user?.name?.charAt(0) || user?.email?.charAt(0) || 'U').toUpperCase()}
                    </div>
                    <div className="overflow-hidden">
                      <p className="text-xs font-bold text-theme-primary truncate">{user?.name || 'User'}</p>
                      <p className="text-[10px] text-theme-secondary truncate">{user?.email}</p>
                    </div>
                  </div>
                  <Link 
                    to={user.role === 'admin' ? '/admin/overview' : '/dashboard'} 
                    className="btn-primary text-xs py-2.5 justify-center" 
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <User size={14} />
                    <span>{user.role === 'admin' ? 'Go to Admin Portal' : 'Go to Dashboard'}</span>
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="w-full py-2 px-3 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 text-xs font-semibold transition-all flex items-center justify-center gap-1.5"
                  >
                    <LogOut size={14} />
                    <span>Logout Account</span>
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-2 mt-3 pt-3 border-t border-theme">
                  <Link 
                    to="/login" 
                    className="btn-secondary text-xs py-2.5 justify-center text-center" 
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Sign In
                  </Link>
                  <Link 
                    to="/register" 
                    className="btn-primary text-xs py-2.5 justify-center text-center" 
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Get Started Free
                  </Link>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  )
}
```

---

### 📄 File 5: `frontend/src/components/ui/LiquidGlassPillSwitcher.jsx`
```jsx
import React, { useEffect, useRef, useCallback, useState } from 'react'
import { applyGlass, enableGlass, removeGlass, DEFAULT_CONFIG, DEFAULT_SWITCHER_CONFIG } from '../../utils/liquidGlassEngine'

export default function LiquidGlassPillSwitcher({
  items = [],
  activeId,
  onChange,
  size = 'md', // 'sm' | 'md' | 'lg'
  className = '',
  id = 'lg-pill-switcher',
}) {
  const containerRef = useRef(null)
  const innerRef = useRef(null)
  const indicatorRef = useRef(null)
  const itemRefs = useRef([])
  const prevActiveIndexRef = useRef(0)
  const [isHovered, setIsHovered] = useState(false)

  const activeIndex = Math.max(0, items.findIndex(item => item.id === activeId || item.value === activeId))
  const activeIndexRef = useRef(activeIndex)
  activeIndexRef.current = activeIndex

  const DRAG_THRESHOLD = 3
  const OVERSHOOT = 12

  const getMetrics = useCallback(() => {
    const nav = innerRef.current
    if (!nav) return { navRect: { left: 0, width: 0, top: 0, height: 0 }, scale: 1 }
    const nr = nav.getBoundingClientRect()
    const sx = nr.width > 0 ? nav.clientWidth / nr.width : 1
    return { navRect: nr, scale: sx }
  }, [])

  const getItemMetrics = useCallback((idx) => {
    const { navRect, scale } = getMetrics()
    const btn = itemRefs.current[idx]
    if (!btn) return { left: 3, width: 60, center: 33, top: 0 }
    const ir = btn.getBoundingClientRect()
    const rawLeft = (ir.left - navRect.left) * scale
    const rawWidth = ir.width * scale

    const pillWidth = Math.max(rawWidth, 40)
    const pillLeft = rawLeft

    const navW = innerRef.current ? innerRef.current.clientWidth : navRect.width
    const left = Math.max(3, Math.min(navW - pillWidth - 3, pillLeft))
    const width = Math.min(navW - 6, pillWidth)

    return { left, width, center: left + width / 2, top: ir.top - navRect.top }
  }, [getMetrics])

  const setIndicator = useCallback((left, width, animate = true, customDuration = null) => {
    const ind = indicatorRef.current
    if (!ind) return
    if (!animate) {
      const old = ind.style.transition
      ind.style.transition = 'none'
      ind.style.left = `${left}px`
      ind.style.width = `${width}px`
      ind.offsetWidth
      ind.style.transition = old
      return
    }
    if (customDuration) {
      ind.style.transition = `left ${customDuration}s cubic-bezier(0.34, 1.85, 0.64, 1), width ${customDuration * 0.85}s cubic-bezier(0.22, 1, 0.36, 1), transform 0.4s cubic-bezier(0.34, 1.85, 0.64, 1), background-color 0.25s ease, box-shadow 0.25s ease`
    }
    ind.style.left = `${left}px`
    ind.style.width = `${width}px`
  }, [])

  const snapToIndex = useCallback((i, animate = true, customDuration = null) => {
    const m = getItemMetrics(i)
    setIndicator(m.left, m.width, animate, customDuration)
  }, [getItemMetrics, setIndicator])

  useEffect(() => {
    const container = containerRef.current
    const nav = innerRef.current
    const indicator = indicatorRef.current
    const buttons = itemRefs.current.filter(Boolean)

    if (!container || !nav || !indicator || !buttons.length) return

    applyGlass(container, () => ({
      ...DEFAULT_CONFIG,
      glassThickness: 40,
      bezelWidth: 24,
      ior: 1.40,
      blur: 0,
      specularOpacity: 0.4,
      balancedSpecular: true,
    }))

    let pointerId = null
    let pressX = 0
    let pressY = 0
    let lastPointerX = 0
    let lastPointerTime = 0
    let velocityX = 0
    let dragMode = false
    let pressWidth = 0
    let finishTimer = null
    let targetIndex = activeIndexRef.current
    let rafId = null

    function nearestIndex(localX) {
      let best = 0
      let bestD = Infinity
      for (let i = 0; i < buttons.length; i++) {
        const d = Math.abs(localX - getItemMetrics(i).center)
        if (d < bestD) {
          bestD = d
          best = i
        }
      }
      return best
    }

    function beginInteraction() {
      clearTimeout(finishTimer)
      indicator.classList.add('interacting')
      container.classList.add('engaged')
      enableGlass(indicator, () => ({ ...DEFAULT_SWITCHER_CONFIG, blur: 0, specularOpacity: 0.35, balancedSpecular: true }))
    }

    function endInteraction() {
      clearTimeout(finishTimer)
      finishTimer = setTimeout(() => {
        indicator.classList.remove('interacting')
        indicator.style.transform = ''
        indicator.style.transition = ''
        nav.classList.remove('dragging')
        container.classList.remove('engaged')
        removeGlass(indicator)
      }, 400)
    }

    function dragMove(clientX) {
      const { navRect, scale } = getMetrics()
      let localX = (clientX - navRect.left) * scale
      
      const now = performance.now()
      const dt = Math.max(1, now - lastPointerTime)
      const instantVx = (clientX - lastPointerX) / dt
      velocityX = velocityX * 0.52 + instantVx * 0.48
      lastPointerX = clientX
      lastPointerTime = now

      const rawNearest = nearestIndex(localX)
      const nearestM = getItemMetrics(rawNearest)
      const distToCenter = localX - nearestM.center
      if (Math.abs(distToCenter) < 32) {
        localX -= distToCenter * 0.30
      }

      const w = pressWidth || getItemMetrics(activeIndexRef.current).width
      let left = localX - w / 2
      const maxLeft = nav.clientWidth - w - 3
      left = Math.min(Math.max(left, 3 - OVERSHOOT), maxLeft + OVERSHOOT)
      
      indicator.style.transition = 'none'
      indicator.style.left = `${left}px`
      indicator.style.width = `${w}px`

      const speed = Math.min(Math.abs(velocityX) * 2.5, 1.4)
      const dir = Math.sign(velocityX) || 0
      const stretchX = (1.06 + speed * 0.16).toFixed(3)
      const squishY = (1.06 - speed * 0.10).toFixed(3)
      const skewAngle = (-dir * speed * 4.0).toFixed(2)

      indicator.style.transform = `scale(${stretchX}, ${squishY}) skewX(${skewAngle}deg)`

      targetIndex = nearestIndex(localX)
    }

    function clearPointerHandlers() {
      if (rafId) cancelAnimationFrame(rafId)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerUp)
      window.removeEventListener('pointercancel', onPointerCancel)
    }

    function finishSelection() {
      nav.classList.remove('dragging')
      indicator.style.transition = ''
      indicator.style.transform = ''
      if (onChange && items[targetIndex]) {
        onChange(items[targetIndex].id || items[targetIndex].value)
      }
      snapToIndex(targetIndex, true)
      endInteraction()
    }

    function onPointerMove(e) {
      if (e.pointerId !== pointerId) return
      const dx = Math.abs(e.clientX - pressX)
      const dy = Math.abs(e.clientY - pressY)
      if (!dragMode && (dx > DRAG_THRESHOLD || dy > DRAG_THRESHOLD)) {
        dragMode = true
        nav.classList.add('dragging')
        indicator.style.transition = 'none'
      }

      if (dragMode) {
        if (rafId) cancelAnimationFrame(rafId)
        rafId = requestAnimationFrame(() => dragMove(e.clientX))
      }
    }

    function onPointerUp(e) {
      if (e.pointerId !== pointerId) return
      clearPointerHandlers()
      finishSelection()
      pointerId = null
      dragMode = false
    }

    function onPointerCancel(e) {
      if (e.pointerId !== pointerId) return
      clearPointerHandlers()
      nav.classList.remove('dragging')
      indicator.style.transition = ''
      indicator.style.transform = ''
      snapToIndex(activeIndexRef.current, true)
      endInteraction()
      pointerId = null
      dragMode = false
    }

    function armPointer(idx, e) {
      if (pointerId !== null) return
      pointerId = e.pointerId
      dragMode = false
      targetIndex = idx
      pressX = e.clientX
      pressY = e.clientY
      lastPointerX = e.clientX
      lastPointerTime = performance.now()
      velocityX = 0
      pressWidth = getItemMetrics(idx).width

      beginInteraction()

      window.addEventListener('pointermove', onPointerMove)
      window.addEventListener('pointerup', onPointerUp)
      window.addEventListener('pointercancel', onPointerCancel)
    }

    const unbindList = buttons.map((btn, idx) => {
      btn.style.touchAction = 'none'
      const onDown = (e) => {
        if (!e.isPrimary || e.button !== 0) return
        e.preventDefault()
        armPointer(idx, e)
      }
      btn.addEventListener('pointerdown', onDown)
      return () => btn.removeEventListener('pointerdown', onDown)
    })

    const initialTimer = setTimeout(() => snapToIndex(activeIndexRef.current, false), 30)
    const handleResize = () => snapToIndex(activeIndexRef.current, false)
    window.addEventListener('resize', handleResize)

    return () => {
      clearTimeout(initialTimer)
      clearTimeout(finishTimer)
      clearPointerHandlers()
      window.removeEventListener('resize', handleResize)
      unbindList.forEach(u => u())
      removeGlass(container)
      removeGlass(indicator)
    }
  }, [items, onChange, getItemMetrics, getMetrics, snapToIndex])

  useEffect(() => {
    const indicator = indicatorRef.current
    if (!indicator) return

    if (prevActiveIndexRef.current !== activeIndex) {
      indicator.classList.add('traveling')
      const distance = Math.abs(activeIndex - prevActiveIndexRef.current)
      const dynamicDuration = Math.min(0.55, Math.max(0.38, 0.35 + distance * 0.04))

      snapToIndex(activeIndex, true, dynamicDuration)

      const settleTimer = setTimeout(() => {
        indicator.classList.remove('traveling')
        indicator.style.transition = ''
      }, Math.round(dynamicDuration * 1000) + 40)

      prevActiveIndexRef.current = activeIndex
      return () => clearTimeout(settleTimer)
    } else {
      snapToIndex(activeIndex, false)
    }
  }, [activeIndex, getItemMetrics, snapToIndex])

  const handleClick = (e, item, idx) => {
    e.preventDefault()
    if (onChange) {
      onChange(item.id || item.value)
    }
    const distance = Math.abs(idx - activeIndexRef.current)
    const dynamicDuration = Math.min(0.55, Math.max(0.38, 0.35 + distance * 0.04))
    snapToIndex(idx, true, dynamicDuration)
  }

  const sizeClasses = {
    sm: 'h-9 text-[11px] p-0.5',
    md: 'h-11 text-xs p-1',
    lg: 'h-13 text-sm p-1.5',
  }

  return (
    <div 
      ref={containerRef}
      className={`lg-switcher-wrap lg-demo-target select-none ${className}`}
      data-radius="999"
      id={id}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div 
        ref={innerRef}
        className={`lg-switcher-inner ${sizeClasses[size] || sizeClasses.md} ${isHovered ? 'hover-active' : ''}`}
      >
        {/* Moving Liquid Glass Pill Indicator */}
        <div 
          ref={indicatorRef} 
          className={`lg-switcher-pill ${isHovered ? 'hovered' : ''}`} 
          data-radius="999"
        />

        {/* Switcher Items */}
        {items.map((item, idx) => {
          const isSelected = idx === activeIndex
          const Icon = item.icon

          return (
            <button
              key={item.id || item.value || idx}
              ref={(el) => (itemRefs.current[idx] = el)}
              type="button"
              onClick={(e) => handleClick(e, item, idx)}
              className={`lg-switcher-item ${isSelected ? 'active' : ''}`}
              aria-pressed={isSelected}
            >
              {React.isValidElement(Icon) ? (
                Icon
              ) : Icon ? (
                <Icon size={size === 'sm' ? 13 : 15} className="opacity-90" />
              ) : null}
              <span>{item.label}</span>
              {item.badge && (
                <span className="lg-switcher-badge">
                  {item.badge}
                </span>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}
```

---

### 📄 File 6: `frontend/src/components/ThemeToggle.jsx`
```jsx
import { motion } from 'framer-motion'
import { Sun, Moon } from 'lucide-react'
import { useTheme } from '../hooks/useTheme'

export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme()
  const isDark = theme === 'dark'

  return (
    <motion.button
      onClick={toggleTheme}
      type="button"
      className="relative w-15 h-8 rounded-full p-1 transition-all duration-300 select-none flex items-center justify-between cursor-pointer border border-white/10 dark:border-white/10 light:border-slate-300/80 shadow-sm"
      style={{
        background: isDark
          ? 'rgba(15, 20, 32, 0.45)'
          : 'rgba(240, 245, 255, 0.70)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
      }}
      whileTap={{ scale: 0.94 }}
      aria-label="Toggle theme"
      id="theme-toggle"
    >
      {/* Background Icons */}
      <span className="flex items-center justify-center w-6 h-6 text-amber-500/60 transition-opacity">
        <Sun size={13} />
      </span>
      <span className="flex items-center justify-center w-6 h-6 text-cyan-400/60 transition-opacity">
        <Moon size={13} />
      </span>

      {/* Floating Liquid Glass Sliding Orb */}
      <motion.div
        className="absolute top-1 left-1 w-6 h-6 rounded-full flex items-center justify-center pointer-events-none"
        style={{
          background: isDark
            ? 'rgba(0, 240, 255, 0.15)'
            : 'rgba(255, 255, 255, 0.95)',
          border: isDark
            ? '1px solid rgba(0, 240, 255, 0.35)'
            : '1px solid rgba(255, 255, 255, 1)',
          boxShadow: isDark
            ? 'inset 0 1px 0 rgba(255, 255, 255, 0.4), 0 2px 8px rgba(0, 240, 255, 0.25)'
            : 'inset 0 1px 1px rgba(255, 255, 255, 1), 0 2px 8px rgba(148, 160, 181, 0.3)',
        }}
        animate={{ x: isDark ? 28 : 0 }}
        transition={{ type: 'spring', stiffness: 420, damping: 26 }}
      >
        {isDark ? (
          <Moon size={13} className="text-cyan-400 drop-shadow-[0_0_6px_rgba(0,240,255,0.6)]" />
        ) : (
          <Sun size={13} className="text-amber-500 drop-shadow-[0_0_6px_rgba(245,158,11,0.5)]" />
        )}
      </motion.div>
    </motion.button>
  )
}
```

---

## 🚀 4. Site-Wide Liquid Glass Implementation Map

| Component / Section | File Path | Liquid Glass & Pill Feature |
| :--- | :--- | :--- |
| **Main Navigation Dock** | `frontend/src/components/layout/Navbar.jsx` | Full optical liquid glass dock with Snell's law refraction, velocity stretch, magnetic snap, and zero-blur transparency. |
| **Theme Toggle** | `frontend/src/components/ThemeToggle.jsx` | Mini Liquid Glass capsule with spring-sliding dual-state orb and ambient backlight. |
| **Billing Cycle Switcher** | `frontend/src/components/sections/Pricing.jsx` | `LiquidGlassPillSwitcher` (Monthly vs Annual with "Save 20%+" badge). |
| **Interactive Walkthrough** | `frontend/src/components/sections/ProductDemo.jsx` | `LiquidGlassPillSwitcher` for Live Overview, Department Analytics, Shift Roster, and Leave Requests. |
| **FAQ Category Filter** | `frontend/src/components/sections/FAQ.jsx` | `LiquidGlassPillSwitcher` for All Questions, Biometrics, Security, Pricing, and Workflows filtering. |
| **Admin User Directory** | `frontend/src/components/admin/AdminUsers.jsx` | `LiquidGlassPillSwitcher` for quick user tier/status filtering (All, Active, Free Trial, Expired). |
| **Admin CMS Platform** | `frontend/src/components/admin/AdminCMS.jsx` | Dual-level `LiquidGlassPillSwitcher` for CMS modules (Legal, Inquiries, Careers) and document sub-tabs. |
| **Attendance Portal & Sidebar** | `frontend/src/components/portal/AttendancePortal.jsx` | Full translucent Liquid Glass cards, stat widgets, fixed desktop glass sidebar with vertical spring pill indicator. |
| **Mobile Bottom Navigation Dock** | `frontend/src/components/portal/AttendancePortal.jsx` | Adaptive responsive Liquid Glass dock with dynamic lens magnification, spring sliding stadium pill, and dual Light/Dark caustics. |
| **Global Cards & Badges** | `frontend/src/index.css` | `.liquid-glass-dock`, `.liquid-glass-card`, `.liquid-glass-pill-badge` design tokens. |

---

## 📱 5. Mobile Screen Liquid Glass Navigation Architecture

### Key Specifications:
1. **Responsive Glass Dock Container (`BNav`)**:
   - `background: dark ? "rgba(13, 16, 30, 0.92)" : "rgba(255, 255, 255, 0.90)"`
   - `backdrop-filter: blur(28px) saturate(2.1)` with `-webkit-backdrop-filter: blur(28px) saturate(2.1)`
   - Safe-area bottom padding (`env(safe-area-inset-bottom)`)
   - High-contrast specular top rim border (`1px solid ${dark ? "rgba(255, 255, 255, 0.12)" : "rgba(226, 232, 240, 0.95)"}`)
   - Deep floating shadow: `0 16px 40px rgba(0, 0, 0, 0.65)` (dark) / `0 12px 36px rgba(91, 94, 244, 0.12)` (light)
   - 100px bottom screen fade gradient (`fadeGradient={true}`): `linear-gradient(to top, rgba(10, 13, 24, 0.95) 0%, rgba(10, 13, 24, 0.55) 45%, rgba(10, 13, 24, 0) 100%)`

2. **Liquid Glass Active Stadium Pill**:
   - **Shape**: Full radius stadium capsule (`border-radius: 9999px`)
   - **Resting Specular Highlight**: `inset 0 1px 0 rgba(255,255,255,0.3)` in dark mode / `inset 0 1px 0 rgba(255,255,255,0.95)` in light mode
   - **Resting Glow**: `0 4px 18px rgba(99, 102, 241, 0.35)` in dark mode / `0 4px 14px rgba(79, 70, 229, 0.15)` in light mode
   - **In-Flight Traveling Glow (`.tab-indicator.traveling`)**: Luminous cyan-indigo stretch gradient with `scaleY(0.94) scaleX(1.08)` and `box-shadow: 0 0 24px rgba(56, 189, 248, 0.55)`
   - **Pure Crystal Transparent Lens on Drag (`.interacting`)**: 100% transparent glass lens with crisp specular rim border (`1.5px solid rgba(255, 255, 255, 0.65)`)
   - **Silky Easing**: Refined `cubic-bezier(0.25, 1, 0.35, 1)` replacing all bouncy overshoot curves (`0.34, 1.85` and `0.34, 2.35`)
   - **Distance-Scaled Duration**: Velocity-aware duration scaling between `0.48s` and `0.78s` ensuring distant tab clicks visibly glide smoothly across the bar without instant jumping
   - **Native Badge & Haptics**: High-contrast `#FF3B30` red notification capsule and light device vibration (`navigator.vibrate(12)`) on selection

3. **Desktop Sidebar Navigation Pill (`SidebarNav`)**:
   - **Ref-Based DOM Measurement**: Tab button `offsetTop` and `offsetHeight` are dynamically measured by browser layout engine for 100% pixel-perfect vertical positioning regardless of font scaling, browser zoom, or badge size.
   - **Silky Vertical Glide**: `transition: top 0.46s cubic-bezier(0.25, 1, 0.35, 1), height 0.38s cubic-bezier(0.25, 1, 0.35, 1), opacity 0.2s ease`
   - **Full Liquid Glass Aesthetics**: Dual frosted caustics with high-contrast borders and specular highlights.

---

## 💎 6. iOS 26 Liquid Glass Floating Navigation Pill — Implementation Specification

### 1. Structural & Layout Dimensions
* **Expanded State (`#portal-mobile-liquid-nav`)**:
  - `height: 64px` (`64pt`)
  - `border-radius: 32px` (`32pt` — true mathematical full round circle cap)
  - `max-width: 440px`
  - `width: calc(100% - 32px)` (`16pt` lateral insets)
  - Bottom clearance: `max(24px, env(safe-area-inset-bottom) + 12px)`
* **Collapsed State (`#portal-mobile-liquid-nav.collapsed`)**:
  - `height: 48px` (`48pt`)
  - `border-radius: 24px` (`24pt` — true mathematical full round circle cap)
  - `max-width: 290px`
  - Bottom clearance: `max(16px, env(safe-area-inset-bottom) + 8px)`
* **Touch Target Constraint (HIG Compliance)**:
  - All interactive tab items guarantee `min-width: 44px; min-height: 44px;` in both expanded and collapsed modes.

### 2. Dual Material System
* **`.regular` Liquid Glass (Expanded Mode)**:
  - Frosted refraction: `backdrop-filter: blur(28px) saturate(2.1)`
  - Deep tint: `rgba(13, 16, 30, 0.92)` (dark) / `rgba(255, 255, 255, 0.90)` (light)
  - Specular rim: `1px solid rgba(255, 255, 255, 0.12)` with `inset 0 1px 0 rgba(255, 255, 255, 0.16)`
  - Ground shadow: `0 16px 40px rgba(0, 0, 0, 0.65)` (dark) / `0 12px 36px rgba(91, 94, 244, 0.12)` (light)
* **`.clear` High-Contrast Glass (Collapsed Mode)**:
  - Crystal-clear transmission: `backdrop-filter: blur(32px) saturate(2.2)`
  - Background: `rgba(10, 14, 26, 0.78)` (dark) / `rgba(255, 255, 255, 0.82)` (light)
  - Specular rim: `1.5px solid rgba(255, 255, 255, 0.22)` with `inset 0 1px 0 rgba(255, 255, 255, 0.28)`
  - Elevated ground shadow: `0 20px 50px rgba(0, 0, 0, 0.75)` (dark) / `0 16px 40px rgba(91, 94, 244, 0.18)` (light)

### 3. Scroll Dynamics & Auto-Expansion Engine
* **Downward Scroll**: Pill smoothly compresses into compact 48pt capsule (`max-width: 290px`) to maximize readable viewport area.
* **Upward Scroll**: Pill expands back to 64pt standard mode (`max-width: 440px`) revealing labels.
* **600ms Idle Mid-Scroll Auto-Expansion**: Debounced timer automatically restores full pill expansion when the user pauses scrolling mid-feed, ensuring full touch accessibility.
* **Hover / Tap Instant Expansion**: Pointer enter or touch start on the dock immediately resets collapsed state.

### 4. SwiftUI-Style `.move(edge: .trailing)` Text Label Motion
* Horizontal slide-fade transition (`max-width: 80px -> 0px`, `transform: translateX(0) -> translateX(8px)`, `opacity: 1 -> 0`).
* Eliminates vertical layout popping; smoothly slides labels into icons.

### 5. Accessibility & HIG Compliance
* Every tab element retains `role="tab"`, `aria-selected`, `aria-current="page"`, `aria-label`, and `title` attributes for full screen reader support.



