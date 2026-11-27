const GROUND = 880

const rand = (i: number, salt: number): number => {
  let t = (i * 2654435761 + salt * 40503 + 0x6d2b79f5) >>> 0
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

const f = (n: number): string => (Math.round(n * 10) / 10).toString()
const clamp01 = (n: number): number => Math.min(1, Math.max(0, n))

const hex = (c: string): [number, number, number] => [
  parseInt(c.slice(1, 3), 16),
  parseInt(c.slice(3, 5), 16),
  parseInt(c.slice(5, 7), 16),
]
const mix = (a: string, b: string, t: number): string => {
  const x = hex(a)
  const y = hex(b)
  return '#' + x.map((v, k) => Math.round(v + ((y[k] ?? 0) - v) * t).toString(16).padStart(2, '0')).join('')
}

const surfaceFor = (snow: number): number => GROUND - (8 + clamp01(snow) * 70)

const SNOW_WHITE = '#eef3fb'
const SNOW_SHADE = '#aebbd8'
const LIGHT_COLORS = ['#ff5a4a', '#ffc847', '#58c6ff', '#ff9440', '#fff0c2', '#86e08f']

const bulb = (x: number, y: number, color: string, i: number, glow: number): string => {
  const g = clamp01(glow)
  const core = mix('#2b2f36', color, 0.12 + 0.88 * g)
  const dur = 4 + rand(i, 41) * 5
  const tw = g > 0.12 ? ` class="bl" style="animation-duration:${f(dur)}s;animation-delay:-${f(rand(i, 42) * dur)}s"` : ''
  return (
    `<g${tw}><circle class="h1" cx="${f(x)}" cy="${f(y)}" r="11" fill="${color}"/>` +
    `<circle class="h2" cx="${f(x)}" cy="${f(y)}" r="5.5" fill="${color}"/></g>` +
    `<ellipse cx="${f(x)}" cy="${f(y + 0.8)}" rx="2.6" ry="3.4" fill="${core}"/>`
  )
}

const garland = (x0: number, y0: number, x1: number, y1: number, sag: number, n: number, seed: number, glow: number): string => {
  const cx = (x0 + x1) / 2
  const cy = Math.max(y0, y1) + sag
  let out = `<path d="M${f(x0)} ${f(y0)}Q${f(cx)} ${f(cy)} ${f(x1)} ${f(y1)}" fill="none" stroke="#08201a" stroke-width="1.3" opacity="0.9"/>`
  for (let j = 1; j < n; j++) {
    const s = j / n
    const x = (1 - s) * (1 - s) * x0 + 2 * (1 - s) * s * cx + s * s * x1
    const y = (1 - s) * (1 - s) * y0 + 2 * (1 - s) * s * cy + s * s * y1
    out += bulb(x, y + 3, LIGHT_COLORS[(seed * 5 + j * 7) % LIGHT_COLORS.length]!, seed * 31 + j, glow)
  }
  return out
}

const clump = (x: number, y: number, rx: number, ry: number): string => {
  const P = (dx: number, dy: number): string => `${Math.round(x + rx * dx)} ${Math.round(y + ry * dy)}`
  const cap =
    `M${P(-1, 0.45)}Q${P(-1.05, -0.5)} ${P(-0.5, -0.65)}Q${P(-0.25, -1.45)} ${P(0.15, -0.9)}` +
    `Q${P(0.6, -1.3)} ${P(0.82, -0.35)}Q${P(1.08, 0.05)} ${P(1, 0.45)}Q${P(0, 0.15)} ${P(-1, 0.45)}Z`
  return (
    `<ellipse class="ss" cx="${f(x)}" cy="${f(y + ry * 0.55)}" rx="${f(rx * 0.92)}" ry="${f(ry * 0.6)}"/>` +
    `<path class="sw" d="${cap}"/>`
  )
}

type Tier = { yt: number; yb: number; w: number }

const tiersFor = (top: number, base: number, halfBase: number, count: number): Tier[] => {
  const h = base - top
  return Array.from({ length: count }, (_, k) => ({
    yt: Math.round(top + (k === 0 ? 0 : h * (0.06 + (k / count) * 0.82))),
    yb: Math.round(top + h * ((k + 1) / count) * 0.94 + h * 0.06),
    w: halfBase * (0.22 + 0.78 * ((k + 1) / count)),
  }))
}

const tierPath = (cx: number, t: Tier, seed: number): string => {
  const { yt, yb, w } = t
  const lift = (yb - yt) * 0.2
  let d = `M${cx} ${yt}Q${f(cx - w * 0.28)} ${f(yt + (yb - yt) * 0.7)} ${f(cx - w)} ${yb}`
  const n = Math.max(10, Math.round((w * 2) / 7))
  for (let j = 1; j <= n; j++) {
    const x = cx - w + (j / n) * 2 * w
    const u = Math.abs(x - cx) / w
    const y = yb - lift * (1 - Math.pow(u, 1.6)) + (j % 2 === 0 ? 0 : 7 + rand(seed + j, 3) * 5)
    d += `L${f(x)} ${f(y)}`
  }
  return d + `Q${f(cx + w * 0.28)} ${f(yt + (yb - yt) * 0.7)} ${cx} ${yt}Z`
}

const boughLines = (cx: number, t: Tier, seed: number): string => {
  const { yt, yb, w } = t
  let d = ''
  const n = 3 + Math.round(w / 40)
  for (let j = 0; j < n; j++) {
    const s = (j + 0.5) / n
    for (const side of [-1, 1]) {
      const x1 = cx + side * w * (0.25 + 0.7 * s)
      const y1 = yb - (yb - yt) * 0.15 * (1 - s) + rand(seed + j, side + 5) * 6
      const x0 = cx + side * w * 0.08 * s
      const y0 = yt + (yb - yt) * (0.25 + 0.3 * s)
      d += `M${f(x0)} ${f(y0)}Q${f((x0 + x1) / 2)} ${f(y0 + (y1 - y0) * 0.2)} ${f(x1)} ${f(y1)}`
    }
  }
  return `<path d="${d}" fill="none" stroke="#2f7a5c" stroke-width="2" opacity="0.35" stroke-linecap="round"/>`
}

type FirOptions = { cx: number; top: number; base: number; half: number; tiers: number; seed: number; lit: boolean }

const firTree = (o: FirOptions, glow: number, snow: number): string => {
  const tiers = tiersFor(o.top, o.base, o.half, o.tiers)
  const s = clamp01(snow)
  let out = `<rect x="${f(o.cx - o.half * 0.08)}" y="${f(o.base - 30)}" width="${f(o.half * 0.16)}" height="${f(GROUND - o.base + 60)}" fill="#2f2119"/>`
  for (let k = tiers.length - 1; k >= 0; k--) {
    const t = tiers[k]!
    out += `<path d="${tierPath(o.cx, t, o.seed + k * 17)}" fill="url(#${o.lit ? 'needles' : 'needlesFar'})"/>`
    if (o.lit) {
      out += boughLines(o.cx, t, o.seed + k * 13)
    }
    const above = tiers[k - 1]
    if (above !== undefined) {
      out += `<ellipse cx="${o.cx}" cy="${f(above.yb + 4)}" rx="${f(above.w * 0.9)}" ry="${f((t.yb - t.yt) * 0.12)}" fill="#062018" opacity="0.45"/>`
    }
  }
  tiers.forEach((t, k) => {
    for (const side of [-1, 1]) {
      out += clump(o.cx + side * t.w * 0.78, t.yb - 7, 5 + s * 6 + t.w * 0.035, 2.5 + s * 4)
      if (rand(o.seed + k, side + 9) < 0.25 + s * 0.6) {
        out += clump(o.cx + side * t.w * 0.42, t.yt + (t.yb - t.yt) * 0.6, 4 + s * 6, 2 + s * 3.5)
      }
    }
    if (k > 0) {
      out += clump(o.cx, t.yt + (t.yb - t.yt) * 0.3, 4 + s * 5, 2 + s * 3)
    }
  })
  if (!o.lit) {
    return out
  }
  tiers.forEach((t, k) => {
    if (k === 0) return
    const y = t.yt + (t.yb - t.yt) * 0.55
    out += garland(o.cx - t.w * 0.78, y - 6, o.cx + t.w * 0.78, y - 14, 14 + k * 2, 5 + k * 2, k, glow)
  })
  const BAUBLES = ['#c8302c', '#d9a43a', '#a7262e', '#e2c26a']
  tiers.forEach((t, k) => {
    if (k === 0) return
    for (let j = 0; j < 2 + Math.floor(k / 2); j++) {
      const side = j % 2 === 0 ? -1 : 1
      const x = o.cx + side * t.w * (0.2 + rand(k * 9 + j, 51) * 0.5)
      const y = t.yb - (t.yb - t.yt) * (0.18 + rand(k * 9 + j, 52) * 0.15)
      out +=
        `<line x1="${f(x)}" y1="${f(y - 9)}" x2="${f(x)}" y2="${f(y - 4)}" stroke="#d8c48a" stroke-width="0.8"/>` +
        `<circle cx="${f(x)}" cy="${f(y)}" r="5" fill="${BAUBLES[(k + j) % BAUBLES.length]!}"/>` +
        `<circle cx="${f(x - 1.6)}" cy="${f(y - 1.8)}" r="1.5" fill="#fff" opacity="0.55"/>`
    }
  })
  const g = clamp01(glow)
  const sy = o.top - 4
  let d = ''
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + (k * Math.PI) / 5
    const r = k % 2 === 0 ? 19 : 8
    d += `${k === 0 ? 'M' : 'L'}${f(o.cx + Math.cos(a) * r)} ${f(sy + Math.sin(a) * r)}`
  }
  out +=
    `<circle cx="${o.cx}" cy="${sy}" r="44" fill="url(#starglow)" opacity="${(0.06 + 0.94 * g).toFixed(3)}"/>` +
    `<path d="${d}Z" fill="${mix('#5f5644', '#ffd768', 0.2 + 0.8 * g)}" stroke="#9a7a32" stroke-width="1.2"/>`
  return out
}

