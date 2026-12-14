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
| Admin login | `admin/login.html` |
| Admin creations | `admin/creations.html` |
| Admin reservations | `admin/reservations.html` |

## Run locally with MAMP

1. Open **MAMP → Settings → Server** and set the document root to this project folder.
2. Start the MAMP servers. The default web server port is `8888`.
3. Open `http://localhost:8888/` in your browser.
4. The admin login page is at `http://localhost:8888/admin/login.html`.

This project is front-end only, so MySQL is not required. You can also use VS Code Live Server instead. Serve the project through a local web server rather than opening the HTML files with `file://`.

## Edit the TypeScript

Requires [Node.js](https://nodejs.org/). Run `npm install` once, then:

| Command | Use |
|---|---|
| `npm run build` | Type-check and compile `ts/` into `js/` |
| `npm run watch` | Recompile on every save |
| `npm run typecheck` | Type-check only |

Edit files in `ts/`, never in `js/`: the build overwrites them. `js/` is committed so the site can be served without a build, so run `npm run build` before committing.

## Project structure

```text
├── index.html, creations.html, ...   # public pages
├── admin/                            # owner interface pages
├── assets/
│   ├── fonts/                        # optional self-hosted web fonts
│   ├── icons/                        # SVG icons and logo
│   ├── images/                       # pastry photos
│   └── patterns/                     # optional decorative patterns
├── css/
│   ├── base/                         # reset, variables, typography
│   ├── components/                   # shared component styles
│   ├── pages/                        # page-specific styles
│   └── responsive.css                # responsive adjustments
├── js/                               # compiled output, do not edit
├── ts/
│   ├── components/                   # shared UI components
│   ├── pages/                        # page behavior
│   ├── services/                     # data, auth, and config services
│   ├── templates/                    # rendered UI templates
│   ├── types/                        # shared data and window.* types
│   └── utils/                        # storage, validation, formatting
├── data/                             # optional JSON configuration/data
├── package.json                      # build scripts
└── tsconfig.json                     # TypeScript settings
```

## Design system

| Token | Value | Use |
|---|---|---|
| White | `#FFFFFF` | Cards and surfaces |
| Canvas | `#F9F9F7` | Main page background |
| Cream | `#F5EFE6` | Alternate sections and footer |
| Linen | `#EADFCF` | Soft surfaces |
| Beige | `#D9C7AE` | Borders and buttons |
| Taupe | `#A89479` | Secondary text |
| Ink | `#2B2B2B` | Main text |
| Gold | `#C9A96E` | Fine accents and dividers |
| Dusty rose | `#E0B4B4` | Small details and hover states |
| Rosewood | `#9B5A63` | Highlights |

Fonts are currently loaded from Google Fonts: Cormorant Garamond for headings and intro lines, Montserrat for labels and navigation, Nunito for body text, Noto Serif KR for Korean text, and Gaegu for handwritten accents. The `assets/fonts/` folder can remain empty unless the fonts need to be self-hosted.

## Home page motion

The home page is built like a cake: a centred hero with floating pastries, then a cake that assembles while you scroll, then sections that gently settle in. A piping bag follows the visitor down the page and pipes a line of crème chantilly. There is no animation library.

| Part | Where |
|---|---|
| Pastry drawings and cake | Inline SVG in `index.html`, coloured only with the design tokens |
| Styles and entrance animations | `css/pages/home.css` |
| Scroll, petals, mouse movement, and the piping bag | `ts/pages/home-motion.ts` |

- Each cake `.piece` moves between its `data-from` and `data-to` (0 is when the section comes into view, 1 its end). The length of the scene is the height of `.making.is-live`. The cake is made once per visit to the page: scrolling back up never takes it apart.
- Add `data-reveal` to an element, or `data-reveal-group` to a list, to make it appear on scroll.
- With reduced motion or without JavaScript, the page shows the finished cake and all the text. Keep it that way when adding effects.

## Data and prototype limitations

There is no backend. Everything is stored in the visitor's own browser, so:

- **Creations** published in the admin are visible only in that same browser. Every other visitor sees an empty gallery and no creations on the home page.
- **The daily limit** only counts reservations made in the same browser. The backend must count them for everyone.
- **Reservations** and **contact messages** never reach the business. Contact messages have no admin page either.
- **Photos** are resized and stored as text in `localStorage`, which typically holds about 5 MB per site.
- **The admin login is a demo.** Any valid email and any non-empty password are accepted. Do not use it to protect real data.
- **Demo reservations** are added automatically when the admin reservations list is empty.

| Data | Storage key |
|---|---|
| Creations | `sodam:creations` |
| Reservations | `sodam:reservations` |
| Reservation in progress | `sodam:reservation-draft` |
| Contact messages | `sodam:messages` |
| Business settings | `sodam:config` |
| Admin session, last reservation | `sodam:admin-session`, `sodam:last-reservation` (`sessionStorage`) |

### Reservation rules

| Setting | Default | Effect |
|---|---|---|
| `dailyLimit` | 3 | Orders per day, cancelled ones not counted. Full days close in the calendar. |
| `customCakeNoticeDays` | 5 | Notice for the custom cakes category |
| `noticeHours` | 48 | Notice for everything else. "48h" is also written in the page text. |
| `depositPercent` | 30 | Shown to the customer, and asked for after the owner confirms. No payment is taken on the site. |

The owner edits the first, second and fourth at the bottom of the admin reservations page. The defaults need the client's approval.

An order goes through `new` → `confirmed` → `deposit-paid` → `ready` → `completed`, or `cancelled`. The admin moves it one step at a time, and `thank-you.html?ref=…` shows the customer where it is.

For the backend: `isFull()` in `ts/services/reservations-service.ts` and the checks in `ts/utils/reservation-draft.ts` run in the browser only. Repeat the daily limit and notice checks on the server when a reservation is created.

### Categories

The category list lives in `ts/utils/constant.ts`, with its type in `ts/types/models.d.ts`. The gallery filters and the owner's form are built from it, so add, rename, or remove a category there only. Do not remove a category that saved creations still use.

Éclairs & choux, macarons, and cookies & brownies are reserved in boxes of 6, 12, or 24 (`categoriesByPiece`). Everything else uses small, medium, and large. The box sizes are set in `ts/pages/reserve-pastry.ts` and need the client's approval.

### Business settings

Defaults are in `ts/services/config-service.ts`. Saved browser settings override them, and an optional `data/config.json` overrides both. That file does not exist yet. Example:

```json
{
  "phone": "+213 555 000 000",
  "whatsappNumber": "213555000000",
  "email": "hello@sodam.example",
  "hours": ["Sunday–Thursday · 10:00–18:00"]
}
```

Only the contact and thank-you pages read these values. Without `whatsappNumber`, the thank-you WhatsApp button opens with no recipient. `address` is not used yet.

## Roadmap

### Required before launch

- [ ] Backend: shared database, image storage, and real admin authentication.
- [ ] Notify the owner of each reservation and contact message, and add an admin inbox for messages.
- [ ] Replace the placeholder phone, WhatsApp number, email and hours, and remove the visible "Placeholder — replace." text.
- [ ] Remove the demo reservations from `admin/reservations.html` and `ts/pages/admin-reservations.ts`.
- [ ] Add the photos missing from `assets/images/`: `dome-cake.jpg`, `fruit-cake-2.jpg`, `fruit-cake-3.jpg`.
- [ ] Add a privacy page: the forms collect names, phone numbers, addresses and allergies.
- [ ] Confirm the wording of the confirmation page with the client.

### Front-end improvements

- [ ] French and Arabic versions, if the client wants them. Arabic needs right-to-left layout.
- [ ] Sharing and search: Open Graph image and tags, canonical URLs, `sitemap.xml`, `robots.txt`, local business structured data.
- [ ] A 404 page and a message for visitors without JavaScript.
- [ ] A "skip to content" link, and a check with a screen reader and keyboard only.
- [ ] Smaller photos: the five JPGs are 1600×1200 and 545–731 KB each. Use WebP or AVIF in several sizes.
- [ ] PNG favicon and Apple touch icon.
- [ ] Prices or "from" prices, FAQ, delivery areas and customer reviews, once the client supplies them.
- [ ] Let the owner choose the signature creations. They are currently just the three newest.
- [ ] Size options per pastry. A dessert box currently has the same sizes as a cake.
- [ ] Automated tests for the reservation flow, plus a type-check on every push.
- [ ] Optionally self-host the Google Fonts in `assets/fonts/`.

## Credits

Design: Sodam Pastry UI kit and layouts (Figma).

Instagram: [@sodam_pastry](https://www.instagram.com/sodam_pastry)
