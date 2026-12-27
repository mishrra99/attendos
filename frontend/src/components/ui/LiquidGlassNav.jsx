import React, { useEffect, useId, useMemo, useRef, useState } from 'react'

/**
 * Exact 5-layer WhatsApp / iOS Liquid Glass Pill Navigation
 * Layers:
 *   1. .lg5-glass   — Frosted capsule bar with backdrop-filter & specular rim
 *   2. .lg5-base    — Outline icons & labels with an evenodd pill-shaped cutout under the lens
 *   3. .lg5-lens    — Resting solid pill → lifted clear refractive crystal lens
 *   4. .lg5-copy    — Filled/bold + 1.14x zoomed copy clipped inside the lens with SVG feDisplacementMap RGB split
 *   5. .lg5-rim     — Inner glass highlights + iridescent conic-gradient rainbow border mask
 *
 * Physics: requestAnimationFrame dual spring-damper (4 substeps/frame)
 *   - pos spring:  k = down ? 600 : 320, c = down ? 42 : 29
 *   - lift spring: k = 420, c = 30
 */

const WHATSAPP_5_AT = [0.122, 0.294, 0.500, 0.706, 0.878]
const MAP_CACHE = new Map()

function makeDisplacementMap(w, h, bezel = 16) {
  const iw = Math.max(24, Math.round(w))
  const ih = Math.max(24, Math.round(h))
  const key = `${iw}x${ih}x${bezel}`
  if (MAP_CACHE.has(key)) return MAP_CACHE.get(key)

  const c = document.createElement('canvas')
  c.width = iw
  c.height = ih
  const g = c.getContext('2d')
  const img = g.createImageData(iw, ih)
  const r = ih / 2

  for (let y = 0; y < ih; y++) {
    for (let x = 0; x < iw; x++) {
      const px = x + 0.5
      const py = y + 0.5
      const cx = Math.min(Math.max(px, r), iw - r)
      const dx = px - cx
      const dy = py - r
      const d = Math.hypot(dx, dy) || 1
      const edge = Math.max(0, Math.min(1, 1 - (r - d) / bezel))
      const k = edge * edge
      const i = (y * iw + x) * 4
      img.data[i] = Math.round(128 - (dx / d) * k * 127)
      img.data[i + 1] = Math.round(128 - (dy / d) * k * 127)
      img.data[i + 2] = 128
      img.data[i + 3] = 255
    }
  }
  g.putImageData(img, 0, 0)
  const url = c.toDataURL()
  MAP_CACHE.set(key, url)
  return url
}

function stepSpring(s, k, c, dt) {
  s.v += (-k * (s.x - s.to) - c * s.v) * dt
  s.x += s.v * dt
}

function renderTabIcon(Icon, size, variant) {
  if (!Icon) return null
  if (React.isValidElement(Icon)) return Icon
  return <Icon size={size} strokeWidth={variant === 'dock' ? 1.85 : 1.75} />
}

