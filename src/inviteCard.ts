// The "Your collection here" card: a steel blank the frog holds up between
// real ordinals, inviting anyone to suggest a collection on OpenCook.
// It isn't an ordinal: no edition badge, no Add to cart, no traits.

import type { CardItem } from './feed'
import { canvasPair, CH, CW, M, paintBorder, paintFrogeMark, R, rounded, type Face } from './cardArt'

export const OPENCOOK = 'https://www.opencook.fun'

export const inviteCard = (): CardItem => ({
  id: 'invite',
  title: 'Your collection here',
  collection: 'Froge',
  imageUrl: '',
  traits: [],
  badge: 'Add a collection',
  invite: true,
})

// the window inside the border, and the steel border itself
const IW = CW - M * 2
const IH = CH - M * 2
const STEEL = ['#eef0f4', '#b9bec9', '#8d93a0', '#c3c8d2', '#e8ebf0']
const AMBER = '#fbbf24'
// the OpenCook pot, as on the site (a 24-unit icon)
const POT = new Path2D('M4 10h16M6 10v7a3 3 0 0 0 3 3h6a3 3 0 0 0 3-3v-7M10 7.5a2 1.2 0 0 1 4 0')
const OUTFIT = 'Outfit, system-ui, sans-serif'

export function paintInviteFront(item: CardItem): Face {
  const { art, foil, a, f } = canvasPair()
  paintBorder(a, f, STEEL)

  // brushed steel, darker than the border so the slot reads
  a.save()
  rounded(a, M, M, IW, IH, R)
  a.clip()
  const g = a.createLinearGradient(M, M, M + IW * 0.6, M + IH)
  g.addColorStop(0, '#4a4658')
  g.addColorStop(0.38, '#24212e')
  g.addColorStop(0.62, '#3a3647')
  g.addColorStop(1, '#17151e')
  a.fillStyle = g
  a.fillRect(M, M, IW, IH)
  a.globalAlpha = 0.05
  a.fillStyle = '#fff'
  for (let x = M; x < M + IW; x += 9) a.fillRect(x, M, 3, IH)
  a.globalAlpha = 1

  // the empty slot waiting for someone's collection
  const sx = M + IW * 0.1
  const sw = IW * 0.8
  const sy = M + IH * 0.085
  const sh = IH * 0.45
  rounded(a, sx, sy, sw, sh, 80)
  a.fillStyle = 'rgba(0,0,0,0.22)'
  a.fill()
  a.setLineDash([34, 22])
  a.lineWidth = 11
  a.strokeStyle = 'rgba(255,200,90,0.75)'
  a.stroke()
  a.setLineDash([])

  // an amber plus, then the pot under it
  const cx = M + IW / 2
  const py = sy + sh * 0.36
  const pr = IW * 0.12
  const pg = a.createRadialGradient(cx - pr * 0.3, py - pr * 0.4, pr * 0.1, cx, py, pr)
  pg.addColorStop(0, '#ffd27a')
  pg.addColorStop(0.6, '#f5a400')
  pg.addColorStop(1, '#b86f00')
  a.shadowColor = 'rgba(245,164,0,0.45)'
  a.shadowBlur = 90
  a.beginPath()
  a.arc(cx, py, pr, 0, Math.PI * 2)
  a.fillStyle = pg
  a.fill()
  a.shadowBlur = 0
  a.strokeStyle = '#1a1206'
  a.lineWidth = pr * 0.17
  a.lineCap = 'round'
  a.beginPath()
  a.moveTo(cx - pr * 0.45, py)
  a.lineTo(cx + pr * 0.45, py)
  a.moveTo(cx, py - pr * 0.45)
  a.lineTo(cx, py + pr * 0.45)
  a.stroke()
  const ps = IW * 0.0075 // pot icon units → card px
  a.save()
  a.translate(cx - 12 * ps, sy + sh * 0.68 - 12 * ps)
  a.scale(ps, ps)
  a.strokeStyle = AMBER
  a.lineWidth = 2.1
  a.lineJoin = 'round'
  a.stroke(POT)
  a.restore()

  // the ask
  a.textAlign = 'center'
  a.fillStyle = '#fff'
  a.font = `800 ${IW * 0.088}px ${OUTFIT}`
  a.fillText('Give us an ordinal', cx, sy + sh + IH * 0.105)
  a.font = `700 ${IW * 0.066}px ${OUTFIT}`
  const on = 'on '
  const open = 'Open'
  const cook = 'Cook'
  const w = (t: string) => a.measureText(t).width
  let x = cx - (w(on) + w(open) + w(cook)) / 2
  const y = sy + sh + IH * 0.18
  a.textAlign = 'left'
  for (const [t, c] of [[on, AMBER], [open, '#fff'], [cook, AMBER]]) {
    a.fillStyle = c
    a.fillText(t, x, y)
    x += w(t)
  }

  // its name along the bottom, like a full-art card
  a.fillStyle = '#fff'
  a.font = `800 ${IW * 0.082}px ${OUTFIT}`
  a.fillText(item.title, M + IW * 0.07, M + IH - IH * 0.055)
  a.restore()

  // only the border and the plus shimmer: foil over the dark steel would fog the words
  rounded(f, M, M, IW, IH, R)
  f.fillStyle = '#000'
  f.fill()
  f.beginPath()
  f.arc(cx, py, pr, 0, Math.PI * 2)
  f.fillStyle = '#fff'
  f.fill()
  return { art, foil }
}