const TREE: FirOptions = { cx: 350, top: 300, base: 850, half: 125, tiers: 8, seed: 7, lit: true }

const lampPost = (x: number, surface: number): string =>
  `<circle cx="${x}" cy="586" r="58" fill="url(#lamp)"/>` +
  `<rect x="${x - 3}" y="600" width="6" height="${f(surface - 600 + 10)}" fill="#1c1d2a"/>` +
  `<path d="M${x - 13} 572H${x + 13}L${x + 10} 604H${x - 10}Z" fill="#262838"/>` +
  `<rect x="${x - 8}" y="576" width="16" height="24" fill="#ffd98a"/>` +
  `<path d="M${x - 16} 572L${x} 560L${x + 16} 572Z" fill="#1c1d2a"/>` +
  `<path d="M${x - 4} 612q-8 6 -3 12q5 -3 3 -12Z M${x + 4} 612q8 6 3 12q-5 -3 -3 -12Z" fill="#b8302c"/>`

const presents = (cx: number, surface: number, snow: number): string => {
  const gift = (x: number, w: number, h: number, body: string, ribbon: string): string => {
    const y = surface + 4 - h
    return (
      `<rect x="${f(x)}" y="${f(y)}" width="${w}" height="${h}" rx="1.5" fill="${body}"/>` +
      `<rect x="${f(x)}" y="${f(y)}" width="${f(w * 0.22)}" height="${h}" fill="#000" opacity="0.12"/>` +
      `<rect x="${f(x + w / 2 - 2.5)}" y="${f(y)}" width="5" height="${h}" fill="${ribbon}"/>` +
      `<rect x="${f(x)}" y="${f(y + h * 0.38)}" width="${w}" height="4" fill="${ribbon}"/>` +
      `<path d="M${f(x + w / 2)} ${f(y)}q-10 -10 -13 -1q5 5 13 1q10 -10 13 -1q-5 5 -13 1Z" fill="${ribbon}"/>` +
      clump(x + w / 2, y - 1, w / 2 + 1, 1.5 + snow * 3)
    )
  }
  return (
    gift(cx - 118, 40, 32, '#a3302b', '#f0c75e') +
    gift(cx - 70, 30, 22, '#1f5f4a', '#ece4d2') +
    gift(cx + 62, 46, 28, '#2f4f8f', '#e0473d') +
    gift(cx + 112, 26, 38, '#c98b2a', '#7a1f1c')
  )
}

