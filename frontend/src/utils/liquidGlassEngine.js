// Liquid Glass Optical Physics Engine — Apple iOS 26 / WhatsApp Style
// True convex bezel refraction, curved Fresnel meniscus & subtle chromatic prism edge

export const DEFAULT_CONFIG = {
  glassThickness: 54,
  bezelWidth: 24,
  ior: 1.54,
  scaleRatio: 1.65,
  blur: 0,
  specularOpacity: 0.52,
  specularSat: 1.45,
  chromatic: 1.6,
  tintColor: '255,252,246',
  tintOpacity: 0.05,
  innerShadow: 'rgba(255,255,255,0.34)',
  innerShadowBlur: 4,
  innerShadowSpread: 1,
  balancedSpecular: true,
}

export const DEFAULT_SWITCHER_CONFIG = {
  glassThickness: 42,
  bezelWidth: 16,
  ior: 1.5,
  scaleRatio: 1.4,
  blur: 0,
  specularOpacity: 0.44,
  specularSat: 1.3,
  chromatic: 1.0,
  tintColor: '255,252,246',
  tintOpacity: 0.04,
  innerShadow: 'rgba(255,255,255,0.28)',
  innerShadowBlur: 3,
  innerShadowSpread: 1,
  balancedSpecular: true,
}

const targets = new Map()
let sharedDefs = null

// Squircle-convex glass surface dome profile (smooth rounded shoulder into flat crown)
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
  const r = radius
  const rSq = r * r
  const r1Sq = (r + 1) ** 2
  const rBSq = Math.max(r - bezelWidth, 0) ** 2
  const wB = w - r * 2
  const hB = h - r * 2
  const S = profile.length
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
      const cos = x / dist
      const sin = y / dist
      const bi = Math.min(((fromSide / Math.max(bezelWidth, 1)) * S) | 0, S - 1)
      const disp = profile[bi] || 0
      const dX = (-cos * disp) / maxDisp
      const dY = (-sin * disp) / maxDisp
      const idx = (y1 * w + x1) * 4
      d[idx] = Math.max(0, Math.min(255, (128 + dX * 127 * op + 0.5) | 0))
      d[idx + 1] = Math.max(0, Math.min(255, (128 + dY * 127 * op + 0.5) | 0))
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
  const r = radius
  const rSq = r * r
  const r1Sq = (r + 1) ** 2
  const rBSq = Math.max(r - bezelWidth, 0) ** 2
  const wB = w - r * 2
  const hB = h - r * 2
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
      const cos = x / dist
      const sin = -y / dist
      const dot = balanced ? Math.max(0.28, Math.abs(cos * sv[0] + sin * sv[1])) : Math.abs(cos * sv[0] + sin * sv[1])
      // Smooth curved Fresnel reflection across the entire pill bezel
      const t = Math.max(0, Math.min(1, 1 - fromSide / Math.max(bezelWidth, 1)))
      const edge = Math.pow(t, 1.85)
      const coeff = dot * edge
      const col = Math.min(255, (255 * coeff) | 0)
      const alpha = Math.min(255, (255 * coeff * op) | 0)
      const idx = (y1 * w + x1) * 4
      d[idx] = col
      d[idx + 1] = col
      d[idx + 2] = col
      d[idx + 3] = alpha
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
  const bezel = Math.max(4, Math.min(c.bezelWidth, radius - 1, Math.min(w, h) / 2 - 1))
  const profile = calcRefractionProfile(c.glassThickness, bezel, c.ior, 128)
  const maxDisp = Math.max(...Array.from(profile).map(Math.abs)) || 1
  const dispUrl = generateDisplacementMap(w, h, radius, bezel, profile, maxDisp)
  const specUrl = generateSpecularMap(w, h, radius, Math.min(radius, bezel * 1.9), !!c.balancedSpecular)
  const scale = maxDisp * c.scaleRatio
  const chrom = Number(c.chromatic) || 0

  const pad = 0.25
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

  const blurVal = c.blur || 0
  const blur = svgEl('feGaussianBlur', { in: 'SourceGraphic', stdDeviation: String(blurVal), result: 'blurred' })
  const dispImg = svgEl('feImage', { href: dispUrl, x: 0, y: 0, width: w, height: h, result: 'disp_map' })

  if (chrom > 0) {
    // True optical chromatic dispersion: R/G/B slightly shifted along the convex glass curve
    const dispR = svgEl('feDisplacementMap', { in: 'blurred', in2: 'disp_map', scale: scale + chrom * 2.2, xChannelSelector: 'R', yChannelSelector: 'G', result: 'dR' })
    const dispG = svgEl('feDisplacementMap', { in: 'blurred', in2: 'disp_map', scale, xChannelSelector: 'R', yChannelSelector: 'G', result: 'dG' })
    const dispB = svgEl('feDisplacementMap', { in: 'blurred', in2: 'disp_map', scale: Math.max(1, scale - chrom * 2.2), xChannelSelector: 'R', yChannelSelector: 'G', result: 'dB' })

    const mR = svgEl('feColorMatrix', { in: 'dR', type: 'matrix', values: '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0', result: 'onlyR' })
    const mG = svgEl('feColorMatrix', { in: 'dG', type: 'matrix', values: '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0', result: 'onlyG' })
    const mB = svgEl('feColorMatrix', { in: 'dB', type: 'matrix', values: '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0', result: 'onlyB' })
    const rg = svgEl('feBlend', { in: 'onlyR', in2: 'onlyG', mode: 'screen', result: 'RG' })
    const rgb = svgEl('feBlend', { in: 'RG', in2: 'onlyB', mode: 'screen', result: 'displaced' })
    const sat = svgEl('feColorMatrix', { in: 'displaced', type: 'saturate', values: String(c.specularSat), result: 'displaced_sat' })
    const spec = svgEl('feImage', { href: specUrl, x: 0, y: 0, width: w, height: h, result: 'spec_layer' })
    const comp = svgEl('feComposite', { in: 'displaced_sat', in2: 'spec_layer', operator: 'in', result: 'spec_masked' })
    const tr = svgEl('feComponentTransfer', { in: 'spec_layer', result: 'spec_faded' })
    tr.appendChild(svgEl('feFuncA', { type: 'linear', slope: String(c.specularOpacity) }))
    const b1 = svgEl('feBlend', { in: 'spec_masked', in2: 'displaced', mode: 'normal', result: 'with_sat' })
    const b2 = svgEl('feBlend', { in: 'spec_faded', in2: 'with_sat', mode: 'screen' })
    filter.append(blur, dispImg, dispR, dispG, dispB, mR, mG, mB, rg, rgb, sat, spec, comp, tr, b1, b2)
  } else {
    const dispMap = svgEl('feDisplacementMap', { in: 'blurred', in2: 'disp_map', scale, xChannelSelector: 'R', yChannelSelector: 'G', result: 'displaced' })
    const sat = svgEl('feColorMatrix', { in: 'displaced', type: 'saturate', values: String(c.specularSat), result: 'displaced_sat' })
    const spec = svgEl('feImage', { href: specUrl, x: 0, y: 0, width: w, height: h, result: 'spec_layer' })
    const comp = svgEl('feComposite', { in: 'displaced_sat', in2: 'spec_layer', operator: 'in', result: 'spec_masked' })
    const tr = svgEl('feComponentTransfer', { in: 'spec_layer', result: 'spec_faded' })
    tr.appendChild(svgEl('feFuncA', { type: 'linear', slope: String(c.specularOpacity) }))
    const b1 = svgEl('feBlend', { in: 'spec_masked', in2: 'displaced', mode: 'normal', result: 'with_sat' })
    const b2 = svgEl('feBlend', { in: 'spec_faded', in2: 'with_sat', mode: 'screen' })
    filter.append(blur, dispImg, dispMap, sat, spec, comp, tr, b1, b2)
  }
  return filter
}