/** The back: OpenCook's pot and name, big, and Froge's mark with a QR to OpenCook. */
export function paintInviteBack(): Face {
  const { art, foil, a, f } = canvasPair()
  paintBorder(a, f, STEEL)
  a.save()
  rounded(a, M, M, IW, IH, R)
  a.clip()
  const g = a.createRadialGradient(CW / 2, CH * 0.36, 0, CW / 2, CH * 0.36, IH * 0.75)
  g.addColorStop(0, '#2b2210')
  g.addColorStop(0.55, '#141019')
  g.addColorStop(1, '#09080d')
  a.fillStyle = g
  a.fillRect(M, M, IW, IH)

  // the pot, large, glowing amber
  const cx = CW / 2
  const ps = IW * 0.02
  a.save()
  a.translate(cx - 12 * ps, CH * 0.2 - 12 * ps)
  a.scale(ps, ps)
  a.shadowColor = 'rgba(251,191,36,0.6)'
  a.shadowBlur = 6
  a.strokeStyle = AMBER
  a.lineWidth = 2
  a.lineCap = 'round'
  a.lineJoin = 'round'
  a.stroke(POT)
  a.restore()

  // "OpenCook", as on the site: Open in white, Cook in amber
  a.font = `900 ${IW * 0.15}px ${OUTFIT}`
  const open = 'Open'
  const cook = 'Cook'
  const wo = a.measureText(open).width
  const wc = a.measureText(cook).width
  const y = CH * 0.44
  a.fillStyle = '#fff'
  a.fillText(open, cx - (wo + wc) / 2, y)
  a.fillStyle = AMBER
  a.fillText(cook, cx - (wo + wc) / 2 + wo, y)

  a.textAlign = 'center'
  a.fillStyle = '#fff'
  a.font = `700 ${IW * 0.07}px ${OUTFIT}`
  a.fillText('Give us an ordinal', cx, y + IH * 0.09)
  a.fillStyle = 'rgba(255,255,255,0.7)'
  a.font = `600 ${IW * 0.05}px ${OUTFIT}`
  a.fillText('opencook.fun', cx, y + IH * 0.145)
  a.textAlign = 'left'
  a.restore()

  // as on every back, plain print inside the border
  rounded(f, M, M, IW, IH, R)
  f.fillStyle = '#000'
  f.fill()
  paintFrogeMark(a, f, OPENCOOK) // its QR goes to OpenCook
  return { art, foil }
}
