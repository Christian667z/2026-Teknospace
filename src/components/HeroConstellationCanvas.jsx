/* ==========================================================================
   HeroConstellationCanvas.jsx — constellation 3D fluide et posée du Hero :
   livre ouvert au-dessus d'un cerveau anatomique en réseau neuronal,
   positionnée à gauche, avec scintillement doux et sprites pré-rendus (60 fps)
   aux couleurs exactes : Violet (#5141DF), Jaune (#F6C945), Blanc (#FFFFFF).
   ========================================================================== */
import { useEffect, useRef } from 'react'

function seededRandom(seed) {
  let s = seed % 2147483647
  if (s <= 0) s += 2147483646
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

/* Silhouette anatomique nette du cerveau vu de profil (lobe frontal à gauche,
   lobe temporal arqué en bas, dôme pariétal, lobe occipital, cervelet et tronc). */
const BRAIN_OUTLINE = [
  [-0.86, 0.25],
  [-0.90, 0.10],
  [-0.83, -0.06],
  [-0.65, -0.19],
  [-0.36, -0.26],
  [0.02, -0.28],
  [0.40, -0.24],
  [0.68, -0.12],
  [0.86, 0.05],
  [0.91, 0.23],
  [0.79, 0.38],
  [0.64, 0.42], // encoche sous le lobe occipital
  [0.76, 0.50],
  [0.69, 0.62],
  [0.48, 0.67],
  [0.29, 0.60], // cervelet
  [0.24, 0.77],
  [0.28, 0.92],
  [0.15, 0.95],
  [0.07, 0.76],
  [0.02, 0.56], // tronc cérébral
  [-0.14, 0.52],
  [-0.36, 0.49],
  [-0.53, 0.41],
  [-0.71, 0.37],
  [-0.82, 0.32],
]

/* Plis corticaux internes pour souligner la structure du cerveau. */
const BRAIN_FOLDS = [
  [
    [-0.54, 0.28],
    [-0.28, 0.22],
    [0.04, 0.14],
    [0.34, 0.04],
  ],
  [
    [-0.44, -0.06],
    [-0.20, 0.03],
    [0.08, -0.04],
    [0.36, -0.12],
  ],
  [
    [0.29, 0.56],
    [0.46, 0.50],
    [0.65, 0.48],
  ],
]

function pointInPoly(x, y, poly) {
  let inside = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0]
    const yi = poly[i][1]
    const xj = poly[j][0]
    const yj = poly[j][1]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-9) + xi) {
      inside = !inside
    }
  }
  return inside
}

