import type { Register, SessionRateLimit, ThemeSetArgs } from 'claude-code'

import { cardSvg } from './scene'
import { THEME } from './theme'

const SCENE_NAME = 'mood'

const LOOK: ThemeSetArgs = {
  colors: THEME,
  overrideColorScheme: 'dark',
  backdrop: { scene: SCENE_NAME, glass: { blur: 14, tint: '#0e1524', opacity: 0.55 } },
}

let fiveHour: number | undefined
let sevenDay: number | undefined

const pick = (limits: SessionRateLimit[], kind: string, fallback: number | undefined): number | undefined =>
  limits.find(l => l.kind === kind)?.percentUsed ?? fallback

const step = (n: number | undefined): number => (n === undefined ? -1 : Math.round(n))

const percent = (n: number | undefined): string => (n === undefined ? 'unknown' : `${Math.round(n)}%`)

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    try {
      const { rateLimits } = await $.session.usage()
      fiveHour = pick(rateLimits, 'five_hour', fiveHour)
      sevenDay = pick(rateLimits, 'seven_day', sevenDay)
    } catch {}
    await $.theme.set(LOOK)
    return next(e)
  })

  on('session.measure', ($, e, next) => {
    const five = pick(e.rateLimits, 'five_hour', fiveHour)
    const week = pick(e.rateLimits, 'seven_day', sevenDay)
    const changed = step(five) !== step(fiveHour) || step(week) !== step(sevenDay)
    fiveHour = five
    sevenDay = week
    if (changed) {
      $.ui.invalidate('ui.render')
    }
    return next(e)
  })

  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    if (e.surface !== 'desktop' && e.surface !== 'mobile') {
      return next(e)
    }
    if (e.props.scene !== SCENE_NAME) {
      return next(e)
    }
    const { Svg } = $.ui.resolve(e)
    const alt = `A winter night; a robin's sign reads five-hour ${percent(fiveHour)}, week ${percent(sevenDay)}`
    return <Svg source={cardSvg(fiveHour, sevenDay)} alt={alt} />
  })
}
