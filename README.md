# Sodam Pastry (소담)

*A Quiet Abundance of Joy*

A responsive front-end website for Sodam Pastry, a home-based pastry kitchen in Algiers, Algeria. The visual style uses warm neutrals, polaroid-style product photos, gingham details, and handwritten accents inspired by Korean cafés.

Built with plain HTML, CSS, and TypeScript. The TypeScript in `ts/` compiles to the `js/` files the pages load. There is no production backend yet.

## Pages

| Page | File |
|---|---|
| Home | `index.html` |
| Creations gallery | `creations.html` |
| Creation details | `creation-detail.html` |
| Reservation: pastry | `reserve-pastry.html` |
| Reservation: details | `reserve-details.html` |
| Reservation: contact | `reserve-contact.html` |
| Reservation: review | `reserve-review.html` |
| Reservation confirmation | `thank-you.html` |
| Contact | `contact.html` |
| How to order | `how-to-order.html` |
| Custom request | `custom-request.html` |
| Track my order | `track-order.html` |
| Questions | `questions.html` |
| Delivery & exchanges | `delivery.html` |
| Care guide | `care-guide.html` |
| About | `about.html` |
| Privacy | `privacy.html` |
| Page not found | `404.html` |
| Admin login | `admin/login.html` |
| Admin creations | `admin/creations.html` |
| Admin reservations | `admin/reservations.html` |

## Run locally with MAMP

1. Open **MAMP → Settings → Server** and set the document root to this project folder.
2. Start the MAMP servers. The default web server port is `8888`.
3. Open `http://localhost:8888/` in your browser.
4. The admin login page is at `http://localhost:8888/admin/login.html`.

This project is front-end only, so MySQL is not required. You can also use VS Code Live Server instead. Serve the project through a local web server rather than opening the HTML files with `file://`.

`.htaccess` tells Apache (MAMP and many hosts) to show `404.html` for a wrong address. Other servers need their own setting. `404.html` expects the site at the root of its domain: if it moves into a folder, change `<base href="/">` and the path in `.htaccess`.

## Edit the TypeScript