function buildSculptureGeometry() {
  const rand = seededRandom(202604)
  const nodes = []
  const edges = []
  const bookFacets = []
  const pulses = []

  const addNode = (x, y, z, group, size, colorType, extra = {}) => {
    const idx = nodes.length
    nodes.push({
      x,
      y,
      z,
      group,
      size,
      colorType, // 'violet' | 'violetLight' | 'yellow' | 'white'
      phase: rand() * Math.PI * 2,
      speed: 0.45 + rand() * 0.95, // scintillement lent et posé
      driftAmp: 0.0025 + rand() * 0.004,
      sparkle: rand() > 0.65,
      flare: rand() > 0.88,
      ...extra,
    })
    return idx
  }

  const scaleBrainX = 0.92
  const scaleBrainY = 0.72
  const offsetBrainY = 0.30

  // === 1. CERVEAU ANATOMIQUE EN CONSTELLATION ===
  const brainIndices = []

  // Contour net (chaque sommet du polygone + points interpolés)
  const outlineRing = []
  for (let i = 0; i < BRAIN_OUTLINE.length; i++) {
    const [x1, y1] = BRAIN_OUTLINE[i]
    const [x2, y2] = BRAIN_OUTLINE[(i + 1) % BRAIN_OUTLINE.length]
    const steps = 2
    for (let s = 0; s < steps; s++) {
      const t = s / steps
      const bx = (x1 + (x2 - x1) * t) * scaleBrainX
      const by = (y1 + (y2 - y1) * t) * scaleBrainY + offsetBrainY
      const bz = (rand() - 0.5) * 0.14
      const p = rand()
      const idx = addNode(
        bx,
        by,
        bz,
        'brain',
        1.15 + rand() * 1.1,
        p < 0.16 ? 'yellow' : p < 0.42 ? 'white' : 'violetLight',
        { flare: p > 0.9 },
      )
      outlineRing.push(idx)
      brainIndices.push(idx)
    }
  }
  for (let i = 0; i < outlineRing.length; i++) {
    edges.push([outlineRing[i], outlineRing[(i + 1) % outlineRing.length], 'brain-outline'])
  }

  // Plis corticaux internes
  for (const fold of BRAIN_FOLDS) {
    let prev = -1
    for (const [fx, fy] of fold) {
      const idx = addNode(
        fx * scaleBrainX,
        fy * scaleBrainY + offsetBrainY,
        0.12 + (rand() - 0.5) * 0.08,
        'brain',
        1.1 + rand() * 0.9,
        rand() < 0.35 ? 'yellow' : 'white',
      )
      brainIndices.push(idx)
      if (prev >= 0) edges.push([prev, idx, 'brain-outline'])
      prev = idx
    }
  }

  // Points intérieurs strictement contenus dans la silhouette du cerveau
  let attempts = 0
  let innerCount = 0
  while (innerCount < 76 && attempts < 600) {
    attempts++
    const px = -0.88 + rand() * 1.78
    const py = -0.26 + rand() * 1.18
    if (!pointInPoly(px, py, BRAIN_OUTLINE)) continue
    innerCount++
    const p = rand()
    const idx = addNode(
      px * scaleBrainX,
      py * scaleBrainY + offsetBrainY,
      (rand() - 0.5) * 0.34,
      'brain',
      0.95 + rand() * 1.25,
      p < 0.16 ? 'yellow' : p < 0.42 ? 'white' : p < 0.75 ? 'violetLight' : 'violet',
      { flare: p > 0.92 },
    )
    brainIndices.push(idx)
  }

  // Maillage neuronal propre entre voisins proches du cerveau
  for (let i = 0; i < brainIndices.length; i++) {
    const a = nodes[brainIndices[i]]
    let links = 0
    for (let j = i + 1; j < brainIndices.length; j++) {
      const b = nodes[brainIndices[j]]
      const dx = a.x - b.x
      const dy = a.y - b.y
      const dz = a.z - b.z
      if (dx * dx + dy * dy + dz * dz < 0.09) {
        edges.push([brainIndices[i], brainIndices[j], 'brain'])
        links++
        if (links >= 3) break
      }
    }
  }

  // === 2. LIVRE OUVERT EN CONSTELLATION 3D (partie haute) ===
  const cols = 6
  const rows = 5

  const buildPage = (side, zOffset, tiltLift, isPrimary) => {
    const grid = []
    for (let r = 0; r < rows; r++) {
      const v = r / (rows - 1)
      const rowList = []
      for (let c = 0; c < cols; c++) {
        const u = c / (cols - 1)
        const pageArch = Math.sin(u * Math.PI * 0.88) * 0.14
        const sideLift = side > 0 ? u * 0.12 : u * 0.02
        const px = side * (u * 0.74 + (1 - v) * 0.07 * side)
        const py = -0.82 + v * 0.70 - pageArch - sideLift - tiltLift
        const pz = (1 - u) * 0.12 - Math.sin(u * Math.PI * 0.8) * 0.16 + zOffset

        const isEdge = c === 0 || c === cols - 1 || r === 0 || r === rows - 1
        const p = rand()
        const colorType = isEdge
          ? p < 0.34
            ? 'yellow'
            : p < 0.8
              ? 'white'
              : 'violetLight'
          : p < 0.22
            ? 'yellow'
            : p < 0.6
              ? 'white'
              : 'violetLight'

        const size = isEdge ? 1.35 + rand() * 1.15 : 0.95 + rand() * 1.0
        const idx = addNode(px, py, pz, 'book', size, colorType, {
          flare: isEdge ? p > 0.68 : p > 0.9,
          sparkle: true,
        })
        rowList.push(idx)
      }
      grid.push(rowList)
    }

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cur = grid[r][c]
        if (c + 1 < cols) edges.push([cur, grid[r][c + 1], isPrimary ? 'book' : 'book-fan'])
        if (r + 1 < rows) edges.push([cur, grid[r + 1][c], isPrimary ? 'book' : 'book-fan'])
        if (r + 1 < rows && c + 1 < cols && isPrimary) {
          if ((r + c) % 2 === 0) edges.push([cur, grid[r + 1][c + 1], 'book'])
          bookFacets.push([cur, grid[r][c + 1], grid[r + 1][c + 1], (r + c) % 3 === 0])
          bookFacets.push([cur, grid[r + 1][c + 1], grid[r + 1][c], (r + c) % 2 === 0])
        }
      }
    }
  }

  buildPage(-1, 0, 0, true)
  buildPage(1, 0, 0, true)
  buildPage(1, -0.11, 0.035, false)
  buildPage(1, -0.22, 0.065, false)

  // Quelques impulsions douces sur les arêtes
  for (let i = 0; i < 16; i++) {
    const edgeIndex = Math.floor(rand() * edges.length)
    pulses.push({
      edgeIndex,
      speed: 0.18 + rand() * 0.18,
      offset: rand(),
      colorType: rand() < 0.65 ? 'yellow' : 'white',
      size: 1.5 + rand() * 0.9,
    })
  }

  return { nodes, edges, bookFacets, pulses }
}