const treeDecor = (glow: number, snow: number): string => {
  const s = clamp01(snow)
  const surface = surfaceFor(snow)
  const backPines =
    firTree({ cx: 488, top: 600, base: 865, half: 56, tiers: 5, seed: 71, lit: false }, 0, snow)
  const drift =
    `<path d="M-260 ${f(surface + 30)}C60 ${f(surface - 6 - s * 10)} 260 ${f(surface - 14 - s * 18)} ${TREE.cx} ${f(surface - 10 - s * 16)}` +
    `S500 ${f(surface - 4)} 560 ${f(surface + 20)}V1000H-260Z" fill="url(#snowfield)"/>`
  const glowOnSnow = `<ellipse cx="${TREE.cx}" cy="${f(surface + 6)}" rx="200" ry="40" fill="url(#warm)" opacity="${(0.06 + 0.6 * clamp01(glow)).toFixed(3)}"/>`
  return (
    `<svg x="0" y="0" width="100%" height="100%" viewBox="0 0 500 1000" preserveAspectRatio="xMaxYMax meet" overflow="visible">` +
    backPines +
    firTree(TREE, glow, snow) +
    drift +
    glowOnSnow +
    presents(TREE.cx, surface - 8 - s * 14, s) +
    `</svg>`
  )
}

