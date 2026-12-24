// Merch › Steel card ▾: the categories of things an ordinal could be made into
// (products.ts). The tab names what the frog is holding, and the menu opens on it. On a laptop the categories sit beside the open one's tiles;
// on a phone you pick a category, then see its tiles with a way back.
// Every tile opens the "come cook it" card, since none of it is made yet.

import { CATEGORIES, onWhat, type Category, type Product } from './products'

export type CookCard = { what: string; title?: string; lead?: string; go?: string; photo?: string }

const $ = <T extends HTMLElement>(sel: string) => document.querySelector(sel) as T

const POT = '<path d="M4 10h16M6 10v7a3 3 0 0 0 3 3h6a3 3 0 0 0 3-3v-7M10 7.5a2 1.2 0 0 1 4 0"/>'
const CHEVRON = '<path d="M9 5l7 7-7 7"/>'

function svg(paths: string, cls: string) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  s.setAttribute('viewBox', '0 0 24 24')
  s.setAttribute('aria-hidden', 'true')
  s.setAttribute('class', cls)
  s.innerHTML = paths // our own constant icons, never data
  return s
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, text?: string) {
  const e = document.createElement(tag)
  e.className = cls
  if (text !== undefined) e.textContent = text
  return e
}

// the phone layout drills in; the laptop one shows both panes at once
const twoPanes = matchMedia('(min-width: 761px)')

type Hand = {
  /** a small picture of the card the frog is holding, once there is one */
  picture: () => HTMLCanvasElement | null
  /** keep that card in his hand while the menu says he's holding it */
  hold: (on: boolean) => void
}

/** Returns a function to call when the frog's card changes, to keep its picture right. */
export function initProductMenu(cook: (card: CookCard) => void, hand: Hand) {
  const tab = $<HTMLButtonElement>('#merch')
  const menu = $<HTMLDialogElement>('#pmenu')
  const cats = $('#pmenu-cats')
  const grid = $('#pmenu-grid')
  let open = CATEGORIES[0]

  const catButtons = CATEGORIES.map((c) => {
    const b = el('button', 'pmenu-cat')
    b.type = 'button'
    const words = el('span', 'pmenu-cat-words')
    words.append(el('span', 'pmenu-cat-name', c.name), el('span', 'pmenu-cat-hint', c.hint))
    b.append(svg(c.icon, 'pmenu-icon'), words, svg(CHEVRON, 'pmenu-chev'))
    b.addEventListener('click', () => {
      show(c)
      menu.classList.add('drill')
      if (!twoPanes.matches) $('#pmenu-back').focus()
    })
    cats.append(b)
    return b
  })

  function tile(p: Product) {
    const b = el('button', p.held ? 'pmenu-tile held' : p.blurb ? 'pmenu-tile wide' : p.photo ? 'pmenu-tile photo' : 'pmenu-tile')
    b.type = 'button'
    const words = el('span', 'pmenu-tile-words')
    words.append(el('span', 'pmenu-tile-name', p.name))
    if (p.blurb) words.append(el('span', 'pmenu-tile-blurb', p.blurb))
    words.append(p.held ? el('span', 'pmenu-tile-held', 'Froge is holding this one') : el('span', 'pmenu-tile-soon', 'Open for cooking'))
    let pic: Element = svg(POT, 'pmenu-pot')
    if (p.held) {
      pic = el('span', 'pmenu-card')
      pic.append(hand.picture() ?? '')
    } else if (p.photo) {
      const img = el('img', 'pmenu-photo') as HTMLImageElement
      img.src = p.photo
      img.alt = '' // the tile's name says what it is
      img.loading = 'lazy'
      pic = img
    }
    b.append(pic, words)
    b.addEventListener('click', () => {
      close(false)
      cook({
        what: p.name,
        title: `Want your ordinal on ${onWhat(p)}?`,
        lead: 'Nobody makes these yet. How they look, who makes them and what they cost',
        go: 'Cook it ',
        photo: p.photo,
      })
    })
    return b
  }

  function show(c: Category) {
    open = c
    // on a laptop a category is a choice that stays shown; on a phone it opens a view
    CATEGORIES.forEach((x, i) => {
      if (twoPanes.matches) catButtons[i].setAttribute('aria-pressed', String(x === c))
      else catButtons[i].removeAttribute('aria-pressed')
    })
    $('#pmenu-title').textContent = c.name
    const held = c.items.filter((p) => p.held)
    const rest = c.items.filter((p) => !p.held)
    $('#pmenu-count').textContent = `${rest.length}${held.length ? ' more' : ''} open for cooking`
    $('#pmenu-cook').firstChild!.textContent = `Cook ${c.name} on OpenCook `
    grid.replaceChildren(...held.map(tile), ...(held.length ? [el('h3', 'pmenu-else', 'What else could it be?')] : []), ...rest.map(tile))
  }

  // hang the menu just under the tabs, inside the window (on a phone "Steel card"
  // hangs below its tab)
  function place() {
    const r = tab.getBoundingClientRect()
    const top = Math.round(Math.max(r.bottom, $('#merch-now').getBoundingClientRect().bottom) + 10)
    menu.style.top = `${top}px`
    const left = twoPanes.matches ? Math.max(12, Math.round(r.left - 10)) : 12
    menu.style.left = `${left}px`
    menu.style.width = `min(900px, ${innerWidth - left - 12}px)`
    menu.style.maxHeight = `calc(100dvh - ${top + 12}px)`
  }

  function close(restore = true) {
    if (!menu.open) return
    menu.close()
    if (restore) tab.focus()
  }

  menu.addEventListener('close', () => {
    tab.setAttribute('aria-expanded', 'false')
    hand.hold(false)
  })

  tab.addEventListener('click', () => {
    if (menu.open) return close()
    menu.classList.remove('drill')
    hand.hold(true)
    show(open)
    place()
    menu.showModal()
    tab.setAttribute('aria-expanded', 'true')
    catButtons[CATEGORIES.indexOf(open)].focus()
  })

  $('#pmenu-back').addEventListener('click', () => {
    menu.classList.remove('drill')
    catButtons[CATEGORIES.indexOf(open)].focus()
  })

  // a tap on the dimmed page around it closes it
  menu.addEventListener('click', (e) => {
    if (e.target !== menu) return
    const r = menu.getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close()
  })

  addEventListener('resize', () => menu.open && place())

  // crossing between phone and laptop can hide whatever had focus (a tile, the
  // back button), so hand it to the open category
  twoPanes.addEventListener('change', () => {
    if (!menu.open) return
    show(open)
    const f = document.activeElement as HTMLElement | null
    if (!f || !menu.contains(f) || f.offsetParent === null) catButtons[CATEGORIES.indexOf(open)].focus()
  })

  return () => {
    if (menu.open) grid.querySelector('.pmenu-card')?.replaceChildren(hand.picture() ?? '')
  }
}
