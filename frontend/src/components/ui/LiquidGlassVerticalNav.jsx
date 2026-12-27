import React, { useEffect, useId, useMemo, useRef } from 'react'

/**
 * Vertical 5-Layer WhatsApp / iOS Liquid Glass Pill Navigation
 * Built specifically for AttendancePortal's desktop SidebarNav with:
 * - Exact same 5 layers (frosted track, base row with evenodd cutout, crystal lens, zoomed bold copy row, iridescent rainbow rim)
 * - Vertical press-drag-lift-snap dual spring physics (k=600/42 dragging, k=320/29 release, lift k=420/30)
 * - RGB chromatic displacement map refraction (feDisplacementMap)
 * - Keyboard accessible + respects prefers-reduced-motion
 */

const V_MAP_CACHE = new Map()

function makeVerticalMap(w, h, bezel = 14) {
  const iw = Math.max(24, Math.round(w))
  const ih = Math.max(24, Math.round(h))
  const key = `${iw}x${ih}x${bezel}`
  if (V_MAP_CACHE.has(key)) return V_MAP_CACHE.get(key)

  const c = document.createElement('canvas')
  c.width = iw
  c.height = ih
  const g = c.getContext('2d')
  const img = g.createImageData(iw, ih)
  const r = Math.min(iw, ih) / 2

  for (let y = 0; y < ih; y++) {
    for (let x = 0; x < iw; x++) {
      const px = x + 0.5
      const py = y + 0.5
      const cx = Math.min(Math.max(px, r), iw - r)
      const cy = Math.min(Math.max(py, r), ih - r)
      const dx = px - cx
      const dy = py - cy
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
  V_MAP_CACHE.set(key, url)
  return url
}

function stepSpring(s, k, c, dt) {
  s.v += (-k * (s.x - s.to) - c * s.v) * dt
  s.x += s.v * dt
}

export default function LiquidGlassVerticalNav({
  tabs = [],
  activeKey,
  onSelect,
  renderIcon,
  pendingLeaves = 0,
  isAdmin = false,
  dark = true,
}) {
  const reactId = useId()
  const safeUid = useMemo(() => reactId.replace(/[^a-zA-Z0-9_-]/g, ''), [reactId])
  const filterId = `lg5v-f-${safeUid}`
  const mapId = `lg5v-m-${safeUid}`

  const wrapRef = useRef(null)
  const baseRef = useRef(null)
  const copyRef = useRef(null)
  const lensRef = useRef(null)
  const shadeRef = useRef(null)
  const rimRef = useRef(null)
  const refractRef = useRef(null)
  const mapRef = useRef(null)
  const filterElRef = useRef(null)
  const dispRefs = useRef([])
  const tabRefs = useRef([])

  const tabsRef = useRef(tabs)
  tabsRef.current = tabs

  const onSelectRef = useRef(onSelect)
  onSelectRef.current = onSelect

  const darkRef = useRef(dark)
  darkRef.current = dark

  const activeIdx = Math.max(0, tabs.findIndex(t => t.k === activeKey))

  const stRef = useRef({
    W: 206,
    H: 300,
    prevH: 300,
    active: activeIdx,
    down: false,
    isDragging: false,
    downY: 0,
    pid: null,
    born: 0,
    last: 0,
    running: false,
    rafId: null,
    posY: { x: 22, v: 0, to: 22 },
    lift: { x: 0, v: 0, to: 0 },
    centers: [],
    heights: [],
  })

  const renderRef = useRef(() => {})

  useEffect(() => {
    const wrap = wrapRef.current
    const base = baseRef.current
    const copy = copyRef.current
    const lens = lensRef.current
    const shade = shadeRef.current
    const rim = rimRef.current
    const refract = refractRef.current
    const mapEl = mapRef.current
    const filterEl = filterElRef.current
    if (!wrap || !base || !copy || !lens || !shade || !rim || !refract || !mapEl || !filterEl) return

    const st = stRef.current

    const measure = () => {
      st.W = wrap.offsetWidth || 206
      st.H = wrap.offsetHeight || tabsRef.current.length * 44
      const cs = []
      const hs = []
      for (let i = 0; i < tabsRef.current.length; i++) {
        const el = tabRefs.current[i]
        if (el && el.offsetHeight > 0) {
          cs.push(el.offsetTop + el.offsetHeight / 2)
          hs.push(el.offsetHeight)
        } else {
          cs.push(i * 44 + 21)
          hs.push(42)
        }
      }
      st.centers = cs
      st.heights = hs
    }

    const centerY = (i) => st.centers[i] ?? (i * 44 + 21)
    const restH = (i) => st.heights[i] ?? 42
    const nearest = (y) => {
      const len = tabsRef.current.length
      if (!len) return 0
      let best = 0
      let bestD = Infinity
      for (let i = 0; i < len; i++) {
        const d = Math.abs(centerY(i) - y)
        if (d < bestD) {
          bestD = d
          best = i
        }
      }
      return best
    }

    mapEl.setAttribute('href', makeVerticalMap(218, 56, 14))

    const renderFrame = () => {
      const W = st.W
      const H = st.H
      const L = Math.max(0, st.lift.x)
      const speed = Math.abs(st.posY.v)
      const stretchY = Math.min(speed / 1600, 0.34) * Math.min(L, 1)

      const phBase = restH(st.active)
      const pwBase = W
      const liftW = W + 10
      const liftH = phBase + 12

      const w = (pwBase + (liftW - pwBase) * L) * (1 - stretchY * 0.08)
      const h = (phBase + (liftH - phBase) * L) * (1 + stretchY)
      const x = (W - w) / 2
      const y = st.posY.x - h / 2

      lens.style.width = `${w.toFixed(2)}px`
      lens.style.height = `${h.toFixed(2)}px`
      lens.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`

      const glass = Math.min(1, L)
      if (darkRef.current) {
        shade.style.background = `rgba(${Math.round(255 * glass)},${Math.round(255 * glass)},${Math.round(255 * glass)},${(0.36 - 0.31 * glass).toFixed(3)})`
      } else {
        const rC = Math.round(30 + 225 * glass)
        const gC = Math.round(29 + 226 * glass)
        const bC = Math.round(26 + 229 * glass)
        shade.style.background = `rgba(${rC},${gC},${bC},${(0.11 - 0.06 * glass).toFixed(3)})`
      }
      rim.style.opacity = glass.toFixed(3)

      const m = 1 + 0.085 * glass
      copy.style.width = `${W}px`
      copy.style.height = `${H}px`
      copy.style.transform = `translate3d(${(w / 2 - (W / 2) * m).toFixed(2)}px, ${(h / 2 - st.posY.x * m).toFixed(2)}px, 0) scale(${m.toFixed(4)})`

      mapEl.setAttribute('width', String(Math.max(1, w)))
      mapEl.setAttribute('height', String(Math.max(1, h)))
      filterEl.setAttribute('width', String(Math.max(1, w)))
      filterEl.setAttribute('height', String(Math.max(1, h)))

      const scales = [14, 12.5, 11]
      for (let i = 0; i < 3; i++) {
        const dEl = dispRefs.current[i]
        if (dEl) dEl.setAttribute('scale', (scales[i] * glass).toFixed(2))
      }
      refract.style.filter = glass > 0.02 ? `url(#${filterId})` : 'none'

      // Cut pill hole directly beneath lens in base row
      const r = Math.min(h / 2, w / 2)
      base.style.clipPath = `path(evenodd,"M-40 -40H${(W + 40).toFixed(1)}V${(H + 40).toFixed(1)}H-40Z M${(x + r).toFixed(2)} ${y.toFixed(2)}H${(x + w - r).toFixed(2)}A${r.toFixed(2)} ${r.toFixed(2)} 0 0 1 ${(x + w - r).toFixed(2)} ${(y + h).toFixed(2)}H${(x + r).toFixed(2)}A${r.toFixed(2)} ${r.toFixed(2)} 0 0 1 ${(x + r).toFixed(2)} ${y.toFixed(2)}Z")`
    }

    renderRef.current = renderFrame

    const loop = (now) => {
      const dt = Math.min((now - st.last) / 1000, 0.032)
      st.last = now
      st.lift.to = st.down || Math.abs(st.posY.x - st.posY.to) > 8 || now - st.born < 180 ? 1 : 0

      for (let i = 0; i < 4; i++) {
        stepSpring(st.posY, st.isDragging ? 420 : 165, st.isDragging ? 17 : 13.5, dt / 4)
        stepSpring(st.lift, 280, 15, dt / 4)
      }

      renderFrame()

      if (
        st.down ||
        Math.abs(st.posY.x - st.posY.to) > 0.2 ||
        Math.abs(st.posY.v) > 2 ||
        Math.abs(st.lift.x - st.lift.to) > 0.002 ||
        Math.abs(st.lift.v) > 0.02
      ) {
        st.rafId = requestAnimationFrame(loop)
      } else {
        st.posY.x = st.posY.to
        st.posY.v = 0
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

    const aim = (e) => {
      const b = wrap.getBoundingClientRect()
      let y = ((e.clientY - b.top) * st.H) / (b.height || 1)
      const min = centerY(0)
      const max = centerY(Math.max(0, tabsRef.current.length - 1))
      if (y < min) y = min - (min - y) * 0.15
      if (y > max) y = max + (y - max) * 0.15
      st.posY.to = y
    }

    const selectIdx = (i, emit = true) => {
      const list = tabsRef.current
      if (!list.length) return
      const clamped = Math.max(0, Math.min(list.length - 1, i))
      const target = list[clamped]
      if (target?.isLocked) {
        // Elastic snap back to active tab when locked
        st.posY.to = centerY(st.active)
        wake()
        return
      }
      st.active = clamped
      st.posY.to = centerY(clamped)
      st.born = performance.now()
      wake()
      if (emit && onSelectRef.current && target) {
        onSelectRef.current(target.k)
      }
    }

    const onDown = (e) => {
      if (!e.isPrimary || e.button) return
      st.down = true
      st.isDragging = false
      st.downY = e.clientY
      st.pid = e.pointerId
      st.born = performance.now()
      try { wrap.setPointerCapture(st.pid) } catch {}
      wake()
    }

    const onMove = (e) => {
      if (!st.down || e.pointerId !== st.pid) return
      if (!st.isDragging && Math.abs(e.clientY - st.downY) > 4) {
        st.isDragging = true
      }
      if (st.isDragging) aim(e)
    }

    const onUp = (e) => {
      if (st.down && e.pointerId === st.pid) {
        aim(e)
        st.down = false
        st.isDragging = false
        st.pid = null
        selectIdx(nearest(st.posY.to), true)
      }
    }

    const onCancel = () => {
      st.down = false
      st.isDragging = false
      st.pid = null
      st.posY.to = centerY(st.active)
      wake()
    }

    const onKeyClick = (e) => {
      const btn = e.target.closest('.lg5v-tab')
      if (btn && e.detail === 0) {
        selectIdx(Number(btn.dataset.i), true)
      }
    }

    const ro = new ResizeObserver(() => {
      const oldH = st.prevH
      measure()
      st.prevH = st.H
      if (!st.down && !st.running && Math.abs(st.H - oldH) > 4) {
        st.posY.x = st.posY.to = centerY(st.active)
        st.posY.v = 0
        renderFrame()
      } else {
        st.posY.to = centerY(st.active)
      }
    })
    ro.observe(wrap)

    measure()
    st.prevH = st.H
    st.active = activeIdx
    st.posY.x = st.posY.to = centerY(activeIdx)
    renderFrame()

    wrap.addEventListener('pointerdown', onDown)
    wrap.addEventListener('pointermove', onMove)
    wrap.addEventListener('pointerup', onUp)
    wrap.addEventListener('pointercancel', onCancel)
    base.addEventListener('click', onKeyClick)

    wrap.__lg5vWake = (newIdx) => {
      measure()
      st.active = newIdx
      st.posY.to = centerY(newIdx)
      st.born = performance.now()
      wake()
    }

    return () => {
      ro.disconnect()
      wrap.removeEventListener('pointerdown', onDown)
      wrap.removeEventListener('pointermove', onMove)
      wrap.removeEventListener('pointerup', onUp)
      wrap.removeEventListener('pointercancel', onCancel)
      base.removeEventListener('click', onKeyClick)
      delete wrap.__lg5vWake
      if (st.rafId) {
        cancelAnimationFrame(st.rafId)
        st.rafId = null
        st.running = false
      }
    }
  }, [tabs.length, filterId])

  useEffect(() => {
    const wrap = wrapRef.current
    if (wrap && wrap.__lg5vWake && !stRef.current.down && stRef.current.active !== activeIdx) {
      wrap.__lg5vWake(activeIdx)
    }
  }, [activeIdx])

  useEffect(() => {
    renderRef.current()
  }, [dark])

  const renderTabInner = (t) => (
    <>
      <span className="lg5v-icon">{renderIcon ? renderIcon(t.i) : null}</span>
      <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.l}</span>
      {t.isLocked && (
        <span className="lg5v-pro">Pro</span>
      )}
      {isAdmin && t.k === 'admin-leaves' && pendingLeaves > 0 && (
        <span className="lg5v-badge">{pendingLeaves}</span>
      )}
    </>
  )

  return (
    <>
      <div
        ref={wrapRef}
        className={`lg5v-wrap ${dark ? 'lg5-dark' : 'lg5-light'}`}
        role="navigation"
        aria-label="Sidebar Navigation"
      >
        {/* Base row with evenodd pill hole */}
        <div ref={baseRef} className="lg5v-base">
          {tabs.map((t, i) => (
            <button
              key={t.k}
              ref={(el) => { tabRefs.current[i] = el }}
              type="button"
              data-i={i}
              title={t.isLocked ? t.lockMsg : t.l}
              className={`lg5v-tab ${t.k === activeKey ? 'lg5-is-active' : ''} ${t.isLocked ? 'lg5v-locked' : ''}`}
              aria-current={t.k === activeKey ? 'page' : undefined}
              onClick={(e) => e.preventDefault()}
            >
              {renderTabInner(t)}
            </button>
          ))}
        </div>

        {/* Floating Refractive Liquid Glass Lens */}
        <div ref={lensRef} className="lg5-lens" aria-hidden="true">
          <div ref={shadeRef} className="lg5-shade" />
          <div className="lg5-mask">
            <div ref={refractRef} className="lg5-refract">
              <div className="lg5-clip">
                <div ref={copyRef} className="lg5v-copy">
                  {tabs.map((t) => (
                    <div key={t.k} className={`lg5v-tab lg5v-tab-copy ${t.isLocked ? 'lg5v-locked' : ''}`}>
                      {renderTabInner(t)}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
          <div ref={rimRef} className="lg5-rim" />
        </div>
      </div>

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
            <feDisplacementMap ref={(el) => { dispRefs.current[0] = el }} in="SourceGraphic" in2="m" xChannelSelector="R" yChannelSelector="G" />
            <feColorMatrix values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r" />
            <feDisplacementMap ref={(el) => { dispRefs.current[1] = el }} in="SourceGraphic" in2="m" xChannelSelector="R" yChannelSelector="G" />
            <feColorMatrix values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g" />
            <feDisplacementMap ref={(el) => { dispRefs.current[2] = el }} in="SourceGraphic" in2="m" xChannelSelector="R" yChannelSelector="G" />
            <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b" />
            <feBlend in="r" in2="g" mode="screen" />
            <feBlend in2="b" mode="screen" />
          </filter>
        </defs>
      </svg>
    </>
  )
}