export function applyGlass(el, cfgGetter = () => DEFAULT_CONFIG) {
  if (!el || typeof document === 'undefined') return
  if (targets.has(el)) return
  if (getComputedStyle(el).position === 'static') el.style.position = 'relative'

  const refr = document.createElement('div')
  refr.className = 'lg-layer'
  refr.style.cssText = 'position:absolute;inset:0;z-index:0;pointer-events:none;border-radius:inherit;'
  const tint = document.createElement('div')
  tint.className = 'lg-layer'
  tint.style.cssText = 'position:absolute;inset:0;z-index:0;pointer-events:none;border-radius:inherit;'
  el.insertBefore(tint, el.firstChild)
  el.insertBefore(refr, el.firstChild)

  let filterNode = null
  let timer = null
  let lastKey = ''

  function rebuild() {
    ensureDefs()
    const rect = el.getBoundingClientRect()
    const w = Math.round(el.offsetWidth || rect.width)
    const h = Math.round(el.offsetHeight || rect.height)
    if (w < 8 || h < 8) return
    const dataR = parseFloat(el.getAttribute('data-radius') || '0')
    const cssR = parseFloat(getComputedStyle(el).borderTopLeftRadius || '0')
    const r = Math.max(2, Math.min(dataR || cssR || 999, w / 2, h / 2))
    const cfg = cfgGetter()
    const key = `${w}x${h}x${r}x${cfg.scaleRatio}x${cfg.ior}x${cfg.chromatic}`
    if (key === lastKey) return
    lastKey = key
    if (filterNode) filterNode.remove()
    const id = 'demo-lg-' + Math.random().toString(36).slice(2, 10)
    filterNode = buildSvgGlassFilter(id, w, h, r, cfg)
    if (sharedDefs) sharedDefs.appendChild(filterNode)
    refr.style.borderRadius = r + 'px'
    refr.style.backdropFilter = `url(#${id})`
    refr.style.webkitBackdropFilter = `url(#${id})`
    tint.style.borderRadius = r + 'px'
    tint.style.backgroundColor = `rgba(${cfg.tintColor},${cfg.tintOpacity})`
    tint.style.boxShadow = `inset 0 0 ${cfg.innerShadowBlur}px ${cfg.innerShadowSpread}px ${cfg.innerShadow}`
  }

  function schedule() {
    clearTimeout(timer)
    timer = setTimeout(rebuild, 24)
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