const MOON =
  `<svg x="0" y="0" width="100%" height="100%" viewBox="0 0 500 1000" preserveAspectRatio="xMaxYMin meet" overflow="visible">` +
  `<circle cx="390" cy="150" r="150" fill="url(#moonglow)"/>` +
  `<circle cx="390" cy="150" r="44" fill="#f3efdc"/>` +
  `<circle cx="376" cy="138" r="8" fill="#e2dcc2"/><circle cx="405" cy="166" r="11" fill="#e4dec6"/><circle cx="402" cy="130" r="4.5" fill="#e2dcc2"/><circle cx="374" cy="170" r="4" fill="#e6e0c8"/>` +
  `</svg>`

const cottage = (glow: number, snow: number): string => {
  const s = clamp01(snow)
  const surface = surfaceFor(snow)
  const X = 300
  const eave = 720
  const peak = 600
  const wallL = X - 105
  const wallR = X + 105
  const roofL = X - 135
  const roofR = X + 135
  let out = ''
  out += firTree({ cx: 170, top: 540, base: 850, half: 62, tiers: 6, seed: 81, lit: false }, 0, snow)
  out += firTree({ cx: 440, top: 520, base: 850, half: 66, tiers: 6, seed: 83, lit: false }, 0, snow)
  out += firTree({ cx: 250, top: 580, base: 840, half: 48, tiers: 5, seed: 85, lit: false }, 0, snow)
  out += firTree({ cx: 96, top: 600, base: 860, half: 58, tiers: 5, seed: 91, lit: false }, 0, snow)
  out += firTree({ cx: 485, top: 640, base: 870, half: 46, tiers: 4, seed: 93, lit: false }, 0, snow)
  out += lampPost(30, surface)
  out += `<circle cx="${X - 58}" cy="765" r="80" fill="url(#lamp)"/><circle cx="${X + 58}" cy="765" r="80" fill="url(#lamp)"/>`
  out += `<rect x="${X + 52}" y="598" width="28" height="80" fill="#4a3a36"/><rect x="${X + 48}" y="594" width="36" height="10" fill="#3a2c29"/>`
  out += `<rect x="${wallL}" y="${eave - 4}" width="${wallR - wallL}" height="${GROUND - eave + 40}" fill="#5b3a2c"/>`
  let logs = ''
  for (let y = eave + 10; y < GROUND + 30; y += 16) {
    logs += `M${wallL} ${y}H${wallR}`
  }
  out += `<path d="${logs}" stroke="#432a20" stroke-width="2.2"/>`
  out += `<rect x="${wallL}" y="${eave - 4}" width="12" height="${GROUND - eave + 40}" fill="#4a2f24"/><rect x="${wallR - 12}" y="${eave - 4}" width="12" height="${GROUND - eave + 40}" fill="#4a2f24"/>`
  out += `<path d="M${roofL} ${eave + 6}L${X} ${peak}L${roofR} ${eave + 6}L${roofR - 10} ${eave + 14}L${X} ${peak + 16}L${roofL + 10} ${eave + 14}Z" fill="#2d1f1b"/>`
  out += `<path d="M${roofL + 12} ${eave + 4}L${X} ${peak + 10}L${roofR - 12} ${eave + 4}Z" fill="#3a2823"/>`
  out += `<circle cx="${X}" cy="672" r="13" fill="url(#window)"/><path d="M${X} 659V685M${X - 13} 672H${X + 13}" stroke="#3a2823" stroke-width="3"/>`
  const win = (x: number): string =>
    `<rect x="${x - 4}" y="752" width="54" height="54" fill="#3a2520"/>` +
    `<rect x="${x}" y="756" width="46" height="46" fill="url(#window)"/>` +
    `<path d="M${x + 23} 756V802M${x} 779H${x + 46}" stroke="#3a2520" stroke-width="3.5"/>`
  out += win(X - 86) + win(X + 40)
  out += `<path d="M${X - 22} ${GROUND + 20}V792Q${X} 774 ${X + 22} 792V${GROUND + 20}Z" fill="#7a2a24"/>`
  out += `<path d="M${X - 22} ${GROUND + 20}V792Q${X} 774 ${X + 22} 792" fill="none" stroke="#3a1c18" stroke-width="3"/>`
  out += `<circle cx="${X}" cy="806" r="10" fill="none" stroke="#2a6a45" stroke-width="5.5"/><path d="M${X - 4} 815l4 -3l4 3z" fill="#d8423a"/>`
  out += `<circle cx="${X + 13}" cy="836" r="2" fill="#d8b860"/>`
  for (const side of [-1, 1]) {
    for (let j = 1; j < 10; j++) {
      const t = j / 10
      const x = X + side * t * (roofR - X - 6)
      const y = peak + 14 + t * (eave - peak - 2)
      out += bulb(x, y + 4, LIGHT_COLORS[(j * 3 + (side + 1)) % LIGHT_COLORS.length]!, 500 + j * 2 + side, glow)
    }
  }
  const cap = 4 + s * 16
  out +=
    `<path d="M${roofL - 6} ${eave + 8}L${X} ${f(peak - 2)}L${roofR + 6} ${eave + 8}` +
    `Q${roofR + 6} ${f(eave + 8 - cap * 0.6)} ${roofR - 4} ${f(eave + 2 - cap * 0.6)}L${X} ${f(peak - 2 - cap)}L${roofL + 4} ${f(eave + 2 - cap * 0.6)}Q${roofL - 6} ${f(eave + 8 - cap * 0.6)} ${roofL - 6} ${eave + 8}Z" fill="${SNOW_WHITE}"/>` +
    clump(X + 66, 592, 22, 3 + s * 5) +
    clump(X - 59, 808, 30, 2 + s * 3) +
    clump(X + 67, 808, 30, 2 + s * 3)
  out += [0, 1, 2]
    .map(k => `<circle class="smoke" cx="${X + 66}" cy="584" r="11" fill="#a7b4d3" opacity="0" style="animation-delay:-${k * 4}s"/>`)
    .join('')
  out +=
    `<path d="M-20 ${f(surface + 24)}C80 ${f(surface - 4)} 200 ${f(surface - 12 - s * 14)} ${wallL - 10} ${f(surface - 16 - s * 16)}` +
    `L${wallR + 10} ${f(surface - 16 - s * 16)}C430 ${f(surface - 8 - s * 10)} 500 ${f(surface + 6)} 560 ${f(surface + 20)}V1000H-20Z" fill="url(#snowfield)"/>`
  for (let k = 0; k < 6; k++) {
    const t = k / 5
    const x = X - 4 - t * 90
    const y = surface + 4 + t * 70
    out += `<ellipse cx="${f(x - 6)}" cy="${f(y)}" rx="${f(4 + t * 3)}" ry="${f(1.5 + t * 1.5)}" fill="#8c9cc2" opacity="0.6"/>`
    out += `<ellipse cx="${f(x + 8)}" cy="${f(y + 5)}" rx="${f(4 + t * 3)}" ry="${f(1.5 + t * 1.5)}" fill="#8c9cc2" opacity="0.6"/>`
  }
  out += `<ellipse cx="${X}" cy="${f(surface + 10)}" rx="160" ry="26" fill="url(#warm)" opacity="0.45"/>`
  return (
    `<svg x="0" y="0" width="100%" height="100%" viewBox="0 0 500 1000" preserveAspectRatio="xMinYMax meet" overflow="visible">` +
    out +
    `</svg>`
  )
}

