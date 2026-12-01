// The landing page's cards: what's trading on BSV right now, instead of only
// random Frog Cartel and NOOGIES. Plain data like feed.ts; the stage never knows.
//
// The order, repeating: 4 recently traded, then 1 featured collection (taking
// turns). The "Your collection here" card is the 6th, then every 12th after.
// Brand-new trades and mints go to the front of the traded line. When there
// aren't enough trades, random Frog Cartel and NOOGIES fill in, unlabelled
// (they still link to Twetch).
//
// Sources (all public, browser-callable, no keys):
//  - Twetch market sales and collection mint counts (undocumented, may change)
//  - GorillaPool's 1Sat market and search, for the featured collections
// Each source fails on its own; the others carry on.

import { fillRarity, randomCards, toCard, type CardItem } from './feed'
import { FEATURED, type Featured } from './featured'
import { inviteCard } from './inviteCard'

const TWETCH = 'https://api.twetch.com/v1'
const API = 'https://ordinals.gorillapool.io/api'

const TRADED = 'Recently traded'
const FEATURED_BADGE = 'Featured'
const MINTED = 'Just minted'

const query = (filter: object) => btoa(JSON.stringify(filter))
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
const rand = (n: number) => Math.floor(Math.random() * n)

async function getJson(url: string) {
  const res = await fetch(url, { signal: AbortSignal.timeout(10_000) })
  if (!res.ok) throw new Error(`${res.status} ${url}`)
  return res.json()
}

/** One card per item, however it reached us (a Twetch copy and a 1Sat copy count as one). */
export const keyOf = (i: CardItem) => (i.twetch ? `tw:${i.twetch.collection}:${i.twetch.number}` : `id:${i.id}`)

// Twetch's own image server has every collection's art, Bitcoin-side ones (Apu Foxes) too
const twetchImage = (image?: string) => {
  const tx = image?.replace('b://', '').replace(/@\d+$/, '')
  return tx && /^[0-9a-f]{64}$/.test(tx) ? `${TWETCH}/media/${tx}.jpg?v=4` : null
}

