# FROGE Proof.fun

**Steelmint your ordinals.** Froge turns BSV ordinals into stainless-steel cards.
Look up a wallet, watch the frog flip through its ordinals, and add the ones you
own to your cart.

Live at [frogeproof.fun](https://www.frogeproof.fun).

## What it does

- **Look up any wallet** by BSV address, Twetch name (or user number) or ordinal
  location (`<txid>_<vout>`). Twetch accounts also pull in their linked ordinals
  addresses, so the whole collection shows up in one place.
- **The frog flips your cards.** A 3D frog (three.js) holds each ordinal as a
  card, front and back.
- **A live landing page.** With no wallet entered the frog shows what's moving
  on BSV now: four recently traded cards (Twetch market and featured 1Sat
  collections), then one from a featured collection, over and over. New Twetch
  mints join during a drop. Each card says what it is ("Recently traded",
  "Featured", "Just minted") and links to that NFT where it can be had ("Get a
  NOOGIE on Twetch", "Get a Pixel Fox on 1Sat Market"); the random Frog Cartel
  and NOOGIES that fill in when trades run short link to Twetch too. The 6th card,
  then every 12th, is a "Your collection here" card inviting anyone to suggest
  a collection on OpenCook: a steel blank with OpenCook's pot on the front, and
  OpenCook's name and a QR to it on the back. Tapping it opens OpenCook.
- **Cards in Twetch's design.** The 63 × 88 mm layout, rarity colours, traits
  and collection backs follow Twetch's own cards. Each steelmint adds a foil
  edition badge on the front and a STEELMINT QR + FROGE mark on the back.
- **Full-art cards.** Portrait art close to the card's shape can fill the whole
  card instead of sitting in the square window. The owner switches between
  Classic and Full art under the card's name.
- **Cart** with a bulk price ladder: $20 for the first card, $15 for the
  second, $10 for each card after that.
- **Merch ▾: what an ordinal could be made into.** The tab reads "Merch › Steel
  card", naming what the frog is holding so visitors wonder what else there is.
  The menu opens on Cards, with the very card in his hand on the Steel card tile
  (he keeps hold of it while the menu is open), then "What else could it be?". It's
  a menu of product categories (Cards, Wear, Hats, Carry, Desk & home, Wall,
  Flair), 44 items in all, gathered from the OpenCook discussion. Cards holds
  the card materials and finishes and the NFC cash card. On a laptop the
  categories sit beside the open one's tiles; on a phone you pick a category,
  then see its tiles. Every other tile is marked "Open for cooking", and every tile opens a card
  inviting people to cook it on OpenCook; each category ends with "Cook
  <category> on OpenCook". A product with a mock-up photo (the fanny pack so
  far, in `public/products/`) shows it on its tile and its card instead of the
  pot; adding one is a `photo` on the product in `src/products.ts`.
- **Tabs:** Merch · Market · Mint · Games · Music. Market, Mint, Games and
  Music aren't built; each opens the "come cook it" card.

Only the current owner of an ordinal can order a steelmint of it.

## Status

The gallery, cards, cart and live landing page work today. Checkout, payments
and the Steelmint certificate (an ordinal that proves each physical card is
genuine) are being designed and are **not built yet**; the checkout button is a
placeholder. Nothing in the Merch menu can be ordered yet: it shows what
could be made, for contributors to cook.

## Run it

Needs Node 20.19 or newer.

```sh
npm install
npm run dev      # http://localhost:5173
npm run build    # type-check and build into dist/
npm start        # serve dist/ (uses $PORT, default 4173)
```

The site runs entirely in the browser. There is no server, no account and no
API key: everything is read from public endpoints.

## Decisions

Why things are the way they are, so changes don't undo them by accident.

- **Only the current owner can order a steelmint** of an ordinal: a steel copy
  is a claim about that ordinal, so it comes from whoever holds it.
- **Classic is the default layout** because it fits any artwork: square,
  landscape or portrait, nothing is cut off.
- **Full art is offered only where it fits** (`src/fullArt.ts`). Art that loses
  5% or less to fill the card gets full art by default; up to 13%, it starts on
  Classic and the owner can switch; anything further off is Classic only. In a
  sample of 1,500 market listings about a fifth of ordinal art was close to
  card-shaped and most of the rest was square. The owner choosing (rather than
  a rule per collection) keeps captions and titles near the edge of the art
  from being cut off without anyone having to judge each collection.
  `FULL_ART = false` turns it off.
- **One unreadable ordinal never hides a wallet.** Minting apps store names,
  traits and rarity in different places and shapes, so `toCard` in
  `src/feed.ts` reads each known variant and skips (with a console warning)
  anything it can't read.
- **Rarity words become one of six card colours.** Common, Uncommon, Rare, Epic,
  Exotic and Legendary follow Twetch; other apps' words map to the nearest
  (`RARITY_ALIAS` in `src/cardArt.ts`), and the card shows the word as minted.
- **The landing page shows cards, not prices.** Live cards carry a label and a
  quiet link to where they can be bought, tagged `utm_source=froge`, so the
  marketplaces and collections we show can see the visitors we send them. No
  sale prices or "sold" labels, so nothing on screen goes stale.
- **Only featured collections come from the open 1Sat market.** New 1Sat mints
  are mostly tokens, names and text, and nobody moderates them, so 1Sat cards
  come only from the list in `src/featured.ts`. Adding a collection is one
  entry there; anyone can suggest one, and the owner approves it.
- **Card links name the item, not "one".** "Get one on Twetch" could read as
  the physical card, so the link says what you'd get: "Get a NOOGIE on
  Twetch". The item word is made from the collection's name (`oneOf` in
  `src/featured.ts`: drop the plural, pick "a" or "an"), so new collections
  need no list. Labels over 30 characters fall back to "Get this NFT on …" to
  fit a phone. The visitor's own cards say "View on …".