const pctText = (n: number | undefined): string => (n === undefined ? '—' : `${Math.round(n)}%`)
const pctFill = (n: number | undefined): string => (n !== undefined && n >= 80 ? '#ffb4a2' : '#fbe3ad')

const plank = (x: number, y: number, w: number, h: number, seed: number): string => {
  let grain = ''
  for (let k = 1; k < 4; k++) {
    const gy = y + (h * k) / 4 + (rand(seed + k, 61) - 0.5) * 4
    grain += `M${x + 6} ${f(gy)}Q${f(x + w * 0.4)} ${f(gy + (rand(seed + k, 62) - 0.5) * 5)} ${x + w - 6} ${f(gy)}`
  }
  return (
    `<rect x="${x + 2}" y="${y + 4}" width="${w}" height="${h}" rx="7" fill="#000" opacity="0.3"/>` +
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="7" fill="#7a4e2e"/>` +
    `<rect x="${x + 4}" y="${y + 4}" width="${w - 8}" height="${h - 8}" rx="5" fill="#8d5c37"/>` +
    `<path d="${grain}" fill="none" stroke="#6b4327" stroke-width="1.4" opacity="0.7"/>` +
    `<circle cx="${x + 9}" cy="${y + 9}" r="2.2" fill="#3b2516"/><circle cx="${x + w - 9}" cy="${y + 9}" r="2.2" fill="#3b2516"/>`
  )
}

const label = (x: number, y: number, size: number, fill: string, text: string, weight: number): string =>
  `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" font-weight="${weight}" fill="${fill}" stroke="#3b2313" stroke-width="${size > 20 ? 4 : 3}" paint-order="stroke" stroke-linejoin="round">${text}</text>`

const robin = (x: number, y: number): string =>
  `<g transform="translate(${x} ${y})">` +
  `<path d="M-30 -18L-52 -6L-46 -2L-28 -10Z" fill="#5b3b28"/>` +
  `<ellipse cx="0" cy="-24" rx="31" ry="24" fill="#7b5236"/>` +
  `<path d="M-8 -36Q20 -44 26 -24Q24 -4 2 -2Q-6 -14 -8 -36Z" fill="#e0642f"/>` +
  `<path d="M-2 -6Q12 -4 22 -12Q14 2 -2 0Z" fill="#f1e6d6"/>` +
  `<path d="M-24 -30Q-6 -40 6 -26Q-6 -16 -24 -22Z" fill="#5e3d29"/>` +
  `<circle cx="14" cy="-46" r="17" fill="#7b5236"/>` +
  `<path d="M6 -42Q18 -56 30 -44Q28 -32 14 -32Z" fill="#e0642f"/>` +
  `<path d="M30 -46L42 -43L30 -40Z" fill="#e8b04a"/>` +
  `<circle cx="20" cy="-49" r="3" fill="#1a1110"/><circle cx="21" cy="-50" r="1" fill="#fff"/>` +
  `<path d="M-4 0V7M6 0V7M-8 7H0M2 7H10" stroke="#3a2416" stroke-width="2" stroke-linecap="round"/>` +
  `<path d="M-2 -56Q14 -92 44 -76Q30 -70 26 -58Z" fill="#c8302c"/>` +
  `<path d="M-4 -58Q14 -66 30 -56" stroke="#f4f1ea" stroke-width="8" stroke-linecap="round" fill="none"/>` +
  `<circle cx="46" cy="-74" r="6" fill="#f4f1ea"/>` +
  `</g>`

const limitsSign = (fiveHour: number | undefined, week: number | undefined): string => {
  const X = 450
  const top = 200
  const w1 = 156
  const h1 = 70
  const w2 = 132
  const h2 = 60
  const top2 = top + h1 + 16
  const ropes =
    `<path d="M${X - 56} -20L${X - 56} ${top + 8}M${X + 56} -20L${X + 56} ${top + 8}" stroke="#c9b48a" stroke-width="2.4"/>` +
    `<path d="M${X - 44} ${top + h1 - 6}V${top2 + 8}M${X + 44} ${top + h1 - 6}V${top2 + 8}" stroke="#c9b48a" stroke-width="2.2"/>`
  const font = `<g font-family="ui-rounded, 'SF Pro Rounded', system-ui, -apple-system, sans-serif">`
  return (
    `<svg x="0" y="0" width="100%" height="100%" viewBox="0 0 500 1000" preserveAspectRatio="xMinYMin meet" overflow="visible">` +
    `<g class="swing">` +
    ropes +
    plank(X - w1 / 2, top, w1, h1, 3) +
    plank(X - w2 / 2, top2, w2, h2, 9) +
    clump(X - 30, top + 1, 34, 4) +
    clump(X + 46, top + 1, 22, 3.5) +
    clump(X + 20, top2 + 1, 30, 3.5) +
    font +
    label(X, top + 42, 34, pctFill(fiveHour), pctText(fiveHour), 800) +
    label(X, top + 61, 13, '#f2dcae', '5 годин', 700) +
    label(X, top2 + 35, 28, pctFill(week), pctText(week), 800) +
    label(X, top2 + 52, 12, '#f2dcae', 'тиждень', 700) +
    `</g>` +
    robin(X - 18, top - 1) +
    `</g></svg>`
  )
}

const STARS = (() => {
  let out = ''
  for (let i = 0; i < 90; i++) {
    const x = rand(i, 1) * 1600
    const y = rand(i, 2) * rand(i, 3) * 560
    const r = 0.5 + rand(i, 4) * 1.3
    out += `<circle class="tw t${i % 4}" cx="${Math.round(x)}" cy="${Math.round(y)}" r="${r.toFixed(1)}" opacity="0.55"/>`
  }
  return out
})()

const ridge = (base: number, amp: number, seed: number, step: number): string => {
  let d = `M0 1000V${base}`
  let x = 0
  let i = 0
  while (x < 1600) {
    x += step * (0.6 + rand(i, seed) * 0.8)
    d += `L${f(Math.min(x, 1600))} ${f(base - amp * (0.3 + rand(i, seed + 1) * 0.7))}`
    x += step * (0.5 + rand(i, seed + 2) * 0.6)
    d += `L${f(Math.min(x, 1600))} ${f(base - amp * 0.1 * rand(i, seed + 3))}`
    i++
  }
  return d + 'V1000Z'
}

const MOUNTAINS_BACK = ridge(700, 210, 61, 150)
const MOUNTAINS_FRONT = ridge(760, 140, 71, 110)

const field = (snow: number): string => {
  const surface = surfaceFor(snow)
  return (
    `<svg x="0" y="0" width="100%" height="100%" viewBox="0 0 1600 1000" preserveAspectRatio="none">` +
    `<path d="${MOUNTAINS_BACK}" fill="url(#mountBack)"/>` +
    `<path d="${MOUNTAINS_FRONT}" fill="url(#mountFront)"/>` +
    `<path d="M0 ${f(surface + 30)}C300 ${f(surface + 6)} 520 ${f(surface + 24)} 800 ${f(surface + 14)}S1300 ${f(surface + 2)} 1600 ${f(surface + 24)}V1000H0Z" fill="url(#snowfield)"/>` +
    `<path d="M0 ${f(surface + 92)}C400 ${f(surface + 70)} 900 ${f(surface + 110)} 1600 ${f(surface + 84)}" fill="none" stroke="#97a6ca" stroke-width="26" opacity="0.25"/>` +
    `</svg>`
  )
}

const SNOWFALL = (() => {
  const layers = [
    { n: 70, r: [0.9, 1.6], op: 0.45, dur: 70, sway: 17, seed: 101 },
    { n: 42, r: [1.6, 2.4], op: 0.65, dur: 48, sway: 13, seed: 211 },
    { n: 20, r: [2.4, 3.4], op: 0.8, dur: 34, sway: 10, seed: 307 },
  ]
  return layers
    .map((l, li) => {
      let dots = ''
      for (let i = 0; i < l.n; i++) {
        const x = rand(i, l.seed) * 1600
        if (Math.abs(x - 800) / 800 < 0.4 && rand(i, l.seed + 1) < 0.6) continue
        const y = rand(i, l.seed + 2) * 1000
        const r = l.r[0]! + rand(i, l.seed + 3) * (l.r[1]! - l.r[0]!)
        dots += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}"/><circle cx="${f(x)}" cy="${f(y - 1000)}" r="${f(r)}"/>`
      }
      return `<g class="sway" style="animation-duration:${l.sway}s;animation-delay:-${li * 5}s"><g class="fall" fill="#eef2ff" opacity="${l.op}" style="animation-duration:${l.dur}s;animation-delay:-${li * 11}s">${dots}</g></g>`
    })
    .join('')
})()

const STYLE =
  `.tw{fill:#eef2ff;animation-name:tw;animation-iteration-count:infinite;animation-timing-function:ease-in-out}` +
  `@keyframes tw{0%,100%{opacity:.25}50%{opacity:.85}}` +
  `.t0{animation-duration:7s}.t1{animation-duration:9s;animation-delay:-3s}.t2{animation-duration:11s;animation-delay:-6s}.t3{animation-duration:13s;animation-delay:-2s}` +
  `.bl{animation-name:bl;animation-iteration-count:infinite;animation-timing-function:ease-in-out}` +
  `@keyframes bl{0%,100%{opacity:1}50%{opacity:.55}}` +
  `.smoke{animation:smoke 12s linear infinite;transform-box:fill-box;transform-origin:center}` +
  `@keyframes smoke{0%{opacity:0;transform:translate(0,0) scale(.6)}15%{opacity:.35}100%{opacity:0;transform:translate(-50px,-150px) scale(2.6)}}` +
  `.fall{animation-name:fall;animation-timing-function:linear;animation-iteration-count:infinite}` +
  `@keyframes fall{from{transform:translateY(0)}to{transform:translateY(1000px)}}` +
  `.sway{animation-name:sway;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}` +
  `@keyframes sway{from{transform:translateX(-18px)}to{transform:translateX(14px)}}` +
  `.swing{animation:swing 9s ease-in-out infinite alternate;transform-box:view-box;transform-origin:450px -20px}` +
  `@keyframes swing{from{transform:rotate(-1.2deg)}to{transform:rotate(1.2deg)}}` +
  `@media (prefers-reduced-motion: reduce){*{animation:none!important}}`

const DEFS =
  `<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1233"/><stop offset="0.45" stop-color="#18224f"/><stop offset="0.75" stop-color="#27346a"/><stop offset="1" stop-color="#34437a"/></linearGradient>` +
  `<linearGradient id="mountBack" x1="0" y1="0" x2="0" y2="1"><stop offset="0.35" stop-color="#3d4a80"/><stop offset="1" stop-color="#2a3566"/></linearGradient>` +
  `<linearGradient id="mountFront" x1="0" y1="0" x2="0" y2="1"><stop offset="0.5" stop-color="#2a3462"/><stop offset="1" stop-color="#202a55"/></linearGradient>` +
  `<linearGradient id="snowfield" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9eef9"/><stop offset="0.12" stop-color="#c9d3ec"/><stop offset="0.55" stop-color="#a3b0d6"/><stop offset="1" stop-color="#8592c2"/></linearGradient>` +
  `<linearGradient id="needles" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0c3328"/><stop offset="0.55" stop-color="#145a42"/><stop offset="1" stop-color="#1d6e50"/></linearGradient>` +
  `<linearGradient id="needlesFar" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1a2f4c"/><stop offset="1" stop-color="#26405e"/></linearGradient>` +
  `<radialGradient id="window"><stop offset="0" stop-color="#ffe6a6"/><stop offset="1" stop-color="#f09a45"/></radialGradient>` +
  `<radialGradient id="lamp"><stop offset="0" stop-color="#ffc06a" stop-opacity="0.35"/><stop offset="1" stop-color="#ffc06a" stop-opacity="0"/></radialGradient>` +
  `<radialGradient id="starglow"><stop offset="0" stop-color="#ffe08a" stop-opacity="0.85"/><stop offset="1" stop-color="#ffe08a" stop-opacity="0"/></radialGradient>` +
  `<radialGradient id="warm"><stop offset="0" stop-color="#ffb35c" stop-opacity="0.65"/><stop offset="1" stop-color="#ffb35c" stop-opacity="0"/></radialGradient>` +
  `<radialGradient id="moonglow"><stop offset="0" stop-color="#e9efff" stop-opacity="0.3"/><stop offset="1" stop-color="#e9efff" stop-opacity="0"/></radialGradient>`

export const cardSvg = (fiveHour: number | undefined, week: number | undefined): string => {
  const glow = 1 - Math.min(100, fiveHour ?? 0) / 100
  const snow = Math.min(100, week ?? 0) / 100
  const halo = 0.03 + 0.92 * glow
  return `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">` +
  `<style>${STYLE}.sw{fill:${SNOW_WHITE}}.ss{fill:${SNOW_SHADE}}.h1{opacity:${(halo * 0.28).toFixed(3)}}.h2{opacity:${(halo * 0.45).toFixed(3)}}</style><defs>${DEFS}</defs>` +
  `<rect width="100%" height="100%" fill="url(#sky)"/>` +
  `<svg x="0" y="0" width="100%" height="100%" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMin slice">${STARS}</svg>` +
  MOON +
  field(snow) +
  treeDecor(glow, snow) +
  cottage(glow, snow) +
  limitsSign(fiveHour, week) +
  `<svg x="0" y="0" width="100%" height="100%" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">${SNOWFALL}</svg>` +
  `</svg>`
}
