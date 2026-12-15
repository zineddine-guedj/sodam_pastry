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
| Admin overview (dashboard) | `admin/index.html` |
| Admin reservations | `admin/reservations.html` |
| Admin creations | `admin/creations.html` |
| Admin messages | `admin/messages.html` |
| Admin reservation rules | `admin/rules.html` |

## Run locally with MAMP

1. Open **MAMP → Settings → Server** and set the document root to this project folder.
2. Start the MAMP servers. The default web server port is `8888`.
3. Open `http://localhost:8888/` in your browser.
4. The owner studio is at `http://localhost:8888/admin/`. It asks to sign in first, then opens the page that was asked for.

This project is front-end only, so MySQL is not required. You can also use VS Code Live Server instead. Serve the project through a local web server rather than opening the HTML files with `file://`.

`.htaccess` tells Apache (MAMP and many hosts) to show `404.html` for a wrong address. Other servers need their own setting. `404.html` expects the site at the root of its domain: if it moves into a folder, change its links and the path in `.htaccess`.

## Edit the TypeScript

Requires [Node.js](https://nodejs.org/). Run `npm install` once, then:

| Command | Use |
|---|---|
| `npm run build` | Type-check and compile `ts/` into `js/`, then copy `partials/` into the pages and join each page's styles into one file |
| `npm run build:pages` | Only copy `partials/` into the pages and remake the style files |
| `npm run check:pages` | List the pages and style files that are out of date, without changing them |
| `npm run watch` | Recompile the TypeScript, the pages and the style files on every save |
| `npm run typecheck` | Type-check only |
| `npm run check:i18n` | Build, then list every text without a French or Arabic translation |
| `npm test` | Build, then try the site in Chrome and Safari's engine, at computer and phone sizes |
| `npm run serve` | Open the site at `http://localhost:8790/` without MAMP, with files compressed like on the real host |

Edit files in `ts/`, never in `js/`: the build overwrites them. `js/` is committed so the site can be served without a build, so run `npm run build` before committing.

The same goes for styles: pages load `css/bundles/<page>.css`, made by the build from the files in `css/`. With Live Server or MAMP, keep `npm run watch` running while you change a style, or run `npm run build` after, or the page keeps the old one.

### Tests

`npm test` uses [Playwright](https://playwright.dev/). Run `npx playwright install chromium webkit` once to download its browsers. `tests/accessibility.spec.ts` runs [axe-core](https://github.com/dequelabs/axe-core) on every page in the three languages and on the owner studio, at computer and phone sizes, and fails on any problem it finds: missing names and labels, wrong roles, low contrast. It also checks the open phone menu, forms sent empty, a chosen day in the calendar and the studio's dialogs, and that a field reached with the keyboard is never hidden under the sticky header (`ts/main.ts` scrolls it into view, because Safari ignores `scroll-padding-top` when a script moves the focus). It cannot judge everything: a person with VoiceOver still checks the site before launch. The other tests in `tests/` cover the reservation steps, custom cakes, tracking, the signature creations, the owner's overview, reservations, messages and rules, and every page in the three languages. Run them before committing. With the backend, replace the data they put in `localStorage`.

## Project structure

```text
├── index.html, creations.html, ...   # public pages
├── admin/                            # owner interface pages
├── assets/
│   ├── fonts/                        # the web fonts, kept on the site
│   ├── icons/                        # SVG icons and logo
│   ├── images/                       # pastry photos: .webp on the pages, .jpg originals
│   └── patterns/                     # optional decorative patterns
├── css/
│   ├── base/                         # reset, variables, typography
│   ├── bundles/                      # one style file per page, made by the build, do not edit
│   ├── fonts/                        # @font-face rules: every page, French, Arabic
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
├── partials/                         # header, footer and menus shared by the pages
├── tests/                            # browser tests
├── tools/                            # page builder, translation checker, small web server
├── CHECKLIST.md                      # what is left to finish the public pages
├── package.json                      # build scripts
├── playwright.config.ts              # browsers used by the tests
└── tsconfig.json                     # TypeScript settings
```

### Shared blocks: `partials/`

The icons, fonts and translation script in each `<head>`, the site header and menu, the footer, the reserve bar on phones and the owner studio menu are written once, in `partials/`. In the pages they sit between two comments, and `npm run build` copies them in:

```html
<!-- include site-header current="creations.html" -->
…copied from partials/site-header.html…
<!-- /include site-header -->
```

Change them in `partials/`, never in a page: the next build would put the partial back, and `npm test` fails while a page differs. In a partial, `{root}` becomes the way back to the site folder (nothing, `../` in `admin/`, `/` for `404.html` with `root="/"`) and `{current:contact.html}` marks the link of the page being shown. A page is its own current page unless it names another one, as `creation-detail.html` and the reservation steps do. A new page gets the comments, then `npm run build:pages` fills them.

### One style file per page

Each page lists the style files it needs, in order, in a comment in its `<head>`. The build joins them into one file in `css/bundles/` (`admin-index.css` for `admin/index.html`), points the `url()`s at the right place, and puts a short fingerprint in the link so browsers load the new file after a change:

```html
<!-- styles
  css/base/variables.css
  css/pages/home.css
-->
<link rel="stylesheet" href="css/bundles/index.css?v=d38ad2ed">
<!-- /styles -->
```

To give a page another style file, add it to that list and run `npm run build:pages`. One file instead of ten or more lets the page show sooner. `css/fonts/fonts.css` stays apart, in `partials/head.html`, and the French and Arabic font files are still added only for those languages.

### Scripts on each page

`js/i18n/i18n.js` is in the `<head>`. At the end of the body, every page loads `constant`, `storage`, `config-service` and `main`, with `preferences` first on the public pages. Then come only the scripts that page needs, with its own `js/pages/…` file last. When a page script starts using another `window.*` object, add the `<script>` tag that creates it, before the page script. TypeScript cannot notice a missing tag.

### Owner studio

The admin pages share one frame: a side menu (a menu button on phones) with counters for new reservations and unread messages, kept up to date by `ts/components/admin-navbar.ts`. Its styles and the dashboard pieces (panels, number cards, small lists) are in `css/components/admin-shell.css`. The menu is in `partials/studio-side.html`: a new admin page needs its `<li>` there, then `npm run build:pages`.

- **Keep a copy** (on the overview): downloads one `.json` file with the reservations, creations, messages and rules, and says when the last copy was made. "Restore a copy" checks the file, says what it holds and what it replaces, and asks before changing anything. A file too large for the browser changes nothing.
- **Overview**: the numbers that need the owner, the next two weeks or the whole month against the daily limit (in the two weeks a day opens its reservations, in the month its day sheet), requests waiting for a reply, the orders coming up (with a link to today's day sheet), the latest messages, the rules and the collection.
- **Day sheet** (`day.html?date=…`): every order of one day by time window, what to make in all, the money to collect, and boxes to tick. "Print the sheet" gives a black and white page without the menu. The reservations list links to it when one day is chosen.
- **Reservations**: search, status filters, and `?status=`, `?date=` and `?id=` in the address, so the overview can open one day or one request. Each reservation keeps a quote, the deposit received and private notes, saved when a field is left; the customer never sees them. "Export to a spreadsheet" downloads the reservations shown as a CSV file, with a UTF-8 mark for Excel and formulas kept as text. On phones and tablets, WhatsApp and the next step stay at the bottom of the screen. When there are reservations and no copy from the last 14 days, the page reminds the owner to download one. A cancelled or completed reservation can be deleted, and the "Cancelled" filter offers to delete them all, each time after a confirmation. Open ones must be cancelled first.
- **Messages**: notes from the contact page, marked read when opened, answered by email.
- **Reservation rules**: everything in "Reservation rules" below, with a preview of what customers see.
- **Creations** and **Reservation rules** ask before a page with unsaved changes is left.

### Photos

The pages use 1200 px WebP files of about 30 KB. Make one from a new photo with [cwebp](https://developers.google.com/speed/webp/docs/cwebp):

```bash
cwebp -q 80 -resize 1200 0 photo.jpg -o assets/images/photo.webp
```

`logo.webp` in `assets/icons/` is made from `sodam_logo.svg`. The tab icon lives in `assets/icons/favicon/`: `favicon.svg` for browsers that take SVG, and `favicon-32.png` and `favicon-16.png` for the others. `apple-touch-icon.png` (180 px, the iPhone home screen) is the same blossom on a full square, because phones round the corners themselves. Android reads `site.webmanifest`: `icon-192.png` and `icon-512.png` are the same drawing, and `icon-maskable-512.png` keeps it inside the middle 80%, the part Android never crops into a circle or squircle. After changing an icon, raise `?v=2` in `partials/head.html` and run `npm run build`, so browsers load the new one.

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

The fonts are kept on the site, in `assets/fonts/`, and described in `css/fonts/fonts.css`: Cormorant Garamond for headings and intro lines, Montserrat for labels and navigation, Nunito for body text, Noto Serif KR for Korean text, and Gaegu for handwritten accents. `ts/i18n/i18n.ts` adds `css/fonts/fr.css` (Patrick Hand for French handwriting) or `css/fonts/ar.css` (Amiri, Tajawal and Aref Ruqaa) for those languages only. Only the Latin, Latin Extended and Arabic letters are kept, and the Korean font holds just the two letters 소담: a new Korean word needs a new file from Google Fonts (`&text=` in the address). All are under the SIL Open Font License.

## Languages

English, French and Arabic. The visitor's choice is saved in the browser; the first visit follows the browser's language. `?lang=fr` in an address also works. The owner pages stay in English (`data-fixed-language`).

- Write the **English** text in the HTML, or in `t('…')` in a script. That text is the key in `ts/i18n/fr.ts` and `ts/i18n/ar.ts`.
- After changing a text, run `npm run check:i18n` and fill in what it lists.
- A text with a `{count}` can have one form per plural category: `'{count} days|two': 'يومين'`. `t()` picks it with `Intl.PluralRules`, and the plain key is the fallback. Arabic uses `one`, `two`, `few` (3 to 10), `many` (11 to 99) and `other`; French `one` and `other`.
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
- **Reservations** and **contact messages** never reach the business. The owner sees them only when they were sent from the owner's own browser.
- **Order tracking** (`track-order.html`) only finds orders sent from the same browser. The page says so. With the backend, look up the reference and phone number on the server and limit the number of tries.
- **Photos** are resized and stored as text in `localStorage`, which typically holds about 5 MB per site.
- **Inspiration photos** are limited to 5 per reservation (`maxPhotos` in `ts/pages/reserve-details.ts`).
- **The privacy page** describes this browser storage. Update it when the backend receives the reservations.
- **The admin login is a demo.** Any valid email and any non-empty password are accepted. Do not use it to protect real data.
- **Demo reservations** are added once, on the first visit to the admin reservations page when the list is empty (`sodam:demo-added` remembers it), so they do not come back after a delete.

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
| `noticeHours` | 48 | Notice for everything else, from 12 to 168 hours. |
| `depositPercent` | 30 | Shown to the customer, and asked for after the owner confirms. No payment is taken on the site. |
| `timeSlots` | all three | The time windows offered: 10:00–12:00, 14:00–16:00, 16:00–18:00 (`timeSlots` in `ts/utils/constant.ts`). |
| `closedWeekdays` | none | Days of the week without orders, as `Date.getDay()`: 0 is Sunday. |
| `closedDates` | none | Holidays and other closed periods: `{ from, to, note }`. |

The owner edits all of them in `admin/rules.html`. The texts that name the notice carry a `data-notice` sentence, such as `data-notice="Orders require {notice} notice"`: `main.ts` fills `{notice}` (48h), `{hours}` (48 hours) and `{custom}` (5 days) from the rules. The English text written in the element is the one for 48 hours. Each `data-notice` sentence needs its French and Arabic translation; `npm run check:i18n` finds them. Closed days and the time windows also apply to the customer calendar in `reserve-details.html`. `SodamConfig.setRules()` checks the values and `closedReason()` says why a day is closed. The defaults need the client's approval.

An order goes through `new` → `confirmed` → `deposit-paid` → `ready` → `completed`, or `cancelled`. The admin moves it one step at a time, and `thank-you.html?ref=…` shows the customer where it is. That page also downloads a calendar file (`.ics`) for the order day and time window, written in UTC because Algiers stays on UTC+1 all year, and copies the reference.

The reservation in progress is also saved when the visitor leaves the details or contact step, so "Back" loses nothing. `firstIncompletePage()` checks it again before the review.

For the backend: `fullDays()` in `ts/services/reservations-service.ts` and the checks in `ts/utils/reservation-draft.ts` run in the browser only. Repeat the daily limit, notice, closed days and time window checks on the server when a reservation is created.

### Categories

The category list lives in `ts/utils/constant.ts`, with its type in `ts/types/models.d.ts`. The gallery filters and the owner's form are built from it, so add, rename, or remove a category there only. Do not remove a category that saved creations still use.

Éclairs & choux, macarons, and cookies & brownies are reserved in boxes of 6, 12, or 24 (`categoriesByPiece`). Everything else uses small, medium, and large. The box sizes are set in `ts/pages/reserve-pastry.ts` and need the client's approval.

### Signature creations

"Our signatures" on the home page shows up to three creations chosen by the owner with ☆ in the admin collection. While none is chosen, it shows the three newest.

### Sample creations

Three creations with the client's Instagram photos and captions (a fig cream cake, a flower dome cake and an individual fig pavlova) are added once in each browser, after the creations already there, by `ts/services/creations-service.ts`. Their texts are translated; what the owner writes is shown as written. The owner can change or delete them, and they don't come back, nor on top of a restored copy. After a change to their texts, raise `SAMPLES_VERSION` and add the old texts to `earlier`: samples the owner hasn't changed then get the new ones. With the backend, they become ordinary creations in the database.

### Business settings

The phone, WhatsApp number, email and hours are in `ts/services/config-service.ts`. Change them there and run `npm run build`. The rules saved in the admin replace the defaults, in that browser only.

- The footer shows the phone number once it is no longer the placeholder.
- The confirmation page shows "Message on WhatsApp" once `whatsappNumber` is filled in, for example `'213555123456'`.
- New opening hours need a translation: `npm run check:i18n` lists them.
- `businessName` and `address` are not used yet.

## Roadmap

The public pages come first: everything left to do is in [CHECKLIST.md](CHECKLIST.md). The backend follows.

### Backend and owner studio

- [ ] Shared database, image storage, and real admin authentication.
- [ ] Daily limit, notice and order tracking checked on the server.
- [ ] Notify the owner of each reservation and contact message.
- [ ] Remove the demo reservations from `admin/reservations.html` and `ts/pages/admin-reservations.ts`.
- [ ] Update the privacy page: reservations will no longer stay in the visitor's browser.

## Credits

Design: Sodam Pastry UI kit and layouts (Figma).

Instagram: [@sodam_pastry](https://www.instagram.com/sodam_pastry)