Requires [Node.js](https://nodejs.org/). Run `npm install` once, then:

| Command | Use |
|---|---|
| `npm run build` | Type-check and compile `ts/` into `js/` |
| `npm run watch` | Recompile on every save |
| `npm run typecheck` | Type-check only |
| `npm run check:i18n` | Build, then list every text without a French or Arabic translation |

Edit files in `ts/`, never in `js/`: the build overwrites them. `js/` is committed so the site can be served without a build, so run `npm run build` before committing.

## Project structure

```text
├── index.html, creations.html, ...   # public pages
├── admin/                            # owner interface pages
├── assets/
│   ├── fonts/                        # optional self-hosted web fonts
│   ├── icons/                        # SVG icons and logo
│   ├── images/                       # pastry photos: .webp on the pages, .jpg originals
│   └── patterns/                     # optional decorative patterns
├── css/
│   ├── base/                         # reset, variables, typography
│   ├── components/                   # shared component styles
│   ├── pages/                        # page-specific styles
│   ├── languages.css                 # Arabic fonts and right-to-left details
│   └── responsive.css                # responsive adjustments
├── js/                               # compiled output, do not edit
├── ts/
│   ├── components/                   # shared UI components
│   ├── i18n/                         # language choice, French and Arabic texts
│   ├── pages/                        # page behavior
│   ├── services/                     # data, auth, and config services
│   ├── templates/                    # rendered UI templates
│   ├── types/                        # shared data and window.* types
│   └── utils/                        # storage, validation, formatting
├── data/                             # empty, not used yet
├── tools/                            # translation checker
├── package.json                      # build scripts
└── tsconfig.json                     # TypeScript settings
```

### Scripts on each page

`js/i18n/i18n.js` is in the `<head>`. At the end of the body, every page loads `constant`, `storage`, `config-service` and `main`, with `preferences` first on the public pages. Then come only the scripts that page needs, with its own `js/pages/…` file last. When a page script starts using another `window.*` object, add the `<script>` tag that creates it, before the page script. TypeScript cannot notice a missing tag.

### Photos

The pages use 1200 px WebP files of about 30 KB. Make one from a new photo with [cwebp](https://developers.google.com/speed/webp/docs/cwebp):

```bash
cwebp -q 80 -resize 1200 0 photo.jpg -o assets/images/photo.webp
```

`logo.webp`, `favicon.png` and `apple-touch-icon.png` in `assets/icons/` are made from `sodam_logo.svg`. Make them again if the logo changes.

## Design system

| Token | Value | Use |
|---|---|---|
| White | `#FFFFFF` | Cards and surfaces |
| Canvas | `#F9F9F7` | Main page background |
| Cream | `#F5EFE6` | Alternate sections and notices |
| Linen | `#EADFCF` | Soft surfaces |
| Beige | `#D9C7AE` | Stronger borders |
| Taupe | `#A89479` | Placeholders and decoration |
| Ink | `#2B2B2B` | Main text |
| Gold | `#C9A96E` | Fine accents and dividers |
| Dusty rose | `#E0B4B4` | Small details and hover states |
| Rosewood | `#9B5A63` | Highlights |

The gradients (`--gradient-*` and `--color-blush*` in `css/base/variables.css`) are mixes of these colours only.

Small text needs a contrast of 4.5 with what is behind it. Use `--color-text-label` instead of taupe, and `--color-text-accent-strong` instead of rosewood on linen or blush.

Fonts are currently loaded from Google Fonts: Cormorant Garamond for headings and intro lines, Montserrat for labels and navigation, Nunito for body text, Noto Serif KR for Korean text, and Gaegu for handwritten accents. `ts/i18n/i18n.ts` adds Patrick Hand for French handwriting, and Amiri, Tajawal and Aref Ruqaa for Arabic. The `assets/fonts/` folder can remain empty unless the fonts need to be self-hosted.

## Languages

English, French and Arabic. The visitor's choice is saved in the browser; the first visit follows the browser's language. `?lang=fr` in an address also works. The owner pages stay in English (`data-fixed-language`).

- Write the **English** text in the HTML, or in `t('…')` in a script. That text is the key in `ts/i18n/fr.ts` and `ts/i18n/ar.ts`.
- After changing a text, run `npm run check:i18n` and fill in what it lists.
- `translate="no"` keeps a text as it is.
- Only the dictionary of the chosen language is downloaded. English needs none.
- Changing the language reloads the page. What the visitor typed in `<main>` is kept, except chosen files.
- Creations and names typed by the owner are shown as written, in every language.
- Arabic is right to left. Use `margin-inline-start`, `text-align: end` and similar in CSS, not left and right.

## Pausing the animations

The button in the footer of every public page sets `data-motion="paused"` on `<html>` and is remembered. `css/base/reset.css` then stops all animations, and the home page shows its still version.

## Home page motion

The home page is built like a cake: a centred hero with floating pastries, then a cake with a flickering candle, then sections that gently settle in. A small piping bag draws a thin line of crème chantilly through the page: down the margins, gently across between two sections, and into a cupcake at the end. There is no animation library.

| Part | Where |
|---|---|
| Pastry drawings and cake | Inline SVG in `index.html`, coloured only with the design tokens |
| Styles and entrance animations | `css/pages/home.css` |
| Scroll, petals, mouse movement, and the line of chantilly | `ts/pages/home-motion.ts` |

- The cake is a still drawing. Only its flame, a slight sway and a few points of sugar beside it move (`.flame`, `.making__sway` and `.making__points`).
- The line follows the scroll both ways: scrolling back up takes the cream back with the bag.
- Add `data-reveal` to an element, or `data-reveal-group` to a list, to make it appear on scroll.
- The line is laid from the sections that are visible, so a new `<section>` with a `.container` inside `<main>` is included by itself.
- With reduced motion or without JavaScript, the page shows the finished cake and all the text. Keep it that way when adding effects.

## Data and prototype limitations

There is no backend. Everything is stored in the visitor's own browser, so:

- **Creations** published in the admin are visible only in that same browser. Every other visitor sees an empty gallery and no creations on the home page.
- **The daily limit** only counts reservations made in the same browser. The backend must count them for everyone.
- **Reservations** and **contact messages** never reach the business. Contact messages have no admin page either.
- **Order tracking** (`track-order.html`) only finds orders sent from the same browser. The page says so. With the backend, look up the reference and phone number on the server and limit the number of tries.
- **Photos** are resized and stored as text in `localStorage`, which typically holds about 5 MB per site.
- **Inspiration photos** are limited to 5 per reservation (`maxPhotos` in `ts/pages/reserve-details.ts`).
- **The privacy page** describes this browser storage. Update it when the backend receives the reservations.
- **The admin login is a demo.** Any valid email and any non-empty password are accepted. Do not use it to protect real data.
- **Demo reservations** are added automatically when the admin reservations list is empty.

| Data | Storage key |
|---|---|
| Creations | `sodam:creations` |
| Reservations | `sodam:reservations` |
| Reservation in progress | `sodam:reservation-draft` |
| Contact messages | `sodam:messages` |
| Reservation rules | `sodam:config` |
| Language, animations paused | `sodam:language`, `sodam:motion` |
| Admin session, last reservation | `sodam:admin-session`, `sodam:last-reservation` (`sessionStorage`) |
| Form fields during a language change | `sodam:fields` (`sessionStorage`, removed at once) |

### Reservation rules

| Setting | Default | Effect |
|---|---|---|
| `dailyLimit` | 3 | Orders per day, cancelled ones not counted. Full days close in the calendar. |
| `customCakeNoticeDays` | 5 | Notice for the custom cakes category |
| `noticeHours` | 48 | Notice for everything else. "48h" is also written in the page text. |
| `depositPercent` | 30 | Shown to the customer, and asked for after the owner confirms. No payment is taken on the site. |

The owner edits the first, second and fourth at the bottom of the admin reservations page. The defaults need the client's approval.

An order goes through `new` → `confirmed` → `deposit-paid` → `ready` → `completed`, or `cancelled`. The admin moves it one step at a time, and `thank-you.html?ref=…` shows the customer where it is.

The reservation in progress is also saved when the visitor leaves the details or contact step, so "Back" loses nothing. `firstIncompletePage()` checks it again before the review.

For the backend: `fullDays()` in `ts/services/reservations-service.ts` and the checks in `ts/utils/reservation-draft.ts` run in the browser only. Repeat the daily limit and notice checks on the server when a reservation is created.

### Categories

The category list lives in `ts/utils/constant.ts`, with its type in `ts/types/models.d.ts`. The gallery filters and the owner's form are built from it, so add, rename, or remove a category there only. Do not remove a category that saved creations still use.

Éclairs & choux, macarons, and cookies & brownies are reserved in boxes of 6, 12, or 24 (`categoriesByPiece`). Everything else uses small, medium, and large. The box sizes are set in `ts/pages/reserve-pastry.ts` and need the client's approval.

### Business settings

The phone, WhatsApp number, email and hours are in `ts/services/config-service.ts`. Change them there and run `npm run build`. The rules saved in the admin replace the three defaults, in that browser only.

- The footer shows the phone number once it is no longer the placeholder.
- The confirmation page shows "Message on WhatsApp" once `whatsappNumber` is filled in, for example `'213555123456'`.
- New opening hours need a translation: `npm run check:i18n` lists them.
- `businessName` and `address` are not used yet.

## Roadmap

### 1. Finish the content (needs the client)

- [ ] Real phone, WhatsApp number, email and hours in `config-service.ts`. Then remove the visible "Placeholder — replace." from `contact.html`.
- [ ] Approve the rules: 3 orders a day, 5 days for custom cakes, 30% deposit, boxes of 6, 12 and 24.
- [ ] Confirm which categories are really made, and the sizes of each pastry. A dessert box currently has the same sizes as a cake.
- [ ] Approve the privacy page, and have it checked against Algerian data protection law.
- [ ] Approve the draft texts of the delivery, care guide, questions, about, how-to-order and confirmation pages, and the claims in "Everything is made by hand" (no frozen cakes, fruit prepared the same day).
- [ ] More real photos: the five current ones are used several times.
- [ ] Prices or "from" prices, delivery areas and customer reviews.
- [ ] Have the French and Arabic texts read by someone fluent.

### 2. Finish the public pages

- [ ] A "skip to content" link.
- [ ] Let the owner choose the signature creations. They are currently just the three newest.

### 3. Get found and shared

- [ ] Open Graph image and tags, so links look good on Instagram and WhatsApp.
- [ ] Canonical and `hreflang` links, `sitemap.xml`, `robots.txt`, local business structured data.

### 4. Test before the backend

- [ ] Safari, a real iPhone and a real Android phone, and a screen reader. So far only Chrome on a Mac has been tested.
- [ ] Automated tests of the reservation flow in this repository, plus `npm run check:i18n` on every push.
- [ ] Optionally self-host the Google Fonts in `assets/fonts/`.

### 5. Backend and owner studio

- [ ] Shared database, image storage, and real admin authentication.
- [ ] Daily limit, notice and order tracking checked on the server.
- [ ] Notify the owner of each reservation and contact message, and add an admin inbox for messages.
- [ ] Remove the demo reservations from `admin/reservations.html` and `ts/pages/admin-reservations.ts`.
- [ ] Shared templates for the header and footer, which are now copied into every page.

## Credits

Design: Sodam Pastry UI kit and layouts (Figma).

Instagram: [@sodam_pastry](https://www.instagram.com/sodam_pastry)