function buildSkyStars(count = 135) {
  const rand = seededRandom(88421)
  const stars = []
  for (let i = 0; i < count; i++) {
    const r = rand()
    stars.push({
      x: rand(),
      y: rand(),
      size: 0.75 + rand() * 1.45,
      phase: rand() * Math.PI * 2,
      speed: 0.35 + rand() * 0.95, // scintillement doux, pas saccadé
      baseAlpha: 0.18 + rand() * 0.42,
      flare: rand() > 0.82,
      depth: 0.25 + rand() * 0.75,
      colorType: r < 0.24 ? 'yellow' : r < 0.7 ? 'white' : 'violetLight',
    })
  }
  return stars
}

/* Palette stricte TeknoSpace : Violet #5141DF, Jaune #F6C945, Blanc #FFFFFF */
const COLOR_MAP = {
  violet: '81, 65, 223',        // #5141DF
  violetLight: '154, 142, 255', // #9A8EFF
  yellow: '246, 201, 69',       // #F6C945
  white: '255, 255, 255',       // #FFFFFF
}

/* Pré-rend une texture d'étoile lumineuse une seule fois (zéro createRadialGradient par frame). */
function createGlowSprite(rgb) {
  const size = 64
  const c = document.createElement('canvas')
  c.width = size
  c.height = size
  const g = c.getContext('2d')
  if (!g) return c
  const half = size / 2
  const grad = g.createRadialGradient(half, half, 0, half, half, half)
  grad.addColorStop(0, `rgba(${rgb}, 0.95)`)
  grad.addColorStop(0.22, `rgba(${rgb}, 0.5)`)
  grad.addColorStop(0.55, `rgba(${rgb}, 0.14)`)
  grad.addColorStop(1, `rgba(${rgb}, 0)`)
  g.fillStyle = grad
  g.fillRect(0, 0, size, size)
  return c
}

