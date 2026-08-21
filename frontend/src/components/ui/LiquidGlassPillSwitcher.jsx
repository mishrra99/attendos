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
  const OVERSHOOT = 24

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
    const dur = customDuration || 0.48
    ind.style.transition = `left ${dur}s cubic-bezier(0.34, 2.35, 0.64, 1), width ${dur * 0.8}s cubic-bezier(0.22, 1.45, 0.36, 1), transform 0.44s cubic-bezier(0.34, 2.35, 0.64, 1), background-color 0.25s ease, box-shadow 0.25s ease`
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
      indicator.classList.remove('bouncing')
      indicator.classList.add('interacting')
      container.classList.add('engaged')
      enableGlass(indicator, () => ({
        ...DEFAULT_SWITCHER_CONFIG,
        glassThickness: 45,
        bezelWidth: 20,
        ior: 1.50,
        scaleRatio: 1.20,
        blur: 0,
        specularOpacity: 0.65,
        balancedSpecular: true
      }))
    }

    function endInteraction() {
      clearTimeout(finishTimer)
      finishTimer = setTimeout(() => {
        indicator.classList.remove('interacting')
        indicator.classList.remove('bouncing')
        resetButtonRefraction()
        indicator.style.transform = ''
        indicator.style.transition = ''
        nav.classList.remove('dragging')
        container.classList.remove('engaged')
        removeGlass(indicator)
      }, 450)
    }

    function dragMove(clientX) {
      const { navRect, scale } = getMetrics()
      let localX = (clientX - navRect.left) * scale
      
      const now = performance.now()
      const dt = Math.max(1, now - lastPointerTime)
      const instantVx = (clientX - lastPointerX) / dt
      velocityX = velocityX * 0.50 + instantVx * 0.50
      lastPointerX = clientX
      lastPointerTime = now

      const rawNearest = nearestIndex(localX)
      const nearestM = getItemMetrics(rawNearest)
      const distToCenter = localX - nearestM.center
      if (Math.abs(distToCenter) < 32) {
        localX -= distToCenter * 0.25
      }

      const w = pressWidth || getItemMetrics(activeIndexRef.current).width
      let left = localX - w / 2
      const maxLeft = nav.clientWidth - w - 3
      left = Math.min(Math.max(left, 3 - OVERSHOOT), maxLeft + OVERSHOOT)
      
      indicator.style.transition = 'none'
      indicator.style.left = `${left}px`
      indicator.style.width = `${w}px`

      const speed = Math.min(Math.abs(velocityX) * 3.4, 2.2)
      const dir = Math.sign(velocityX) || 0
      const stretchX = (1.12 + speed * 0.36).toFixed(3)
      const squishY = Math.max(0.68, (1.06 - speed * 0.22)).toFixed(3)
      const skewAngle = (-dir * speed * 7.5).toFixed(2)
      const tiltAngle = (dir * speed * 4.0).toFixed(2)

      indicator.style.transform = `scale(${stretchX}, ${squishY}) skewX(${skewAngle}deg) rotate(${tiltAngle}deg)`

      // Live optical lens refraction and magnification on underlying labels
      const pillCenter = left + w / 2
      buttons.forEach((btn, i) => {
        const m = getItemMetrics(i)
        const dist = Math.abs(pillCenter - m.center)
        const pillRadius = w * 0.70
        const content = btn.querySelector('span') || btn

        if (dist < pillRadius) {
          const normDist = dist / pillRadius
          const lensBulge = (1 + (1 - normDist) * 0.22).toFixed(3)
          const lensDisplace = (((pillCenter - m.center) / pillRadius) * 6.0).toFixed(2)
          
          if (content && content !== btn) {
            content.style.transform = `scale(${lensBulge}) translateX(${-lensDisplace}px)`
            content.style.filter = `drop-shadow(0 0 8px rgba(99, 102, 241, 0.8)) brightness(1.25)`
            content.style.transition = 'none'
          }
        } else {
          if (content && content !== btn && content.style.transform) {
            content.style.transform = ''
            content.style.filter = ''
            content.style.transition = 'transform 0.3s ease, filter 0.3s ease'
          }
        }
      })

      targetIndex = nearestIndex(localX)
    }

    function resetButtonRefraction() {
      buttons.forEach((btn) => {
        const content = btn.querySelector('span')
        if (content) {
          content.style.transform = ''
          content.style.filter = ''
          content.style.transition = 'transform 0.45s cubic-bezier(0.34, 1.85, 0.64, 1), filter 0.35s ease'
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
      resetButtonRefraction()
      indicator.style.transition = 'left 0.48s cubic-bezier(0.34, 2.35, 0.64, 1), width 0.38s cubic-bezier(0.22, 1.45, 0.36, 1), transform 0.46s cubic-bezier(0.34, 2.35, 0.64, 1)'
      indicator.style.transform = 'scale(1)'
      indicator.classList.add('bouncing')
      if (onChange && items[targetIndex]) {
        onChange(items[targetIndex].id || items[targetIndex].value)
      }
      snapToIndex(targetIndex, true, 0.48)
      setTimeout(() => {
        if (indicator) indicator.classList.remove('bouncing')
      }, 550)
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
      resetButtonRefraction()
      indicator.style.transition = 'left 0.48s cubic-bezier(0.34, 2.35, 0.64, 1), transform 0.46s cubic-bezier(0.34, 2.35, 0.64, 1)'
      indicator.style.transform = 'scale(1)'
      indicator.classList.add('bouncing')
      snapToIndex(activeIndexRef.current, true, 0.48)
      setTimeout(() => {
        if (indicator) indicator.classList.remove('bouncing')
      }, 550)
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
      const dynamicDuration = Math.min(0.58, Math.max(0.42, 0.38 + distance * 0.045))

      snapToIndex(activeIndex, true, dynamicDuration)

      const settleTimer = setTimeout(() => {
        indicator.classList.remove('traveling')
        indicator.classList.add('bouncing')
        indicator.style.transition = ''
        setTimeout(() => {
          if (indicator) indicator.classList.remove('bouncing')
        }, 550)
      }, Math.round(dynamicDuration * 1000) - 30)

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
    const dynamicDuration = Math.min(0.58, Math.max(0.42, 0.38 + distance * 0.045))
    if (indicatorRef.current) {
      indicatorRef.current.classList.add('traveling')
      setTimeout(() => {
        if (indicatorRef.current) {
          indicatorRef.current.classList.remove('traveling')
          indicatorRef.current.classList.add('bouncing')
          setTimeout(() => {
            if (indicatorRef.current) indicatorRef.current.classList.remove('bouncing')
          }, 550)
        }
      }, Math.round(dynamicDuration * 1000) - 30)
    }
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
