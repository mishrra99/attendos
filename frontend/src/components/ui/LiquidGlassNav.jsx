import React, { useEffect, useRef, useCallback, useState } from 'react'
import { applyGlass, enableGlass, removeGlass, DEFAULT_CONFIG, DEFAULT_SWITCHER_CONFIG } from '../../utils/liquidGlassEngine'

export default function LiquidGlassNav({
  items = [],
  activeId,
  onSelect,
  className = '',
  id = 'liquid-glass-nav',
  collapsed = false,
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
  const OVERSHOOT = 28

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
    const dur = customDuration || 0.52
    ind.style.transition = `left ${dur}s cubic-bezier(0.34, 2.35, 0.64, 1), width ${dur * 0.8}s cubic-bezier(0.22, 1.45, 0.36, 1), transform 0.48s cubic-bezier(0.34, 2.35, 0.64, 1), background-color 0.25s ease, box-shadow 0.25s ease`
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

      beginInteraction(e.clientX, e.clientY)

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

    const initialTimer = setTimeout(() => snapToIndex(activeIndexRef.current, false), 40)
    const handleResize = () => snapToIndex(activeIndexRef.current, false)
    window.addEventListener('resize', handleResize)

    return () => {
      clearTimeout(initialTimer)
      clearTimeout(finishTimer)
      clearPointerHandlers()
      window.removeEventListener('resize', handleResize)
      nav.removeEventListener('pointerdown', onNavDown)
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
      // Trigger liquid traveling deformation & bounce
      indicator.classList.add('traveling')
      
      // Calculate travel distance across tabs
      const distance = Math.abs(activeIndex - prevActiveIndexRef.current)
      const dynamicDuration = Math.min(0.72, Math.max(0.48, 0.44 + distance * 0.045))

      // Update ambient cursor glow to target tab center
      const m = getItemMetrics(activeIndex)
      const navRect = nav.getBoundingClientRect()
      const glowX = navRect.left + m.center
      const glowY = navRect.top + navRect.height / 2
      setGlow(glowX, glowY, 0.22)

      // Smoothly animate indicator position with distance-scaled spring
      snapToIndex(activeIndex, true, dynamicDuration)

      // Settle liquid deformation with bouncy landing after transition completes
      const settleTimer = setTimeout(() => {
        indicator.classList.remove('traveling')
        indicator.classList.add('bouncing')
        indicator.style.transition = ''
        setGlow(glowX, glowY, 0)
        setTimeout(() => {
          if (indicator) indicator.classList.remove('bouncing')
        }, 580)
      }, Math.round(dynamicDuration * 1000) - 30)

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

    // Distance-scaled smooth glide duration with bouncy spring
    const distance = Math.abs(idx - activeIndexRef.current)
    const dynamicDuration = Math.min(0.75, Math.max(0.48, 0.44 + distance * 0.045))

    if (indicatorRef.current) {
      indicatorRef.current.classList.add('traveling')
      setTimeout(() => {
        if (indicatorRef.current) {
          indicatorRef.current.classList.remove('traveling')
          indicatorRef.current.classList.add('bouncing')
          indicatorRef.current.style.transition = ''
          setTimeout(() => {
            if (indicatorRef.current) indicatorRef.current.classList.remove('bouncing')
          }, 580)
        }
      }, Math.round(dynamicDuration * 1000) - 30)
    }
    
    snapToIndex(idx, true, dynamicDuration)
  }

  // Auto recalibrate indicator pill geometry when collapsed state toggles
  useEffect(() => {
    const t1 = setTimeout(() => snapToIndex(activeIndexRef.current, true, 0.40), 20)
    const t2 = setTimeout(() => snapToIndex(activeIndexRef.current, true, 0.35), 180)
    const t3 = setTimeout(() => snapToIndex(activeIndexRef.current, false), 420)
    return () => {
      clearTimeout(t1)
      clearTimeout(t2)
      clearTimeout(t3)
    }
  }, [collapsed, snapToIndex])

  return (
    <header 
      ref={navWrapRef}
      className={`ios26-nav lg-demo-target ${collapsed ? 'collapsed' : ''} ${className}`}
      data-radius="999"
      id={id}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => {
        setIsHovered(false)
        if (navInnerRef.current) navInnerRef.current.style.setProperty('--ga', '0')
      }}
      onMouseMove={(e) => setGlow(e.clientX, e.clientY, 0.20)}
      onDragStart={(e) => e.preventDefault()}
      style={{ userSelect: 'none', WebkitUserSelect: 'none' }}
    >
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

          return (
            <a
              key={item.id || item.path || idx}
              ref={(el) => (itemRefs.current[idx] = el)}
              href={item.href || item.path || '#'}
              onClick={(e) => handleItemClick(e, item, idx)}
              className={`ios-item ${isSelected ? 'active' : ''}`}
              aria-current={isSelected ? 'page' : undefined}
              draggable={false}
              onDragStart={(e) => e.preventDefault()}
              style={{ userSelect: 'none', WebkitUserSelect: 'none', touchAction: 'none' }}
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