export default React.memo(function LiquidGlassNav({
  items = [],
  activeId,
  onSelect,
  className = '',
  id = 'liquid-glass-nav',
  variant = 'dock', // 'dock' | 'desktop'
  collapsed = false,
  darkMode = null, // optional override (e.g. AttendancePortal uses its own dark state)
  fadeGradient = false,
  hapticFeedback = true,
}) {
  const reactId = useId()
  const safeUid = useMemo(() => reactId.replace(/[^a-zA-Z0-9_-]/g, ''), [reactId])
  const filterId = `lg5-f-${safeUid}`
  const mapId = `lg5-m-${safeUid}`

  const navRef = useRef(null)
  const baseRef = useRef(null)
  const copyRef = useRef(null)
  const lensRef = useRef(null)
  const shadeRef = useRef(null)
  const rimRef = useRef(null)
  const refractRef = useRef(null)
  const mapRef = useRef(null)
  const filterElRef = useRef(null)
  const dispRefs = useRef([])
  const baseTabRefs = useRef([])

  const [isDocDark, setIsDocDark] = useState(() =>
    typeof document !== 'undefined' ? document.documentElement.classList.contains('dark') : false
  )

  useEffect(() => {
    if (darkMode !== null || typeof document === 'undefined') return
    const check = () => setIsDocDark(document.documentElement.classList.contains('dark'))
    check()
    const obs = new MutationObserver(check)
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    return () => obs.disconnect()
  }, [darkMode])

  const isDark = darkMode !== null ? darkMode : isDocDark
  const isDarkRef = useRef(isDark)
  isDarkRef.current = isDark

  const itemsRef = useRef(items)
  itemsRef.current = items

  const onSelectRef = useRef(onSelect)
  onSelectRef.current = onSelect

  const activeIdx = Math.max(
    0,
    items.findIndex(item => item.id === activeId || item.path === activeId)
  )

  const stateRef = useRef({
    W: variant === 'dock' ? 398 : 720,
    prevW: variant === 'dock' ? 398 : 720,
    H: variant === 'dock' ? 62 : 46,
    active: activeIdx,
    down: false,
    isDragging: false,
    silentMode: false, // true when driven by page scroll-spy: smooth normal pill glide, ZERO refraction/lag!
    lastFilterActive: false,
    lastW: -1,
    lastH: -1,
    lastX: -9999,
    lastCopyW: -1,
    lastCopyH: -1,
    lastShade: '',
    lastRim: '',
    lastScale: '',
    downX: 0,
    pid: null,
    born: 0,
    last: 0,
    running: false,
    rafId: null,
    pos: { x: 48, v: 0, to: 48 },
    pw: { x: 89, v: 0, to: 89 },
    lift: { x: 0, v: 0, to: 0 },
    tabCenters: [],
    tabWidths: [],
  })

  const collapsedRef = useRef(collapsed)
  collapsedRef.current = collapsed

  const getSpecH = () => {
    if (variant === 'desktop') return 46
    return collapsedRef.current ? 46 : 62
  }

  const measureGeometry = () => {
    const nav = navRef.current
    const list = itemsRef.current
    if (!nav || !list.length) return
    const W = nav.offsetWidth || (variant === 'dock' ? 398 : 720)
    const H = getSpecH()
    const st = stateRef.current
    st.W = W
    st.H = H

    if (variant === 'dock') {
      const centers = list.map((t, i) => {
        if (typeof t.at === 'number') return t.at * W
        if (list.length === 5) return WHATSAPP_5_AT[i] * W
        return ((i + 0.5) / list.length) * W
      })
      const basePillW = list.length === 5 ? 89 : Math.max(66, Math.min(96, W / list.length + 12))
      st.tabCenters = centers
      st.tabWidths = list.map(() => basePillW)
    } else {
      const buttons = baseTabRefs.current
      const centers = []
      const widths = []
      for (let i = 0; i < list.length; i++) {
        const el = buttons[i]
        if (el && el.offsetWidth > 0) {
          centers.push(el.offsetLeft + el.offsetWidth / 2)
          widths.push(el.offsetWidth + 6)
        } else {
          centers.push(((i + 0.5) / list.length) * W)
          widths.push(Math.max(68, W / list.length))
        }
      }
      st.tabCenters = centers
      st.tabWidths = widths
    }
  }

  const renderFrameRef = useRef(() => {})

  useEffect(() => {
    const nav = navRef.current
    const base = baseRef.current
    const copy = copyRef.current
    const lens = lensRef.current
    const shade = shadeRef.current
    const rim = rimRef.current
    const refract = refractRef.current
    const mapEl = mapRef.current
    const filterEl = filterElRef.current
    if (!nav || !base || !copy || !lens || !shade || !rim || !refract || !mapEl || !filterEl) return

    const st = stateRef.current

    // Set initial displacement map (refreshed cleanly if aspect changes significantly)
    const initMapW = variant === 'dock' ? 108 : 112
    const initMapH = variant === 'dock' ? 68 : 58
    mapEl.setAttribute('href', makeDisplacementMap(initMapW, initMapH, 16))

    const center = (i) => st.tabCenters[i] ?? (((i + 0.5) / Math.max(1, itemsRef.current.length)) * st.W)
    const restWidth = (i) => st.tabWidths[i] ?? (variant === 'dock' ? 89 : 84)
    const nearest = (x) => {
      const len = itemsRef.current.length
      if (!len) return 0
      let best = 0
      let bestD = Infinity
      for (let i = 0; i < len; i++) {
        const d = Math.abs(center(i) - x)
        if (d < bestD) {
          bestD = d
          best = i
        }
      }
      return best
    }

    const renderFrame = () => {
      const W = st.W
      const H = st.H
      const L = Math.max(0, st.lift.x)
      const speed = Math.abs(st.pos.v)
      const stretch = Math.min(speed / 2000, 0.28) * Math.min(L, 1)
      const fit = variant === 'dock' ? Math.min(1, W / 398) : 1

      let w, h
      if (variant === 'dock') {
        const isCol = collapsedRef.current
        const pwBase = restWidth(st.active)
        const phBase = isCol ? 38 : 54
        const liftW = pwBase + 19
        const liftH = isCol ? 52 : 68
        w = (pwBase + (liftW - pwBase) * L) * fit * (1 + stretch)
        h = (phBase + (liftH - phBase) * L) * (1 - stretch * 0.3)
      } else {
        const pwBase = st.pw.x
        const phBase = 38
        const liftW = pwBase + 18
        const liftH = 54
        w = (pwBase + (liftW - pwBase) * L) * (1 + stretch)
        h = (phBase + (liftH - phBase) * L) * (1 - stretch * 0.28)
      }

      // Soft elastic horizontal bumper: keeps left/right bounce tightly contained (max ~12–14px overhang),
      // while leaving vertical top/bottom lens lift untouched.
      const maxOverX = variant === 'desktop' ? 14 : 12
      let x = st.pos.x - w / 2
      if (x < 0) {
        x = -maxOverX * Math.tanh(-x / (maxOverX * 1.35))
      } else if (x > W - w) {
        x = W - w + maxOverX * Math.tanh((x - (W - w)) / (maxOverX * 1.35))
      }
      const lensCenterX = x + w / 2
      const y = (H - h) / 2
      const wRounded = Math.round(w * 2) / 2
      const hRounded = Math.round(h * 2) / 2
      const sizeChanged = st.lastW !== wRounded || st.lastH !== hRounded
      if (st.lastW !== wRounded) {
        lens.style.width = `${wRounded}px`
        st.lastW = wRounded
      }
      if (st.lastH !== hRounded) {
        lens.style.height = `${hRounded}px`
        st.lastH = hRounded
      }
      lens.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`

      // Rest: crisp resting pill. Lift: crystal-clear refractive glass lens!
      const glass = Math.min(1, L)
      const shadeStr = isDarkRef.current
        ? `rgba(${Math.round(255 * glass)},${Math.round(255 * glass)},${Math.round(255 * glass)},${(0.45 - 0.40 * glass).toFixed(3)})`
        : `rgba(${Math.round(30 + 225 * glass)},${Math.round(29 + 226 * glass)},${Math.round(26 + 229 * glass)},${(0.14 - 0.08 * glass).toFixed(3)})`
      if (st.lastShade !== shadeStr) {
        shade.style.background = shadeStr
        st.lastShade = shadeStr
      }
      const rimStr = glass.toFixed(3)
      if (st.lastRim !== rimStr) {
        rim.style.opacity = rimStr
        st.lastRim = rimStr
      }

      // Magnified + bold/filled copy row stays pixel-aligned with clamped lens center
      const m = 1 + 0.14 * glass
      if (st.lastCopyW !== W) {
        copy.style.width = `${W}px`
        st.lastCopyW = W
      }
      if (st.lastCopyH !== H) {
        copy.style.height = `${H}px`
        st.lastCopyH = H
      }
      copy.style.transform = `translate3d(${(w / 2 - lensCenterX * m).toFixed(1)}px, ${(h / 2 - (H / 2) * m).toFixed(1)}px, 0) scale(${m.toFixed(4)})`

      // Only touch expensive SVG filter attributes when refraction lens is actually active
      const filterOn = glass > 0.02
      if (filterOn) {
        mapEl.setAttribute('width', String(Math.max(1, w)))
        mapEl.setAttribute('height', String(Math.max(1, h)))
        filterEl.setAttribute('width', String(Math.max(1, w)))
        filterEl.setAttribute('height', String(Math.max(1, h)))
        const scales = [16, 14.5, 13]
        for (let i = 0; i < 3; i++) {
          const dEl = dispRefs.current[i]
          if (dEl) dEl.setAttribute('scale', (scales[i] * glass).toFixed(2))
        }
        if (!st.lastFilterActive) {
          refract.style.filter = `url(#${filterId})`
          st.lastFilterActive = true
        }
      } else if (st.lastFilterActive) {
        refract.style.filter = 'none'
        st.lastFilterActive = false
      }

      // Cut exact pill-shaped hole directly beneath lens in base row (skip redundant writes)
      if (sizeChanged || Math.abs(x - st.lastX) > 0.15) {
        st.lastX = x
        const r = h / 2
        base.style.clipPath = `path(evenodd,"M-60 -60H${(W + 60).toFixed(1)}V${(H + 60).toFixed(1)}H-60Z M${(x + r).toFixed(1)} ${y.toFixed(1)}H${(x + w - r).toFixed(1)}A${r.toFixed(1)} ${r.toFixed(1)} 0 0 1 ${(x + w - r).toFixed(1)} ${(y + h).toFixed(1)}H${(x + r).toFixed(1)}A${r.toFixed(1)} ${r.toFixed(1)} 0 0 1 ${(x + r).toFixed(1)} ${y.toFixed(1)}Z")`
      }

      // Bar micro-swell only when lens lifts interactively (never during scroll-spy!)
      const scaleStr = glass > 0.002 ? (1 + 0.035 * glass).toFixed(4) : '1'
      if (st.lastScale !== scaleStr) {
        nav.style.scale = scaleStr
        st.lastScale = scaleStr
      }
    }

    renderFrameRef.current = renderFrame

    const loop = (now) => {
      const dt = Math.min((now - st.last) / 1000, 0.032)
      st.last = now
      // Scroll-spy glides in normal resting pill mode (NO lift, NO SVG refraction lag!).
      // User clicks and drags keep full lifted crystal glass lens + bouncy physics!
      st.lift.to = st.silentMode
        ? 0
        : (st.down || Math.abs(st.pos.x - st.pos.to) > 8 || now - st.born < 180 ? 1 : 0)

      for (let i = 0; i < 4; i++) {
        if (st.silentMode) {
          // Critically-smooth silky glide spring for page scroll-spy (zero jitter, zero lag!)
          stepSpring(st.pos, 135, 23, dt / 4)
          stepSpring(st.pw, 145, 24, dt / 4)
          stepSpring(st.lift, 320, 28, dt / 4)
        } else {
          // Underdamped bouncy springs for direct user clicks & left/right dragging
          stepSpring(st.pos, st.isDragging ? 420 : 165, st.isDragging ? 17 : 13.5, dt / 4)
          stepSpring(st.pw, st.isDragging ? 380 : 185, st.isDragging ? 18 : 14.5, dt / 4)
          stepSpring(st.lift, 280, 15, dt / 4)
        }
      }

      renderFrame()

      if (
        st.down ||
        Math.abs(st.pos.x - st.pos.to) > 0.2 ||
        Math.abs(st.pos.v) > 2 ||
        Math.abs(st.pw.x - st.pw.to) > 0.3 ||
        Math.abs(st.pw.v) > 2 ||
        Math.abs(st.lift.x - st.lift.to) > 0.002 ||
        Math.abs(st.lift.v) > 0.02
      ) {
        st.rafId = requestAnimationFrame(loop)
      } else {
        st.pos.x = st.pos.to
        st.pos.v = 0
        st.pw.x = st.pw.to
        st.pw.v = 0
        st.lift.x = 0
        st.lift.v = 0
        renderFrame()
        st.running = false
        st.rafId = null
      }
    }

    const wake = () => {
      if (!st.running) {
        st.running = true
        st.last = performance.now()
        st.rafId = requestAnimationFrame(loop)
      }
    }

    const markAria = (idx) => {
      base.querySelectorAll('.lg5-tab').forEach((t, i) => {
        if (i === idx) t.setAttribute('aria-current', 'page')
        else t.removeAttribute('aria-current')
      })
    }

    const triggerScrollOrRoute = (item) => {
      if (item?.href && item.href.includes('#')) {
        const hashId = item.href.split('#')[1]
        const targetEl = document.getElementById(hashId)
        if (targetEl) {
          const offset = Math.max(0, targetEl.getBoundingClientRect().top + window.pageYOffset - 92)
          window.scrollTo({ top: offset, behavior: 'smooth' })
          window.history.pushState(null, '', item.href)
        }
      }
    }

    const aim = (e) => {
      const b = nav.getBoundingClientRect()
      let x = ((e.clientX - b.left) * st.W) / (b.width || 1)
      const min = center(0)
      const max = center(Math.max(0, itemsRef.current.length - 1))
      if (x < min) x = min - (min - x) * 0.08
      if (x > max) x = max + (x - max) * 0.08
      st.pos.to = x
      if (variant === 'desktop') {
        const ni = nearest(x)
        st.pw.to = restWidth(ni)
      }
    }

    const selectIdx = (i, emitCallback = true) => {
      const list = itemsRef.current
      if (!list.length) return
      const clamped = Math.max(0, Math.min(list.length - 1, i))
      st.silentMode = false
      st.active = clamped
      st.pos.to = center(clamped)
      st.pw.to = restWidth(clamped)
      st.born = performance.now()
      markAria(clamped)
      wake()

      if (emitCallback) {
        if (hapticFeedback && typeof navigator !== 'undefined' && navigator.vibrate) {
          try { navigator.vibrate(10) } catch {}
        }
        const item = list[clamped]
        triggerScrollOrRoute(item)
        if (onSelectRef.current && item) onSelectRef.current(item)
      }
    }

    const onPointerDown = (e) => {
      if (!e.isPrimary || e.button) return
      st.down = true
      st.silentMode = false
      st.isDragging = false
      st.downX = e.clientX
      st.pid = e.pointerId
      st.born = performance.now()
      try { nav.setPointerCapture(st.pid) } catch {}
      // Do NOT yank with drag spring on initial press — wait for real horizontal drag (>4px)
      wake()
    }

    const onPointerMove = (e) => {
      if (!st.down || e.pointerId !== st.pid) return
      if (!st.isDragging && Math.abs(e.clientX - st.downX) > 4) {
        st.isDragging = true
      }
      if (st.isDragging) aim(e)
    }

    const onPointerUp = (e) => {
      if (st.down && e.pointerId === st.pid) {
        aim(e)
        st.down = false
        st.isDragging = false
        st.pid = null
        selectIdx(nearest(st.pos.to), true)
      }
    }

    const onPointerCancel = () => {
      st.down = false
      st.isDragging = false
      st.pid = null
      st.pos.to = center(st.active)
      st.pw.to = restWidth(st.active)
      wake()
    }

    // Keyboard activation (Enter/Space emits click with detail === 0)
    const onBaseClick = (e) => {
      const tabBtn = e.target.closest('.lg5-tab')
      if (tabBtn && e.detail === 0) {
        selectIdx(Number(tabBtn.dataset.i), true)
      }
    }

    const ro = new ResizeObserver(() => {
      const oldW = st.prevW
      measureGeometry()
      st.prevW = st.W
      // Never teleport the pill mid-glide! Only snap immediately on genuine container resize while idle.
      if (!st.down && !st.running && Math.abs(st.W - oldW) > 4) {
        st.pos.x = st.pos.to = center(st.active)
        st.pos.v = 0
        st.pw.x = st.pw.to = restWidth(st.active)
        st.pw.v = 0
        renderFrame()
      } else {
        st.pos.to = center(st.active)
        st.pw.to = restWidth(st.active)
      }
    })
    ro.observe(nav)

    // Initial measurement & render
    measureGeometry()
    st.prevW = st.W
    st.active = activeIdx
    st.pos.x = st.pos.to = center(activeIdx)
    st.pw.x = st.pw.to = restWidth(activeIdx)
    markAria(activeIdx)
    renderFrame()

    nav.addEventListener('pointerdown', onPointerDown)
    nav.addEventListener('pointermove', onPointerMove)
    nav.addEventListener('pointerup', onPointerUp)
    nav.addEventListener('pointercancel', onPointerCancel)
    base.addEventListener('click', onBaseClick)

    // Expose imperative wake for external scroll-spy updates: zero layout reflow, pure silky glide!
    nav.__lg5Wake = (newIdx) => {
      if (st.tabCenters.length !== itemsRef.current.length) {
        measureGeometry()
      }
      st.silentMode = true
      st.active = newIdx
      st.pos.to = center(newIdx)
      st.pw.to = restWidth(newIdx)
      st.lift.to = 0
      markAria(newIdx)
      wake()
    }

    return () => {
      ro.disconnect()
      nav.removeEventListener('pointerdown', onPointerDown)
      nav.removeEventListener('pointermove', onPointerMove)
      nav.removeEventListener('pointerup', onPointerUp)
      nav.removeEventListener('pointercancel', onPointerCancel)
      base.removeEventListener('click', onBaseClick)
      delete nav.__lg5Wake
      if (st.rafId) {
        cancelAnimationFrame(st.rafId)
        st.rafId = null
        st.running = false
      }
    }
    // Re-initialize only when variant or item count changes
  }, [variant, items.length, filterId, hapticFeedback])

  // Sync external activeId (e.g. scroll-spy or page switch)
  useEffect(() => {
    const nav = navRef.current
    const st = stateRef.current
    if (nav && nav.__lg5Wake && !st.down && st.active !== activeIdx) {
      nav.__lg5Wake(activeIdx)
    }
  }, [activeIdx])

  // Re-render when theme or collapsed changes
  useEffect(() => {
    measureGeometry()
    renderFrameRef.current()
  }, [isDark, collapsed])

  const tabPositions = useMemo(() => {
    if (variant !== 'dock') return []
    return items.map((t, i) => {
      if (typeof t.at === 'number') return `${t.at * 100}%`
      if (items.length === 5) return `${WHATSAPP_5_AT[i] * 100}%`
      return `${((i + 0.5) / Math.max(1, items.length)) * 100}%`
    })
  }, [items, variant])

  const renderTabContent = (item, isCopy = false) => {
    const title = item.title || item.label
    return (
      <>
        <span className="lg5-icon-wrap">
          {renderTabIcon(item.icon, variant === 'dock' ? 23 : 15, variant)}
          {item.badge != null && (
            <b className="lg5-badge" aria-hidden={isCopy || undefined}>
              {typeof item.badge === 'number' && item.badge > 99 ? '99+' : String(item.badge)}
            </b>
          )}
        </span>
        {title && <span className="lg5-label">{title}</span>}
      </>
    )
  }

  return (
    <>
      {fadeGradient && (
        <div
          className={`lg5-fade-backdrop ${isDark ? 'lg5-fade-dark' : 'lg5-fade-light'}`}
          aria-hidden="true"
        />
      )}
      <div
        ref={navRef}
        id={id}
        role="navigation"
        aria-label={variant === 'dock' ? 'Mobile Navigation' : 'Primary Navigation'}
        className={`lg5-nav lg5-${variant} ${isDark ? 'lg5-dark' : 'lg5-light'} ${collapsed ? 'lg5-collapsed' : ''} ${className}`}
      >
        {/* Layer 1: Frosted Glass Bar */}
        <div className="lg5-glass" aria-hidden="true" />

        {/* Layer 2: Base Outline Row (evenodd pill cutout applied dynamically!) */}
        <div ref={baseRef} className="lg5-row lg5-base">
          {items.map((item, i) => (
            <button
              key={item.id || item.path || i}
              ref={(el) => { baseTabRefs.current[i] = el }}
              type="button"
              className={`lg5-tab ${i === activeIdx ? 'lg5-is-active' : ''}`}
              data-i={i}
              style={variant === 'dock' ? { left: tabPositions[i] } : undefined}
              tabIndex={0}
              aria-label={item.accessibilityLabel || item.title || item.label}
              onClick={(e) => e.preventDefault()}
            >
              {renderTabContent(item, false)}
            </button>
          ))}
        </div>

        {/* Layers 3, 4, 5: Floating Refractive Liquid Glass Lens */}
        <div ref={lensRef} className="lg5-lens" aria-hidden="true">
          <div ref={shadeRef} className="lg5-shade" />
          <div className="lg5-mask">
            <div ref={refractRef} className="lg5-refract">
              <div className="lg5-clip">
                <div ref={copyRef} className="lg5-row lg5-copy">
                  {items.map((item, i) => (
                    <div
                      key={item.id || item.path || i}
                      className="lg5-tab lg5-tab-copy"
                      style={variant === 'dock' ? { left: tabPositions[i] } : undefined}
                    >
                      {renderTabContent(item, true)}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
          <div ref={rimRef} className="lg5-rim" />
        </div>
      </div>

      {/* Inline SVG Chromatic Displacement Filter (unique ID per instance!) */}
      <svg width="0" height="0" style={{ position: 'absolute', pointerEvents: 'none' }} aria-hidden="true">
        <defs>
          <filter
            ref={filterElRef}
            id={filterId}
            filterUnits="userSpaceOnUse"
            x="0"
            y="0"
            colorInterpolationFilters="sRGB"
          >
            <feImage ref={mapRef} id={mapId} x="0" y="0" preserveAspectRatio="none" result="m" />
            <feDisplacementMap
              ref={(el) => { dispRefs.current[0] = el }}
              in="SourceGraphic"
              in2="m"
              xChannelSelector="R"
              yChannelSelector="G"
            />
            <feColorMatrix values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r" />
            <feDisplacementMap
              ref={(el) => { dispRefs.current[1] = el }}
              in="SourceGraphic"
              in2="m"
              xChannelSelector="R"
              yChannelSelector="G"
            />
            <feColorMatrix values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g" />
            <feDisplacementMap
              ref={(el) => { dispRefs.current[2] = el }}
              in="SourceGraphic"
              in2="m"
              xChannelSelector="R"
              yChannelSelector="G"
            />
            <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b" />
            <feBlend in="r" in2="g" mode="screen" />
            <feBlend in2="b" mode="screen" />
          </filter>
        </defs>
      </svg>
    </>
  )
})