- **The menu is Merch; a steelmint is the steel card.** "Steelmint" didn't tell
  anyone there were hoodies and mugs in the menu, so it stays the name of the
  steel cards only: the tagline, card backs and cart.
- **Every product is open for cooking.** The Merch menu (`src/products.ts`)
  lists what an ordinal could become, but none of it is made or priced, the
  steel card included, so every tile opens the OpenCook card instead of a cart.
  (Add to cart under the frog still collects steel cards of your own ordinals,
  but checkout isn't built.) Which products get made, and how, is up to the
  contributors. Packs, graded
  cards and licensed copies belong to Market, and new collections and trophy
  cards to Mint, so they aren't in the menu.
- **Every live source fails on its own** (`src/live.ts`): if Twetch or
  GorillaPool stops answering, the others carry on, and random Frog Cartel and
  NOOGIES cards fill in. Checks pause while the tab is hidden.

## Checking ordinal reading

`node scripts/check-wallets.mjs` reads about 100 random real wallets with
Froge's own code and lists what shows, what's skipped and why, and anything
Froge failed to read. Run it after changing how ordinals are read. It exits
with an error if it finds a reading problem.

## Data sources

- [GorillaPool](https://ordinals.gorillapool.io) ordinals indexer: who owns what
- [ORDFS](https://ordfs.network): inscription images
- Twetch's public API (`api.twetch.com`): Twetch names, linked addresses,
  token traits and rarity, profile pictures, market sales, collection mint
  counts, and card images (`/v1/media`)
- GorillaPool's 1Sat market (`/market`, `/market/sales`) for the featured
  collections' trades and listings
- Twetch card backs from `twetch.com`, Ordinals Wallet's media CDN for older
  Twetch profile pictures

Twetch's endpoints are undocumented and may change.

## Deploying

Hosted on Railway: it runs `npm run build`, then `npm start`. Allowed host
names (the domain, Railway and Cloudflare quick tunnels) are listed in
`vite.config.ts`.

## Credits

Card layout and collection backs follow [Twetch](https://twetch.com)'s card
design. Collection artwork belongs to its creators. Froge is not affiliated with
Twetch.

## Code

| File | What it does |
|---|---|
| `src/main.ts` | Page wiring: search, gallery, cart drawer, the "come cook it" card |
| `src/products.ts` | The Merch menu's categories and products |
| `src/productMenu.ts` | The Merch ▾ menu: categories, tiles, the phone and laptop layouts |
| `src/stage.ts` | The three.js scene: frog, card and flip animation |
| `src/hand.ts` | Puppet-warp of the frog's hands around the card |
| `src/cardArt.ts` | Paints card fronts and backs (badge, QR, wordmark) |
| `src/fullArt.ts` | The full-art front, and which cards get it |
| `src/feed.ts` | Finds ordinals for a wallet; random Frog Cartel and NOOGIES cards |
| `src/live.ts` | The landing page's live cards: recent trades, featured collections, new mints |
| `src/featured.ts` | The featured collections and where each card links to |
| `src/inviteCard.ts` | The "Your collection here" card |
| `src/links.ts` | Twetch accounts and linked addresses |
| `src/bfile.ts` | Fallback that reads B:// artwork straight from the transaction |
| `src/cart.ts` | Cart and price ladder |
| `src/thumbs.ts` | Gallery and cart thumbnails, shrunk to the size they are shown at |
| `scripts/check-wallets.mjs` | Reads random real wallets and reports anything Froge can't read |
