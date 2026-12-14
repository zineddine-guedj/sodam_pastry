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

Fonts are currently loaded from Google Fonts: Cormorant Garamond for headings, Montserrat for labels and navigation, Inter for body text, Noto Serif KR for Korean text, and Gaegu for handwritten accents. The `assets/fonts/` folder can remain empty unless the fonts need to be self-hosted.

## Data and prototype limitations

The admin interface and reservation flow currently use browser `localStorage`. Creation and reservation data stay in the current browser profile; they are not shared with the business or with customers on other devices. Uploaded photos are resized in the browser before being stored.

The admin login is a demo gate, not real authentication: any valid email and non-empty password can pass. Do not use it to protect real customer or business data. A production site needs server-side authentication and shared database/file storage.

The configuration service can load `data/config.json` if one is added, then falls back to built-in defaults and browser storage. No `data/config.json` is currently included, so the default contact details are placeholders.

## Before client handoff / launch

- [ ] Replace the default phone, WhatsApp number, email, address, and hours with client-approved details.
- [ ] Add the missing photos referenced by the pages: `dome-cake.jpg`, `fruit-cake-2.jpg`, and `fruit-cake-3.jpg` under `assets/images/`.
- [ ] Confirm the reservation confirmation wording and how the business will receive each request.
- [ ] Review all pages at mobile, tablet, and desktop widths, including keyboard navigation and form error states.
- [ ] Confirm whether the client wants French and Arabic. Arabic requires right-to-left layout support.
- [ ] Add server-side authentication, database storage, and image storage before using the admin interface in production.
- [ ] Optionally self-host the Google Fonts in `assets/fonts/` if offline font loading is required.

## Credits

Design: Sodam Pastry UI kit and layouts (Figma).

Instagram: [@sodam_pastry](https://www.instagram.com/sodam_pastry)