export default function HeroConstellationCanvas({ variant = 'full' }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined
    const ctx = canvas.getContext('2d', { alpha: true })
    if (!ctx) return undefined

    const showSculpture = variant !== 'stars'
    const geometry = showSculpture ? buildSculptureGeometry() : null
    const skyStars = buildSkyStars(showSculpture ? 135 : 65)

    // Sprites pré-rendus en mémoire pour un rendu fluide à 60 fps sans lag
    const sprites = {
      violet: createGlowSprite(COLOR_MAP.violet),
      violetLight: createGlowSprite(COLOR_MAP.violetLight),
      yellow: createGlowSprite(COLOR_MAP.yellow),
      white: createGlowSprite(COLOR_MAP.white),
    }

    let width = 0
    let height = 0
    let dpr = 1
    let rafId = 0
    let pointerX = 0
    let pointerY = 0
    let targetX = 0
    let targetY = 0
    let inView = true
    let pageVisible = typeof document !== 'undefined' ? !document.hidden : true
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)

    const drawStarFlare = (x, y, radius, rgb, alpha) => {
      const arm = radius * 3.8
      ctx.strokeStyle = `rgba(${rgb}, ${alpha * 0.65})`
      ctx.lineWidth = 0.8
      ctx.beginPath()
      ctx.moveTo(x - arm, y)
      ctx.lineTo(x + arm, y)
      ctx.moveTo(x, y - arm)
      ctx.lineTo(x, y + arm)
      ctx.stroke()
    }

    const drawFrame = (timeMs) => {
      if (width < 2 || height < 2) return

      const t = timeMs * 0.001
      pointerX += (targetX - pointerX) * 0.035
      pointerY += (targetY - pointerY) * 0.035

      ctx.globalAlpha = 1
      ctx.globalCompositeOperation = 'source-over'
      ctx.clearRect(0, 0, width, height)

      // 1. Ciel d'étoiles douces et scintillantes
      for (let i = 0; i < skyStars.length; i++) {
        const s = skyStars[i]
        const wave = 0.5 + 0.5 * Math.sin(t * s.speed + s.phase)
        const twinkle = 0.35 + 0.65 * (wave * wave)
        const alpha = Math.min(0.75, s.baseAlpha * twinkle)
        const sx = s.x * width + pointerX * s.depth * 8
        const sy = s.y * height + pointerY * s.depth * 6

        const glowR = s.size * 4.2
        ctx.globalAlpha = alpha * 0.65
        ctx.drawImage(sprites[s.colorType], sx - glowR, sy - glowR, glowR * 2, glowR * 2)

        if (s.flare && twinkle > 0.75) {
          ctx.globalAlpha = 1
          drawStarFlare(sx, sy, s.size * 1.15, COLOR_MAP[s.colorType], alpha)
        }

        ctx.globalAlpha = Math.min(0.9, alpha + 0.15)
        ctx.fillStyle = `rgb(${COLOR_MAP[s.colorType]})`
        ctx.beginPath()
        ctx.arc(sx, sy, s.size * 0.85, 0, Math.PI * 2)
        ctx.fill()
      }

      if (showSculpture && geometry) {
        const { nodes, edges, bookFacets, pulses } = geometry
        const isDesktop = width >= 1024
        // Positionnée à gauche sur ordinateur pour équilibrer la carte à droite
        const cx = isDesktop ? width * 0.27 : width * 0.5
        const floatY = Math.sin(t * 0.45) * 3.5
        const cy = (isDesktop ? height * 0.52 : height * 0.45) + floatY
        const scale = Math.min(width * (isDesktop ? 0.21 : 0.4), height * 0.43)

        // Lueur discrète sous le tronc cérébral (#5141DF + #F6C945)
        const floorY = cy + scale * 1.0
        ctx.globalAlpha = 0.35
        ctx.drawImage(
          sprites.violet,
          cx - scale * 0.95,
          floorY - scale * 0.14,
          scale * 1.9,
          scale * 0.28,
        )
        ctx.globalAlpha = 0.2
        ctx.drawImage(
          sprites.yellow,
          cx - scale * 0.48,
          floorY - scale * 0.08,
          scale * 0.96,
          scale * 0.16,
        )

        const rotY = -0.22 + Math.sin(t * 0.16) * 0.08 + pointerX * 0.08
        const rotX = -0.08 + Math.cos(t * 0.13) * 0.03 + pointerY * 0.05
        const cosY = Math.cos(rotY)
        const sinY = Math.sin(rotY)
        const cosX = Math.cos(rotX)
        const sinX = Math.sin(rotX)

        const projectPoint = (x, y, z) => {
          const x1 = x * cosY - z * sinY
          const z1 = x * sinY + z * cosY
          const y2 = y * cosX - z1 * sinX
          const z2 = y * sinX + z1 * cosX
          const perspective = 2.8 / (2.8 + z2)
          return {
            sx: cx + x1 * scale * perspective,
            sy: cy + y2 * scale * perspective,
            depth: perspective,
          }
        }

        const projected = new Array(nodes.length)
        for (let i = 0; i < nodes.length; i++) {
          const n = nodes[i]
          const nx = n.x + Math.sin(t * 0.55 + n.phase) * n.driftAmp
          const ny = n.y + Math.cos(t * 0.48 + n.phase) * n.driftAmp
          projected[i] = projectPoint(nx, ny, n.z)
        }

        // Facettes légères des pages du livre (#5141DF)
        ctx.globalAlpha = 1
        ctx.fillStyle = 'rgba(81, 65, 223, 0.10)'
        ctx.beginPath()
        for (let i = 0; i < bookFacets.length; i++) {
          const [i1, i2, i3] = bookFacets[i]
          const p1 = projected[i1]
          const p2 = projected[i2]
          const p3 = projected[i3]
          ctx.moveTo(p1.sx, p1.sy)
          ctx.lineTo(p2.sx, p2.sy)
          ctx.lineTo(p3.sx, p3.sy)
          ctx.closePath()
        }
        ctx.fill()

        // Arêtes regroupées en 3 appels de tracé pour une fluidité parfaite (60 fps)
        ctx.lineCap = 'round'

        // Groupe A : arêtes principales du livre
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.30)'
        ctx.lineWidth = 0.95
        ctx.beginPath()
        for (let i = 0; i < edges.length; i++) {
          const [aIdx, bIdx, kind] = edges[i]
          if (kind !== 'book') continue
          ctx.moveTo(projected[aIdx].sx, projected[aIdx].sy)
          ctx.lineTo(projected[bIdx].sx, projected[bIdx].sy)
        }
        ctx.stroke()

        // Groupe B : contour anatomique & plis du cerveau
        ctx.strokeStyle = 'rgba(154, 142, 255, 0.38)'
        ctx.lineWidth = 1.05
        ctx.beginPath()
        for (let i = 0; i < edges.length; i++) {
          const [aIdx, bIdx, kind] = edges[i]
          if (kind !== 'brain-outline') continue
          ctx.moveTo(projected[aIdx].sx, projected[aIdx].sy)
          ctx.lineTo(projected[bIdx].sx, projected[bIdx].sy)
        }
        ctx.stroke()

        // Groupe C : maillage interne du cerveau + feuillets déployés
        ctx.strokeStyle = 'rgba(154, 142, 255, 0.19)'
        ctx.lineWidth = 0.72
        ctx.beginPath()
        for (let i = 0; i < edges.length; i++) {
          const [aIdx, bIdx, kind] = edges[i]
          if (kind === 'book' || kind === 'brain-outline') continue
          ctx.moveTo(projected[aIdx].sx, projected[aIdx].sy)
          ctx.lineTo(projected[bIdx].sx, projected[bIdx].sy)
        }
        ctx.stroke()

        // Impulsions douces (#F6C945 et #FFFFFF)
        for (let i = 0; i < pulses.length; i++) {
          const pulse = pulses[i]
          const edge = edges[pulse.edgeIndex]
          if (!edge) continue
          const a = projected[edge[0]]
          const b = projected[edge[1]]
          const prog = (t * pulse.speed + pulse.offset) % 1
          const px = a.sx + (b.sx - a.sx) * prog
          const py = a.sy + (b.sy - a.sy) * prog
          const r = pulse.size * ((a.depth + b.depth) * 0.5)

          ctx.globalAlpha = 0.65
          ctx.drawImage(sprites[pulse.colorType], px - r * 3.5, py - r * 3.5, r * 7, r * 7)
          ctx.globalAlpha = 0.85
          ctx.fillStyle = `rgb(${COLOR_MAP[pulse.colorType]})`
          ctx.beginPath()
          ctx.arc(px, py, r * 0.65, 0, Math.PI * 2)
          ctx.fill()
        }

        // Nœuds scintillants du cerveau et du livre
        for (let i = 0; i < nodes.length; i++) {
          const n = nodes[i]
          const p = projected[i]
          const wave = 0.5 + 0.5 * Math.sin(t * n.speed + n.phase)
          const twinkle = 0.4 + 0.6 * (wave * wave)
          const alpha = Math.min(0.82, (0.32 + 0.5 * twinkle) * Math.max(0.55, p.depth))
          const r = n.size * p.depth * (0.85 + 0.25 * twinkle)

          if (n.sparkle && twinkle > 0.65) {
            const haloR = r * 3.6
            ctx.globalAlpha = alpha * 0.55
            ctx.drawImage(sprites[n.colorType], p.sx - haloR, p.sy - haloR, haloR * 2, haloR * 2)

            if (n.flare && twinkle > 0.78) {
              ctx.globalAlpha = 1
              drawStarFlare(p.sx, p.sy, r * 1.1, COLOR_MAP[n.colorType], alpha * 0.8)
            }
          }

          ctx.globalAlpha = alpha
          ctx.fillStyle = `rgb(${COLOR_MAP[n.colorType]})`
          ctx.beginPath()
          ctx.arc(p.sx, p.sy, r, 0, Math.PI * 2)
          ctx.fill()
        }
      }

      if (inView && pageVisible && !prefersReducedMotion) {
        rafId = window.requestAnimationFrame(renderFrame)
      } else {
        rafId = 0
      }
    }

    const renderFrame = (timeMs) => {
      drawFrame(timeMs)
    }

    const syncLoop = () => {
      if (prefersReducedMotion) {
        if (rafId) {
          window.cancelAnimationFrame(rafId)
          rafId = 0
        }
        drawFrame(0)
        return
      }
      if (inView && pageVisible) {
        if (!rafId) rafId = window.requestAnimationFrame(renderFrame)
      } else if (rafId) {
        window.cancelAnimationFrame(rafId)
        rafId = 0
      }
    }

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      width = Math.max(1, rect.width)
      height = Math.max(1, rect.height)
      dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      if (prefersReducedMotion) drawFrame(0)
    }

    resize()

    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null
    observer?.observe(canvas)

    const intersectionObserver =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              const entry = entries[0]
              inView = entry ? entry.isIntersecting : true
              syncLoop()
            },
            { threshold: 0.01 },
          )
        : null
    intersectionObserver?.observe(canvas)

    const onVisibilityChange = () => {
      pageVisible = !document.hidden
      syncLoop()
    }
    document.addEventListener('visibilitychange', onVisibilityChange)
    window.addEventListener('resize', resize)

    const onPointerMove = (event) => {
      if (!inView || prefersReducedMotion) return
      const rect = canvas.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      targetX = ((event.clientX - rect.left) / rect.width - 0.5) * 2
      targetY = ((event.clientY - rect.top) / rect.height - 0.5) * 2
    }
    window.addEventListener('pointermove', onPointerMove, { passive: true })

    syncLoop()

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId)
      document.removeEventListener('visibilitychange', onVisibilityChange)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onPointerMove)
      observer?.disconnect()
      intersectionObserver?.disconnect()
    }
  }, [variant])

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden="true"
    />
  )
}
