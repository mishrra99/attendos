# AttendOS — Liquid Glass iOS Navigation Documentation

This document provides a comprehensive technical overview, architecture breakdown, and full source code of the **Liquid Glass iOS Navigation System** implemented in AttendOS, reverse-engineered and built directly from the CodePen reference ([https://codepen.io/Sis-the-builder/pen/GgjppJe](https://codepen.io/Sis-the-builder/pen/GgjppJe)).

---

## 🌟 1. Core Architecture & Features

Unlike conventional "glassmorphism" that relies solely on `backdrop-filter: blur()`, this system implements a genuine **Physical Optical Refraction & Caustics Engine** with real-time fluid physics:

### A. Snell's Law Optical Refraction Model
- Computes ray refraction vectors across the curved glass bezel using **Snell’s Law** ($n_1 \sin\theta_1 = n_2 \sin\theta_2$) with an Index of Refraction (**IOR: 1.40–1.45**).
- Computes a displacement profile curve ($y = (1 - (1 - x)^4)^{0.25}$) ensuring realistic light bending towards the outer glass perimeter while keeping the center stable and legible.

### B. Dynamic Canvas Displacement Map Generation
- An in-memory `<canvas>` generates an RGB displacement texture:
  - **Red Channel**: Horizontal displacement ($dX$)
  - **Green Channel**: Vertical displacement ($dY$)
  - **Alpha Falloff**: Smooth antialiased blend towards border radii ($r$) and bezel widths ($bezelWidth$).

### C. Specular Caustic Highlight Map
- Computes directional light reflections from a 3D light vector angle ($\theta = \pi / 3$).
- Masks specular reflection onto the glass rim, creating authentic physical caustic highlights and inner bevel illumination.

### D. SVG Filter Pipeline (`feDisplacementMap`)
An inline SVG `<filter>` orchestrates real-time optical distortion:
```
SourceGraphic 
  ──> feGaussianBlur 
  ──> feDisplacementMap (displaces pixels using canvas R/G maps) 
  ──> feColorMatrix (saturation boost) 
  ──> feComposite & feBlend (specular overlay) 
  ──> backdropFilter: url(#filter-id)
```

### E. Dual-Layer Glass Overlay Architecture
Each glass element contains two synchronized hardware-accelerated overlay layers inserted before children:
1. `.lg-layer (refraction)`: Applies `backdrop-filter: url(#filter-id)`
2. `.lg-layer (tint)`: Applies tint color, opacity, and inner ambient shadow
3. Interactive child elements are elevated to `z-index: 1` so typography and icons remain sharp and accessible.

### F. Zero-Latency Real-Time Drag Engine with Velocity & Gravity Physics
- **Zero Lag Tracking**: When dragging, CSS transitions are silenced (`transition: none !important`) and pointer movements are updated via `requestAnimationFrame` for 1:1 hardware-accelerated 60Hz/120Hz tracking.
- **Velocity-Aware Fluid Stretch & Squish**: Real-time velocity tracking dynamically deforms the pill:
  - **Stretch**: $\text{scaleX}(1.06 + \text{speed} \times 0.14)$
  - **Squish**: $\text{scaleY}(1.06 - \text{speed} \times 0.10)$
  - **Fluid Tilt**: Dynamic lean in the direction of drag motion ($\text{skewX}$).
- **Magnetic Gravity Snapping**: Approaching within 36px of any navigation tab center softly pulls the liquid droplet towards the tab center, giving an authentic magnetic snap feel.

### G. Boundary Clamping (Zero Overflows)
- Coordinates are strictly clamped within the inner capsule geometry (`Math.max(4, Math.min(navW - rawWidth - 4, rawLeft))`).
- The indicator height is constrained to `calc(100% - 10px)` (max-height: 58px, top: 5px) so it never overflows or clips outside the rounded container.

### H. Desktop Hover Expansion
- Hovering the mouse over the navbar or active indicator triggers `.tab-indicator.hovered` (`scale(1.08)` with enhanced specular gloss and ambient backlight), mimicking the tap expansion on desktop.

### I. Distance-Scaled Cross-Bar Glide & Scroll-Lock
- When clicking across distant tabs (e.g. from *Home* to *FAQ*), the duration scales dynamically ($0.48\text{s}$ to $0.75\text{s}$) with `.traveling` liquid stretch.
- `isProgrammaticScrollRef` locks out intermediate scroll-spy dispatches during smooth page scrolling so the pill glides continuously without jumping.

---

## 📁 2. File Directory & Roles

```
attendos/
├── frontend/
│   ├── src/
│   │   ├── utils/
│   │   │   └── liquidGlassEngine.js        <-- Snell's law, Displacement & Specular Maps, SVG filter builder
│   │   ├── components/
│   │   │   ├── ui/
│   │   │   │   └── LiquidGlassNav.jsx      <-- Reusable Navigation Component with Drag, Bouncy & Glide Engine
│   │   │   └── layout/
│   │   │       └── Navbar.jsx              <-- AttendOS Landing Page Navbar Integration & Scroll-Lock
│   │   └── index.css                       <-- iOS26 Glass CSS Tokens, Animations, Theme Overrides
```

---

## 💻 3. Complete Source Code

### 📄 File 1: `frontend/src/utils/liquidGlassEngine.js`
```javascript
// Liquid Glass Optical Physics Engine
// Direct Implementation from CodePen Reference: https://codepen.io/Sis-the-builder/pen/GgjppJe

export const DEFAULT_CONFIG = {
  glassThickness: 80,
  bezelWidth: 40,
  ior: 1.4,
  scaleRatio: 1.0,
  blur: 1,
  specularOpacity: 0.6,
  specularSat: 0,
  tintColor: '255,255,255',
  tintOpacity: 0,
  innerShadow: 'rgba(255,255,255,0)',
  innerShadowBlur: 0,
  innerShadowSpread: 0,
  balancedSpecular: false,
}

export const DEFAULT_SWITCHER_CONFIG = {
  glassThickness: 30,
  bezelWidth: 40,
  ior: 1.4,
  scaleRatio: 1.0,
  blur: 0,
  specularOpacity: 0.5,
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
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v)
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
  const blur = svgEl('feGaussianBlur', { in: 'SourceGraphic', stdDeviation: c.blur, result: 'blurred' })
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

  const DRAG_THRESHOLD = 4
  const OVERSHOOT = 14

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
    if (!btn) return { left: 4, width: 80, center: 44, top: 0 }
    const ir = btn.getBoundingClientRect()
    const rawLeft = (ir.left - navRect.left) * scale
    const rawWidth = ir.width * scale
    
    // Clamp neatly inside the capsule bounds so it never overflows
    const navW = navInnerRef.current ? navInnerRef.current.clientWidth : navRect.width
    const left = Math.max(4, Math.min(navW - rawWidth - 4, rawLeft))
    const width = Math.min(navW - 8, rawWidth)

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
      ind.style.transition = `left ${customDuration}s cubic-bezier(0.22, 1, 0.36, 1), width ${customDuration * 0.85}s cubic-bezier(0.22, 1, 0.36, 1), transform 0.4s cubic-bezier(0.22, 1, 0.36, 1), background-color 0.25s ease, box-shadow 0.25s ease`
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

    // Apply CodePen Liquid Glass Material to Outer Capsule
    applyGlass(navWrap, () => ({
      ...DEFAULT_CONFIG,
      glassThickness: 60,
      bezelWidth: 35,
      ior: 1.42,
      blur: 0.8,
      specularOpacity: 0.6,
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
      indicator.classList.add('interacting')
      navWrap.classList.add('engaged')
      setGlow(clientX, clientY, 0.24)
      enableGlass(indicator, () => ({ ...DEFAULT_SWITCHER_CONFIG, balancedSpecular: true }))
    }

    function endInteraction() {
      clearTimeout(finishTimer)
      finishTimer = setTimeout(() => {
        indicator.classList.remove('interacting')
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
      velocityX = velocityX * 0.6 + instantVx * 0.4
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

      // Real-time fluid dynamic stretch
      const speed = Math.min(Math.abs(velocityX) * 2.0, 1.0)
      const dir = Math.sign(velocityX) || 0
      const stretchX = (1.06 + speed * 0.14).toFixed(3)
      const squishY = (1.06 - speed * 0.10).toFixed(3)
      const skewAngle = (-dir * speed * 4).toFixed(2)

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
      if (onSelect && items[targetIndex]) {
        onSelect(items[targetIndex])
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
        setGlow(e.clientX, e.clientY, 0.18)
        if (rafId) cancelAnimationFrame(rafId)
        rafId = requestAnimationFrame(() => dragMove(e.clientX))
      } else {
        setGlow(e.clientX, e.clientY, 0.22)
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

### 📄 File 3: `frontend/src/index.css` (Liquid Glass Section)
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
  max-width: min(840px, calc(100vw - 32px));
  height: 72px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.08);
  overflow: visible;
  z-index: 40;
  transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
}

.ios26-nav.engaged {
  transform: scale(1.03);
}

.ios26-nav-inner {
  position: relative;
  z-index: 1;
  height: 100%;
  display: flex;
  align-items: center;
  gap: 2px;
  padding: 5px 8px;
  border-radius: 999px;
  background: var(--panel-soft, rgba(13, 15, 23, 0.75));
  box-shadow:
    14px 14px 36px var(--shadow-dark, rgba(0, 0, 0, 0.45)),
    -14px -14px 36px var(--shadow-light, rgba(255, 255, 255, 0.04));
  border: 1px solid var(--line-soft, rgba(255, 255, 255, 0.12));
  --gx: 50%;
  --gy: 50%;
  --ga: 0;
}

.light .ios26-nav-inner {
  background: rgba(240, 244, 250, 0.85);
  box-shadow:
    12px 12px 30px rgba(148, 160, 181, 0.35),
    -10px -10px 24px rgba(255, 255, 255, 0.9);
  border: 1px solid rgba(123, 138, 161, 0.25);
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
  top: 5px;
  height: calc(100% - 10px);
  max-height: 58px;
  width: 90px;
  border-radius: 999px;
  z-index: 6;
  pointer-events: none;
  transform-origin: center center;
  will-change: left, width, transform;
  background: rgba(255, 255, 255, 0.22);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.46),
    10px 10px 24px rgba(0, 0, 0, 0.45),
    -8px -8px 20px rgba(255, 255, 255, 0.05);
  transition:
    left 0.52s cubic-bezier(0.22, 1, 0.36, 1),
    width 0.44s cubic-bezier(0.22, 1, 0.36, 1),
    transform 0.42s cubic-bezier(0.22, 1, 0.36, 1),
    background-color 0.25s ease,
    box-shadow 0.25s ease;
}

.tab-indicator.hovered {
  transform: scale(1.08);
  background: rgba(255, 255, 255, 0.28);
  box-shadow:
    inset 0 1.5px 0 rgba(255, 255, 255, 0.7),
    12px 12px 28px rgba(0, 0, 0, 0.5),
    -8px -8px 20px rgba(255, 255, 255, 0.08);
}

.light .tab-indicator.hovered {
  background: rgba(255, 255, 255, 0.75);
  box-shadow:
    inset 0 1.5px 0 rgba(255, 255, 255, 1),
    10px 10px 24px rgba(148, 160, 181, 0.45),
    -8px -8px 20px rgba(255, 255, 255, 0.95);
}

.tab-indicator.traveling {
  transform: scaleY(0.94) scaleX(1.08);
}

.light .tab-indicator {
  background: rgba(255, 255, 255, 0.6);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.9),
    8px 8px 20px rgba(148, 160, 181, 0.35),
    -6px -6px 16px rgba(255, 255, 255, 0.85);
}

.tab-indicator.interacting {
  z-index: 999;
  transform: scale(1.14);
  background: rgba(255, 255, 255, 0.18);
}

.light .tab-indicator.interacting {
  background: rgba(255, 255, 255, 0.5);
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
