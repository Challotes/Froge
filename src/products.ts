// What an ordinal could be made into, from the OpenCook feed. Nothing here is
// for sale yet: every item opens the "come cook it" card, so contributors on
// OpenCook decide what gets made, how and for how much.

export type Product = {
  name: string
  // how the cooking card says it: "Want your ordinal on a hoodie?"
  on?: string
  // shown on a wide tile, for an item that needs a line to explain it
  blurb?: string
  // a mock-up of how it could look, from /public/products; shown on the tile
  // and the cooking card in place of the pot
  photo?: string
  // what the frog is holding on the page: a big tile showing that very card
  held?: boolean
}

export type Category = {
  name: string
  // a few of its items, under its name in the category list
  hint: string
  // inline stroke icon (24×24 viewBox), drawn in the category list
  icon: string
  items: Product[]
}

const card = (name: string, on: string): Product => ({ name, on })

export const CATEGORIES: Category[] = [
  {
    name: 'Cards',
    hint: 'Steel card, showing now',
    icon: '<rect x="6" y="3" width="12" height="18" rx="2"/><path d="M9 15h6"/>',
    items: [
      {
        name: 'Steel card',
        on: 'a steel card',
        blurb: 'Your ordinal, steelminted in stainless steel.',
        held: true,
      },
      card('Cardstock', 'a cardstock card'),
      card('Silver', 'a silver card'),
      card('Gold', 'a gold card'),
      card('Gold-plated', 'a gold-plated card'),
      card('Textured', 'a textured card'),
      card('Custom shape', 'a custom-shaped card'),
      card('Engraved', 'an engraved card'),
      card('NFC chip', 'an NFC chip card'),
      {
        name: 'NFC cash card',
        on: 'an NFC cash card',
        blurb: 'Your art on a card that spends BSV. Daily limit set from your wallet.',
      },
    ],
  },
  {
    name: 'Wear',
    hint: 'Hoodies, tees, socks',
    icon: '<path d="M9 3a3 3 0 0 0 6 0l5 4-2 4-2-1v11H8V10l-2 1-2-4 5-4z"/>',
    items: [
      { name: 'T-shirt' },
      { name: 'Hoodie' },
      { name: 'Sweatshirt' },
      { name: 'Jacket' },
      { name: 'Windbreaker' },
      { name: 'Sweatpants', on: 'sweatpants' },
      { name: 'Shorts', on: 'shorts' },
      { name: 'Socks', on: 'socks' },
    ],
  },
  {
    name: 'Hats',
    hint: 'Snapbacks, beanies',
    icon: '<path d="M4 15a8 8 0 0 1 16 0"/><path d="M2 15h13c2 0 5 .5 7 2"/>',
    items: [{ name: 'Dad hat' }, { name: 'Snapback' }, { name: 'Trucker hat' }, { name: 'Beanie' }, { name: 'Bucket hat' }],
  },
  {
    name: 'Carry',
    hint: 'Bags, keyrings, cases',
    icon: '<path d="M6 8h12l-1 12H7z"/><path d="M9 8a3 3 0 0 1 6 0"/>',
    items: [
      { name: 'Keyring' },
      { name: 'Lanyard' },
      { name: 'Tote bag' },
      { name: 'Backpack' },
      { name: 'Fanny pack', photo: '/products/fanny-pack.webp' },
      { name: 'Phone case' },
      { name: 'Laptop sleeve' },
    ],
  },
  {
    name: 'Desk & home',
    hint: 'Mugs, mousepads, plushies',
    icon: '<path d="M5 8h11v9a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3z"/><path d="M16 10h2a2 2 0 0 1 0 4h-2"/>',
    items: [
      { name: 'Mug' },
      { name: 'Tumbler' },
      { name: 'Water bottle' },
      { name: 'Mousepad' },
      { name: 'Notebook' },
      { name: 'Acrylic stand' },
      { name: 'Plushie' },
    ],
  },
  {
    name: 'Wall',
    hint: 'Posters, art prints',
    icon: '<rect x="4" y="3" width="16" height="18" rx="1"/><path d="M4 16l5-5 4 4 3-3 4 4"/>',
    items: [{ name: 'Poster' }, { name: 'Art print' }, { name: 'Wall art', on: 'wall art' }],
  },
  {
    name: 'Flair',
    hint: 'Pins, patches, stickers',
    icon: '<circle cx="12" cy="12" r="8"/><path d="M12 8l1.2 2.6 2.8.3-2.1 1.9.6 2.8-2.5-1.4-2.5 1.4.6-2.8-2.1-1.9 2.8-.3z"/>',
    items: [{ name: 'Enamel pin' }, { name: 'Button badge' }, { name: 'Embroidered patch' }, { name: 'Sticker' }],
  },
]

/** "a hoodie", "an acrylic stand", or the item's own wording. */
export function onWhat(p: Product) {
  if (p.on) return p.on
  const n = p.name.toLowerCase()
  return `${/^[aeiou]/.test(n) ? 'an' : 'a'} ${n}`
}