const twetchCollectionName = (title: string, collectionName?: string) =>
  (/#\d+\s*$/.test(title) ? title.replace(/\s*#\d+\s*$/, '') : collectionName) || title

/* eslint-disable @typescript-eslint/no-explicit-any */
/** A Twetch market sale as a card; its traits come from Twetch when it's shown (twetchTraits). */
function twetchSaleCard(s: any): CardItem | null {
  const imageUrl = twetchImage(s?.image)
  if (!imageUrl || s.number == null || !s.tokenName || !s.collection) return null
  return {
    id: `twetch:${s.collection}/${s.number}`,
    title: s.tokenName,
    number: s.number,
    collection: twetchCollectionName(s.tokenName, s.collectionName),
    imageUrl,
    rarity: s.rarity || undefined,
    traits: [],
    twetch: { collection: s.collection, number: s.number },
    badge: TRADED,
  }
}

/** A newly minted Twetch token, from /tokens/<collection>/<number>. */
function twetchTokenCard(collection: string, collectionName: string, token: any): CardItem | null {
  const imageUrl = twetchImage(token?.image)
  if (!imageUrl || token.number == null || !token.name) return null
  return {
    id: `twetch:${collection}/${token.number}`,
    title: token.name,
    number: token.number,
    collection: twetchCollectionName(token.name, collectionName),
    imageUrl,
    rarity: token.rarity || 'Common',
    rank: token.rank || undefined,
    traits: (token.attributes ?? []).map((a: any) => ({ name: a.traitType, value: String(a.value) })),
    twetch: { collection, number: token.number },
    badge: MINTED,
  }
}

/** Items of a featured collection from GorillaPool records (sales, listings or search). */
async function featuredCards(f: Featured, txos: any[], badge: string): Promise<CardItem[]> {
  const cards: CardItem[] = []
  for (const t of txos) {
    // the collection's own record ("Dragons") isn't an item
    if (t?.origin?.data?.map?.subType !== 'collectionItem') continue
    const item = toCard(t)
    if (!item) continue
    item.owner = undefined // the seller, not a visitor
    item.pixelArt = f.pixelArt
    item.badge = badge
    cards.push(item)
  }
  await fillRarity(cards) // Insert Arcade publishes ranks, not rarity words
  return cards
}
/* eslint-enable @typescript-eslint/no-explicit-any */

/**
 * Run `task` now-ish and then every `ms`, skipping while the tab is hidden
 * (it runs as soon as the page is visible again) and backing off on errors.
 */
function every(task: () => Promise<unknown>, ms: number, first = ms) {
  let timer = 0
  let fails = 0
  let stopped = false
  let missed = false
  const run = async () => {
    if (stopped) return
    if (document.hidden) {
      missed = true
      return
    }
    try {
      await task()
      fails = 0
    } catch (e) {
      fails++
      console.warn('[froge] live cards:', e)
    }
    if (!stopped) timer = window.setTimeout(run, Math.min(ms * 2 ** fails, 600_000) * (0.9 + Math.random() * 0.2))
  }
  const onVisible = () => {
    if (!document.hidden && missed) {
      missed = false
      run()
    }
  }
  document.addEventListener('visibilitychange', onVisible)
  timer = window.setTimeout(run, first)
  return () => {
    stopped = true
    clearTimeout(timer)
    document.removeEventListener('visibilitychange', onVisible)
  }
}

/** Cards for the landing page, live while the page is open. Call stop() when switching away. */
export class LiveFeed {
  private traded: CardItem[] = [] // newest first
  private featured = new Map<Featured, CardItem[]>()
  private filler: CardItem[] = []
  private seen = new Set<string>()
  private known = new Set<string>() // every key ever queued, so a poll only adds what's new
  private given = 0 // cards handed out
  private slot = 0 // of those, not counting the invite
  private turn = 0 // which featured collection is next
  private lastCollection = ''
  private salesCursor: string | null = null // the Twetch sales page after the ones we have
  private pages = 0
  private salesLoaded = false
  private oneSatLooked = false
  private paging: Promise<void> | null = null
  private fillerLoading: Promise<void> | null = null
  private refilling = new Map<Featured, Promise<void>>()
  private mintCounts: Map<string, number> | null = null
  private stopped = false
  private stops: (() => void)[] = []
  private ready: Promise<unknown>

  constructor() {
    // show something fast: the first card waits for Twetch's sales at most a few seconds
    const first = this.pollSales().catch((e) => console.warn('[froge] live cards: Twetch sales', e))
    this.ready = Promise.race([first, sleep(5000)])
    this.stops.push(
      every(() => this.pollSales(), 45_000),
      every(() => this.pollOneSat(), 90_000, 3_000),
      every(() => this.pollMints(), 5 * 60_000, 10_000),
    )
    for (const f of FEATURED) this.refillFeatured(f) // ready before the 5th card
  }

  stop() {
    this.stopped = true
    for (const s of this.stops) s()
  }

  async next(): Promise<CardItem> {
    await this.ready
    this.given++
    if (this.given === 6 || (this.given > 6 && (this.given - 6) % 12 === 0)) return inviteCard()
    const s = this.slot++
    const card =
      (s % 5 === 4 ? await this.nextFeatured().catch(() => null) : null) ??
      this.nextTraded() ??
      (await this.nextFiller()) ??
      (await this.nextFeatured().catch(() => null))
    if (!card) throw new Error('No cards available')
    this.mark(card)
    return card
  }

  private mark(card: CardItem) {
    this.seen.add(keyOf(card))
    this.lastCollection = card.collection
    if (this.seen.size > 400) this.seen.delete(this.seen.values().next().value!)
  }

  /** Take from a line, skipping what's been shown; avoids the same collection twice running when it can. */
  private take(line: CardItem[]): CardItem | null {
    for (let i = line.length - 1; i >= 0; i--) if (this.seen.has(keyOf(line[i]))) line.splice(i, 1)
    if (!line.length) return null
    const other = line.findIndex((c, i) => i < 4 && c.collection !== this.lastCollection)
    return line.splice(other > 0 && line[0].collection === this.lastCollection ? other : 0, 1)[0]
  }

  private nextTraded() {
    const card = this.take(this.traded)
    if (this.traded.length < 4) this.olderSales()
    return card
  }

  private async nextFeatured() {
    for (let tries = 0; tries < FEATURED.length; tries++) {
      const f = FEATURED[this.turn++ % FEATURED.length]
      const line = this.featured.get(f) ?? []
      this.featured.set(f, line)
      if (line.filter((c) => !this.seen.has(keyOf(c))).length < 2) {
        const refill = this.refillFeatured(f)
        // a slow indexer mustn't hold the frog up: a traded card takes this turn instead
        if (!line.length) await Promise.race([refill, sleep(2500)])
      }
      const card = this.take(line)
      if (card) return card
    }
    return null
  }

  private async nextFiller() {
    if (this.filler.length < 3) this.fillerLoading ??= this.loadFiller()
    if (!this.filler.length) await this.fillerLoading
    return this.take(this.filler)
  }

  private loadFiller() {
    if (this.stopped) return Promise.resolve()
    return randomCards(8)
      .then((cards) => {
        this.filler.push(...cards)
      })
      .catch((e) => console.warn('[froge] live cards: filler', e))
      .finally(() => {
        this.fillerLoading = null
      })
  }

  /** Queue cards nobody has queued before; `front` puts them next in line. */
  private add(line: CardItem[], cards: CardItem[], front = false) {
    const fresh = cards.filter((c) => {
      const k = keyOf(c)
      if (this.known.has(k)) return false
      this.known.add(k)
      return true
    })
    if (front) line.unshift(...fresh)
    else line.push(...fresh)
    return fresh.length
  }

  // --- Twetch -------------------------------------------------------------------

  private async pollSales() {
    const page = await getJson(`${TWETCH}/market/sales`)
    if (this.stopped) return
    const cards = ((page?.data ?? []) as unknown[]).map(twetchSaleCard).filter(Boolean) as CardItem[]
    // the first page queues in order; later polls put anything new at the front
    const first = !this.salesLoaded
    this.add(this.traded, cards, !first)
    if (first) this.salesCursor = page?.nextCursor ?? null
    this.salesLoaded = true
  }

  /** Older sales, a page at a time, so the traded line doesn't run dry too soon. */
  private olderSales() {
    if (this.stopped || this.paging || !this.salesCursor || this.pages >= 5) return
    this.paging = getJson(`${TWETCH}/market/sales?cursor=${encodeURIComponent(this.salesCursor)}`)
      .then((page) => {
        if (this.stopped) return
        this.pages++
        this.salesCursor = page?.nextCursor ?? null
        this.add(this.traded, ((page?.data ?? []) as unknown[]).map(twetchSaleCard).filter(Boolean) as CardItem[])
      })
      .catch((e) => console.warn('[froge] live cards: older Twetch sales', e))
      .finally(() => {
        this.paging = null
      })
  }

  /** New mints: Twetch has no feed, so watch each collection's mint count and read the newest tokens. */
  private async pollMints() {
    const res = await getJson(`${TWETCH}/market/collections`)
    if (this.stopped) return
    /* eslint-disable-next-line @typescript-eslint/no-explicit-any */
    const cols = ((res?.data ?? []) as any[]).filter((c) => c?.contractAddress && !c.hidden)
    const before = this.mintCounts
    this.mintCounts = new Map(cols.map((c) => [c.contractAddress, Number(c.mintCount) || 0]))
    const now = Date.now()
    for (const c of cols) {
      const count = Number(c.mintCount) || 0
      // first look: only a drop that's open now; after that, any collection whose count went up
      const rise = before ? count - (before.get(c.contractAddress) ?? count) : !c.mintClosed && c.launchDateMs > now - 14 * 86_400_000 ? 4 : 0
      if (rise <= 0) continue
      const cards = await this.newestTokens(c.contractAddress, c.name, count, Math.min(rise, 6))
      if (this.stopped) return
      this.add(this.traded, cards, true)
    }
  }

  /** The newest few tokens actually minted in the last two days (numbering is not quite mintCount). */
  private async newestTokens(collection: string, name: string, count: number, want: number) {
    const cards: CardItem[] = []
    let misses = 0
    // numbers can run a little ahead of the count; unminted ones answer "unknown token"
    for (let n = count + 2; n > 0 && cards.length < want && misses < 4; n--) {
      /* eslint-disable-next-line @typescript-eslint/no-explicit-any */
      const r: any = await getJson(`${TWETCH}/tokens/${collection}/${n}`).catch(() => null)
      if (!r?.token) {
        misses++
        continue
      }
      /* eslint-disable-next-line @typescript-eslint/no-explicit-any */
      const minted = Number((r.state?.events ?? []).find((e: any) => e.kind === 'mint')?.time)
      const mintedMs = minted > 1e12 ? minted : minted * 1000 // seconds today; allow for ms
      if (mintedMs && mintedMs < Date.now() - 2 * 86_400_000) break
      const card = twetchTokenCard(collection, name, r.token)
      if (card) cards.push(card)
    }
    return cards
  }

  // --- featured collections (1Sat) ---------------------------------------------

  /** Recent trades of featured collections join the traded line; Insert Arcade's latest moves go first in its turn. */
  private async pollOneSat() {
    let failed = 0
    for (const f of FEATURED) {
      if (this.stopped) return
      // one collection failing mustn't skip the others
      try {
        await this.pollCollection(f)
      } catch (e) {
        failed++
        console.warn(`[froge] live cards: ${f.name}`, e)
      }
    }
    this.oneSatLooked = true
    if (failed === FEATURED.length) throw new Error('1Sat market unreachable') // back off
  }

  private async pollCollection(f: Featured) {
    const q = query(f.filter)
    if (f.trades) {
      const sales = await getJson(`${API}/market/sales?limit=12&q=${q}`)
      const cards = await featuredCards(f, sales, TRADED)
      if (this.stopped) return
      // spread among Twetch's on the first look; new ones after that go to the front
      if (!this.oneSatLooked) this.interleave(cards)
      else this.add(this.traded, cards, true)
    } else {
      const moved = await getJson(`${API}/txos/search?limit=6&dir=desc&q=${q}`)
      const cards = await featuredCards(f, moved, FEATURED_BADGE)
      if (this.stopped) return
      this.add(this.featured.get(f) ?? this.featured.set(f, []).get(f)!, cards, true)
    }
  }

  private interleave(cards: CardItem[]) {
    const fresh = cards.filter((c) => !this.known.has(keyOf(c)))
    this.add([], fresh) // mark them known
    fresh.forEach((c, i) => this.traded.splice(Math.min(this.traded.length, 2 + i * 3), 0, c))
  }

  private refillFeatured(f: Featured) {
    if (this.stopped) return Promise.resolve()
    let p = this.refilling.get(f)
    if (!p) {
      const q = query(f.filter)
      const offset = rand(f.supply)
      // a random slice: listings for collections that trade, the whole collection otherwise
      const url = f.trades
        ? `${API}/market?limit=8&sort=recent&dir=desc&offset=${offset}&q=${q}`
        : `${API}/txos/search/unspent?limit=8&offset=${offset}&q=${q}`
      p = getJson(url)
        .then((txos) => featuredCards(f, txos, FEATURED_BADGE))
        .then((cards) => {
          if (this.stopped) return
          for (let i = cards.length - 1; i > 0; i--) {
            const j = rand(i + 1)
            ;[cards[i], cards[j]] = [cards[j], cards[i]]
          }
          this.add(this.featured.get(f) ?? this.featured.set(f, []).get(f)!, cards)
        })
        .catch((e) => console.warn(`[froge] live cards: ${f.name}`, e))
        .finally(() => this.refilling.delete(f))
      this.refilling.set(f, p)
    }
    return p
  }
}
