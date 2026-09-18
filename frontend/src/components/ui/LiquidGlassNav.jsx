import React, { useEffect, useRef, useCallback, useState } from 'react'
import { applyGlass, enableGlass, removeGlass, DEFAULT_CONFIG, DEFAULT_SWITCHER_CONFIG } from '../../utils/liquidGlassEngine'

export default function LiquidGlassNav({
  items = [],
  activeId,
  onSelect,
  onExpand,
  className = '',
  id = 'liquid-glass-nav',
  collapsed = false,
  primaryColor = '#00F0FF',
  inactiveColor = '#94A3B8',
  labeled = true,
  fadeGradient = false,
  hapticFeedback = true,
}) {
  const navWrapRef = useRef(null)
  const navInnerRef = useRef(null)
  const glowRef = useRef(null)
  const indicatorRef = useRef(null)
  const itemRefs = useRef([])
  const prevActiveIndexRef = useRef(0)
  const settleTimerRef = useRef(null)
  const hasMountedRef = useRef(false)
  const prevCollapsedRef = useRef(collapsed)
  const [isHovered, setIsHovered] = useState(false)

  const onSelectRef = useRef(onSelect)
  useEffect(() => {
    onSelectRef.current = onSelect
  }, [onSelect])

  const activeIndex = Math.max(0, items.findIndex(item => item.id === activeId || item.path === activeId))
  const activeIndexRef = useRef(activeIndex)
  activeIndexRef.current = activeIndex

  const DRAG_THRESHOLD = 3
  const OVERSHOOT = 12

  // Measure element geometry from DOM
  const getNavMetrics = useCallback(() => {
    const nav = navInnerRef.current
    if (!nav) return { navRect: { left: 0, width: 0, top: 0, height: 0 }, scale: 1 }
    const nr = nav.getBoundingClientRect()
    const sx = nr.width > 0 ? nav.clientWidth / nr.width : 1
    return { navRect: nr, scale: sx }
  }, [])

  const getItemMetrics = useCallback((idx) => {
    const btn = itemRefs.current[idx]
    if (!btn || btn.offsetWidth === 0) {
      return { left: 6, width: 78, center: 45, top: 4 }
    }
    const left = btn.offsetLeft
    const width = btn.offsetWidth
    return { left, width, center: left + width / 2, top: btn.offsetTop }
  }, [])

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
      ind.style.transition = 'none'
      ind.style.left = `${left}px`
      ind.style.width = `${width}px`
      void ind.offsetWidth // force layout reflow
      return
    }
    const dur = customDuration || 0.55
    ind.style.transition = `left ${dur}s cubic-bezier(0.25, 1, 0.35, 1), width ${dur * 0.85}s cubic-bezier(0.22, 1.15, 0.36, 1), transform ${Math.min(dur * 0.75, 0.5)}s cubic-bezier(0.25, 1, 0.35, 1), background 0.25s ease, border-color 0.25s ease, box-shadow 0.25s ease`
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

      // Smooth refined liquid elastic stretch & fluid tilt during left-right drag
      const speed = Math.min(Math.abs(velocityX) * 2.0, 1.5)
      const dir = Math.sign(velocityX) || 0
      const stretchX = (1.05 + speed * 0.15).toFixed(3)
      const squishY = Math.max(0.85, (1.02 - speed * 0.10)).toFixed(3)
      const skewAngle = (-dir * speed * 3.5).toFixed(2)
      const tiltAngle = (dir * speed * 2.0).toFixed(2)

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
          icon.style.transition = 'transform 0.45s cubic-bezier(0.25, 1, 0.35, 1), filter 0.35s ease'
        }
        if (label) {
          label.style.transform = ''
          label.style.filter = ''
          label.style.transition = 'transform 0.45s cubic-bezier(0.25, 1, 0.35, 1)'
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
      indicator.style.transition = 'left 0.46s cubic-bezier(0.25, 1, 0.35, 1), width 0.38s cubic-bezier(0.22, 1.15, 0.36, 1), transform 0.40s cubic-bezier(0.25, 1, 0.35, 1)'
      indicator.style.transform = 'scale(1)'
      indicator.classList.add('bouncing')
      if (onSelectRef.current && items[targetIndex]) {
        onSelectRef.current(items[targetIndex])
      }
      snapToIndex(targetIndex, true, 0.46)
      setTimeout(() => {
        if (indicator) indicator.classList.remove('bouncing')
      }, 400)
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
        beginInteraction(e.clientX, e.clientY)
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
      if (dragMode) {
        finishSelection()
      } else {
        endInteraction()
      }
      pointerId = null
      dragMode = false
    }

    function onPointerCancel(e) {
      if (pointerId !== null && e.pointerId !== pointerId) return
      clearPointerHandlers()
      if (dragMode) {
        nav.classList.remove('dragging')
        resetIconRefraction()
        indicator.style.transition = 'left 0.46s cubic-bezier(0.25, 1, 0.35, 1), transform 0.40s cubic-bezier(0.25, 1, 0.35, 1)'
        indicator.style.transform = 'scale(1)'
        indicator.classList.add('bouncing')
        snapToIndex(activeIndexRef.current, true, 0.46)
        setTimeout(() => {
          if (indicator) indicator.classList.remove('bouncing')
        }, 400)
        endInteraction()
      }
      pointerId = null
      dragMode = false
    }

    function armPointer(idx, e) {
      clearPointerHandlers()
      pointerId = e.pointerId
      dragMode = false
      targetIndex = idx
      pressX = e.clientX
      pressY = e.clientY
      lastPointerX = e.clientX
      lastPointerTime = performance.now()
      velocityX = 0
      pressWidth = getItemMetrics(idx).width

      window.addEventListener('pointermove', onPointerMove, { passive: true })
      window.addEventListener('pointerup', onPointerUp, { passive: true })
      window.addEventListener('pointercancel', onPointerCancel, { passive: true })
    }

    const unbindList = buttons.map((btn, idx) => {
      btn.style.touchAction = 'none'
      btn.style.userSelect = 'none'
      btn.style.webkitUserSelect = 'none'
      const onDown = (e) => {
        if (e.isPrimary === false) return
        armPointer(idx, e)
      }
      btn.addEventListener('pointerdown', onDown)
      return () => btn.removeEventListener('pointerdown', onDown)
    })

    const onNavDown = (e) => {
      if (e.isPrimary === false) return
      if (e.target.closest('.ios-item')) return // button handler will manage it
      const { navRect, scale } = getNavMetrics()
      const localX = (e.clientX - navRect.left) * scale
      const nearest = nearestIndex(localX)
      armPointer(nearest, e)
    }
    nav.addEventListener('pointerdown', onNavDown)

    // Initial mount calibration (only once on initial load)
    const initialTimer = setTimeout(() => {
      snapToIndex(activeIndexRef.current, false)
    }, 60)
    const handleResize = () => snapToIndex(activeIndexRef.current, false)
    window.addEventListener('resize', handleResize)

    return () => {
      clearTimeout(initialTimer)
      clearTimeout(finishTimer)
      clearTimeout(settleTimerRef.current)
      clearPointerHandlers()
      window.removeEventListener('resize', handleResize)
      nav.removeEventListener('pointerdown', onNavDown)
      unbindList.forEach(u => u())
      removeGlass(navWrap)
      removeGlass(indicator)
    }
  }, [items.length, getItemMetrics, getNavMetrics, setGlow, snapToIndex])

  // Smooth liquid spring transition when activeIndex changes (e.g. via scroll spy)
  useEffect(() => {
    const indicator = indicatorRef.current
    if (!indicator) return

    if (prevActiveIndexRef.current !== activeIndex) {
      // Calculate travel distance across tabs with graceful, visible pacing
      const distance = Math.abs(activeIndex - prevActiveIndexRef.current)
      const dynamicDuration = Math.min(0.78, Math.max(0.48, 0.44 + distance * 0.042))

      // Trigger liquid traveling deformation
      indicator.classList.remove('bouncing')
      indicator.classList.add('traveling')

      // Smoothly animate indicator position with distance-scaled spring
      snapToIndex(activeIndex, true, dynamicDuration)

      clearTimeout(settleTimerRef.current)
      settleTimerRef.current = setTimeout(() => {
        if (indicator) {
          indicator.classList.remove('traveling')
          indicator.classList.add('bouncing')
          setTimeout(() => {
            if (indicator) indicator.classList.remove('bouncing')
          }, 350)
        }
      }, Math.round(dynamicDuration * 1000) - 20)

      prevActiveIndexRef.current = activeIndex
      return () => clearTimeout(settleTimerRef.current)
    }
  }, [activeIndex, snapToIndex])

  // Smooth Click Navigation with Animated Scroll & Distance-Scaled Cross-Bar Glide
  const handleItemClick = (e, item, idx) => {
    e.preventDefault()

    // Native physical haptic vibration (Android / iOS web)
    if (hapticFeedback && typeof navigator !== 'undefined' && navigator.vibrate) {
      try {
        navigator.vibrate(12)
      } catch (err) {
        // Ignore fallback
      }
    }
    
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

    // Instantly initiate the smooth cross-bar glide
    const prevIdx = activeIndexRef.current
    if (prevIdx !== idx) {
      const distance = Math.abs(idx - prevIdx)
      const dynamicDuration = Math.min(0.78, Math.max(0.48, 0.44 + distance * 0.042))
      const indicator = indicatorRef.current
      if (indicator) {
        indicator.classList.remove('bouncing')
        indicator.classList.add('traveling')
      }
      snapToIndex(idx, true, dynamicDuration)
      prevActiveIndexRef.current = idx
      activeIndexRef.current = idx

      clearTimeout(settleTimerRef.current)
      settleTimerRef.current = setTimeout(() => {
        if (indicator) {
          indicator.classList.remove('traveling')
          indicator.classList.add('bouncing')
          setTimeout(() => {
            if (indicator) indicator.classList.remove('bouncing')
          }, 350)
        }
      }, Math.round(dynamicDuration * 1000) - 20)
    }

    if (onSelectRef.current) {
      onSelectRef.current(item)
    }
  }

  // Auto recalibrate indicator pill geometry when collapsed state toggles
  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true
      return
    }
    if (prevCollapsedRef.current !== collapsed) {
      prevCollapsedRef.current = collapsed
      const t1 = setTimeout(() => snapToIndex(activeIndexRef.current, true, 0.40), 20)
      const t2 = setTimeout(() => snapToIndex(activeIndexRef.current, false), 420)
      return () => {
        clearTimeout(t1)
        clearTimeout(t2)
      }
    }
  }, [collapsed, snapToIndex])

  return (
    <header 
      ref={navWrapRef}
      className={`ios26-nav lg-demo-target ${collapsed ? 'collapsed' : ''} ${className}`}
      data-radius="999"
      id={id}
      onMouseEnter={() => {
        setIsHovered(true)
        if (collapsed && onExpand) onExpand()
      }}
      onTouchStart={() => {
        if (collapsed && onExpand) onExpand()
      }}
      onClick={() => {
        if (collapsed && onExpand) onExpand()
      }}
      onMouseLeave={() => {
        setIsHovered(false)
        if (navInnerRef.current) navInnerRef.current.style.setProperty('--ga', '0')
      }}
      onMouseMove={(e) => setGlow(e.clientX, e.clientY, 0.20)}
      onDragStart={(e) => e.preventDefault()}
      style={{
        userSelect: 'none',
        WebkitUserSelect: 'none',
        '--nav-primary': primaryColor,
        '--nav-inactive': inactiveColor,
      }}
    >
      {/* Native Glass Fade Gradient — smooth screen transition behind floating pill */}
      {fadeGradient && <div className="glass-fade-gradient" aria-hidden="true" />}

      <div 
        ref={navInnerRef}
        className={`ios26-nav-inner ${isHovered ? 'hover-active' : ''}`}
        style={{ userSelect: 'none', WebkitUserSelect: 'none', touchAction: 'none' }}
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
          const title = item.title || item.label

          return (
            <a
              key={item.id || item.path || idx}
              ref={(el) => (itemRefs.current[idx] = el)}
              href={item.href || item.path || '#'}
              onClick={(e) => handleItemClick(e, item, idx)}
              className={`ios-item ${isSelected ? 'active' : ''} ${!labeled ? 'no-label' : ''}`}
              role="tab"
              aria-current={isSelected ? 'page' : undefined}
              aria-selected={isSelected}
              aria-label={item.accessibilityLabel || title}
              title={title}
              draggable={false}
              onDragStart={(e) => e.preventDefault()}
              style={{ userSelect: 'none', WebkitUserSelect: 'none', touchAction: 'none' }}
            >
              <div className="ios-icon-wrapper" style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                {React.isValidElement(Icon) ? (
                  Icon
                ) : Icon ? (
                  <Icon className="ios-icon" size={22} />
                ) : null}
                
                {/* Native Red Capsule Notification Badge */}
                {item.badge != null && (
                  <span className="glass-tab-badge">
                    {typeof item.badge === 'number' && item.badge > 99 ? '99+' : String(item.badge)}
                  </span>
                )}
              </div>
              {labeled && <span>{title}</span>}
            </a>
          )
        })}
      </div>
    </header>
  )
}
