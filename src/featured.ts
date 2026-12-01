// Collections the landing page features, and where each card links back to.
// Adding a collection is one entry here. Anyone can suggest one on OpenCook
// (the "Your collection here" card); the owner approves it before it goes in.

import type { CardItem } from './feed'

export interface Featured {
  name: string
  /** where people get one: shown as "Get a NOOGIE on <site>" */
  site: string
  /** GorillaPool search filter for the collection's items */
  filter: object
  /** the collection's own ids, so its cards are known wherever they come from */
  ids: string[]
  /** roughly how many items, for picking random ones */
  supply: number
  /** upscaled pixel art: painted without smoothing */
  pixelArt?: boolean
  /** its trades count as recently traded (Insert Arcade barely trades, so it's featured only) */
  trades?: boolean
  /** the page for one item */
  link: (item: CardItem) => string
}

export const FEATURED: Featured[] = [
  {
    name: 'Pixel Foxes',
    site: '1Sat Market',
    // minted on demand by RareDropper; the search by collection id is slow, the market's isn't
    filter: { map: { subTypeData: { collectionId: '1611d956f397caa80b56bc148b4bce87b54f39b234aeca4668b4d5a7785eb9fa_0' } } },
    ids: ['1611d956f397caa80b56bc148b4bce87b54f39b234aeca4668b4d5a7785eb9fa_0'],
    supply: 280, // listings to pick from
    pixelArt: true,
    trades: true,
    link: (item) => utm(`https://1sat.market/outpoint/${item.id}/timeline`),
  },
  {
    name: 'Insert Arcade',
    site: 'Insert Arcade',
    // player icons from insertarcade.com, six collections
    filter: { map: { app: 'insertcoin' } },
    ids: [
      '6ea7bb09e0767c0a601b601b205dda404f2817e05c1fa60dd10c5475b81de985_0', // Dragon
      '3d389e922a80046760fb523c50a42adefc5ae85bef037dba9545a9c64034b794_0', // Cat
      '27e2bd80eb724f81d53520f5f425b09dd5226b894bdcdc307759fa12b0d375af_0', // Frog
      '58e56198bf1a18f9f81ae97d5fd5137ae0dfa34da2cfbb8eb26f768cfef18bf7_0', // Alien
      'dd79d11979b3686dbb7f9948d2280f8c86d029bbf11f8283a695cd781924f373_0', // Troll
      '8aff0b8e3b4ea966cf200d26b30cd24412a2ab1efa30c5dcac2a22e5e414365b_0', // Zombie
    ],
    supply: 1000,
    pixelArt: true,
    // its NFT page opens at an item from the hash: #dragon-2
    link: (item) => {
      const m = item.title.match(/\b(dragon|cat|frog|alien|troll|zombie)s? #(\d+)/i)
      return utm('https://insertarcade.com/nfts.html') + (m ? `#${m[1].toLowerCase()}-${m[2]}` : '')
    },
  },
]

/** Tag a link so the site can see the visit came from Froge (kept ahead of any #hash). */
export function utm(url: string) {
  const [base, hash] = url.split('#')
  return `${base}${base.includes('?') ? '&' : '?'}utm_source=froge${hash ? `#${hash}` : ''}`
}

export const twetchLink = (collection: string, number: number) =>
  `https://twetch.com/market/${collection}?token=${number}&utm_source=froge`

/** The featured collection a 1Sat card belongs to, if any. */
export function featuredOf(item: CardItem) {
  return item.collectionId ? FEATURED.find((f) => f.ids.includes(item.collectionId!)) : undefined
}

/**
 * One item of a collection, from its plural name: "a NOOGIE", "an Apu Fox",
 * "a Frog Cartel". Names come from minters, so this is a rule, not a list.
 */
export function oneOf(collection: string) {
  const name = collection.trim()
  const one = /(x|ch|sh|ss)es$/i.test(name)
    ? name.slice(0, -2) // Foxes, Witches
    : /[^sui]s$/i.test(name)
      ? name.slice(0, -1) // NOOGIES, Zombies, Dragons; not Boss, Octopus, Iris
      : name
  return `${/^[aeiou]/i.test(one) ? 'an' : 'a'} ${one}`
}

// longer than this won't fit the pill on a small phone
const MAX_LABEL = 30

/**
 * The link under a card: to the exact item where it can be had, worded
 * "Get a NOOGIE on Twetch", or "View on" for the visitor's own cards.
 * Null when there's nowhere to send them.
 */
export function partnerLink(item: CardItem, owned: boolean): { url: string; text: string } | null {
  if (item.invite) return null
  const twetch = item.twetch
  const f = twetch ? undefined : featuredOf(item)
  if (!twetch && !f) return null
  const site = twetch ? 'Twetch' : f!.site
  // "at Insert Arcade" reads better than "on"; marketplaces are "on"
  const where = `${site === 'Insert Arcade' ? 'at' : 'on'} ${site}`
  let text = `View ${where}`
  if (!owned) {
    text = `Get ${oneOf(item.collection)} ${where}`
    if (text.length > MAX_LABEL) text = `Get this NFT ${where}`
  }
  return { url: twetch ? twetchLink(twetch.collection, twetch.number) : f!.link(item), text }
}
