# Front-end checklist

What is left before the public pages are complete. Tick a box by changing `[ ]` to `[x]`.

**After each change:** edit files in `ts/`, never in `js/`, then run `npm run check:i18n`. It builds the site and lists the texts that still need French or Arabic.

## 1. Ask the client

**Contact details**
- [ ] Phone number
- [ ] WhatsApp number
- [ ] Email address
- [ ] Opening hours
- [ ] Confirm the Instagram account: @sodam_pastry

**Reservation rules**
- [ ] 3 orders a day
- [ ] 48 hours' notice, 5 days for a custom cake
- [ ] 30% deposit
- [ ] Boxes of 6, 12 or 24 for éclairs, macarons and cookies
- [ ] Time windows: 10:00–12:00, 14:00–16:00, 16:00–18:00
- [ ] Days off each week and planned holidays: the owner can set them in the studio (Reservation rules)

**Products**
- [ ] Which categories are really made
- [ ] The sizes of each pastry (a dessert box currently has the same sizes as a cake)
- [ ] Prices, or "from" prices
- [ ] Delivery areas and fees
- [ ] More real photos: the five current ones are used several times
- [ ] Customer reviews, with permission to show them

**Texts to approve**
- [ ] Privacy, including "we never sell your details" and "no newsletters"
- [ ] Delivery & exchanges, care guide, questions, how to order, about, confirmation page
- [ ] "Everything is made by hand" on the home page: no frozen cakes, fruit prepared the same day

## 2. Put it in the site

- [ ] Phone, WhatsApp number, email and hours: `ts/services/config-service.ts`
- [ ] Remove "Placeholder — replace.": `contact.html`
- [ ] Rules, if they change: the defaults are in `ts/services/config-service.ts`, and the owner can change them in the studio. The notice and the deposit update the texts by themselves; only "a few orders a day" (`about.html`, `how-to-order.html`) is written in the pages.
- [ ] Box sizes, if they change: `ts/pages/reserve-pastry.ts`
- [ ] Categories, if they change: `ts/utils/constant.ts` and `ts/types/models.d.ts`
- [ ] New photos, as WebP: see "Photos" in the [README](README.md)
- [ ] Prices, delivery areas and reviews: need a design first
- [ ] Sizes for each pastry: needs a code change

## 3. Finish the pages

- [x] "Skip to content" link for keyboard users
- [x] Let the owner choose the signature creations

## 4. Get found and shared

- [ ] Choose the web address (domain name)
- [ ] Link previews for Instagram and WhatsApp: image, title and text
- [ ] `sitemap.xml`, `robots.txt`, canonical and `hreflang` links
- [ ] Business information for Google (structured data)

## 5. Test

`npm test` already checks Chrome and Safari's engine, at computer and phone sizes. It does not replace real devices.

On each device: send a reservation, add it to the calendar, track it, change the language, pause the animations. On the phones, also add the site to the home screen and look at its icon.

- [ ] Safari on a Mac
- [ ] A real iPhone
- [ ] A real Android phone
- [ ] With a screen reader (VoiceOver)
- [ ] French and Arabic read by someone fluent
- [ ] Privacy page checked against Algerian data protection law
- [x] Automatic tests of the reservation steps, kept in this project: `npm test`

## Finished when

- [ ] No placeholder is left on any page
- [ ] The client has approved the texts, rules and photos
- [ ] `npm run check:i18n` reports nothing missing, and `npm test` passes
- [ ] Every test above passes

**Do not open the site to customers yet at this point.** Without the backend, their orders do not reach you. The backend steps are in the [README](README.md#roadmap).
