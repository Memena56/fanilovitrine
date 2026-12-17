# Fanilon'I Madagasikara: Website Technical Documentation

**Website:** https://fanilonimadagasikara.mg
**Author:** All the code and the website were designed, coded and created by **Nomenjanahary Niriniaina Florencia**.
**Last updated:** 17 December 2026

---

## Contents

1. [Overview](#1-overview)
2. [Technologies used](#2-technologies-used)
3. [Architecture](#3-architecture)
4. [Frontend (website)](#4-frontend-website)
5. [Backend (API)](#5-backend-api)
6. [Database](#6-database)
7. [Admin area](#7-admin-area)
8. [Maps](#8-maps)
9. [Fallback content (when the API is down)](#9-fallback-content-when-the-api-is-down)
10. [Security](#10-security)
11. [Deployment](#11-deployment)
12. [Working on the project locally](#12-working-on-the-project-locally)
13. [Troubleshooting](#13-troubleshooting)
14. [What to do next](#14-what-to-do-next)
15. [Change history](#15-change-history)

---

## 1. Overview

The site presents Fanilon'I Madagasikara, the Catholic Guide association for girls in Madagascar. It covers:
- who the association is;
- its history, leaders and spiritual heritage;
- its dioceses, shown on an interactive map;
- its activities (Lahasa);
- its news (Vaovao);
- its shop (My Fanilo Shop);
- a confidential reporting form (Ivotoeran'ny Maherifo), where people can write or record their report;
- videos from the association's YouTube channel, on the home page.

Almost all content is stored in a database. Logged-in administrators edit it from an admin area without touching the code.

The project is made of two code repositories:

| Repository | Role | Technology | Live address |
|---|---|---|---|
| `fanilovitrine` | The website people visit, plus the admin area | Angular 19 | `https://fanilonimadagasikara.mg/` |
| `fanilovitrineback` | The API that reads and writes the database | NestJS 11 + MongoDB | `https://fanilonimadagasikara.mg/api/` |

---

## 2. Technologies used

### Frontend (`fanilovitrine`)
| Technology | Version | Used for |
|---|---|---|
| Angular (standalone components) | 19.2 | Application framework, routing, forms |
| TypeScript | 5.x | Language |
| Tailwind CSS | 4.1 | Styling (custom brand colours in `src/styles.css`) |
| Tabler Icons (webfont, CDN) | – | Icons (`ti ti-...` classes) |
| Leaflet | 1.9 | Interactive map of the dioceses |
| ngx-editor | 18 | Rich text editor for news |
| RxJS | 7.8 | API calls and data streams |
| jwt-decode | 4 | Reading the login token |
| Albert Sans (Google Fonts) | – | Typeface |
| MediaRecorder (built into the browser) | – | Voice recording in the Ivotoerana form |
| YouTube embedded player (`youtube-nocookie.com`) | – | Playing the home page videos |

### Backend (`fanilovitrineback`)
| Technology | Version | Used for |
|---|---|---|
| NestJS | 11 | API framework (modules, controllers, services) |
| Mongoose + `@nestjs/mongoose` | 8 / 11 | MongoDB models |
| MongoDB (MongoDB Atlas) | – | Database |
| Passport + passport-jwt, `@nestjs/jwt` | – | Admin login (JWT tokens, valid 1 day) |
| bcrypt | 6 | Password hashing |
| class-validator / class-transformer | 0.14 / 0.5 | Checking incoming data |
| Cloudinary + multer-storage-cloudinary | 1.41 / 4 | Photo uploads and storage; private storage of voice recordings |
| helmet | 9 | Security HTTP headers |
| `@nestjs/throttler` | 6 | Rate limiting (login and reporting form) |
| transliteration | 2.3 | Readable URLs (slugs) from titles |

### Hosting and tools
- **Hosting:** web hosting reached by FTP. The website is static files; the API is a Node.js application under `/api`.
- **CI/CD:** GitHub Actions. Each push to `main` builds and deploys by FTP.
- **Images:** Cloudinary (account `daouxsiw3`). Face-centred crops via URL options (`c_fill,g_face`).
- **Voice recordings:** the same Cloudinary account, folder `fanilovitrine/ivotoerana`, stored as private ("authenticated") files.
- **Videos:** YouTube channel https://www.youtube.com/@seraserafanilonimadagasikara.
- **Map data:** district borders from geoBoundaries (BNGRC / OCHA, licence CC BY 3.0 IGO); pins found with OpenStreetMap Nominatim.
- **Search engines:** `seo.service.ts` (titles, descriptions, social cards, no indexing of admin pages) and a `sitemap.xml` generated on each deploy.

---

## 3. Architecture

```
 Visitor / Admin (browser)
          │
          ▼
 https://fanilonimadagasikara.mg/          ← Angular website (static files)
          │  HTTP requests (JSON)
          ▼
 https://fanilonimadagasikara.mg/api/...   ← NestJS API (Node.js)
          │                     │
          ▼                     ▼
   MongoDB Atlas           Cloudinary
   (texts, lists)          (photos, private voice recordings)

 YouTube (youtube-nocookie.com) ← home page video player, loaded straight from YouTube
```

- The website asks the API for its content and shows it.
- In the admin area, the website sends changes to the API with the admin's login token. The API checks the token, validates the data, and saves it to MongoDB.
- Photos are uploaded through the API (`POST /api/upload`) to Cloudinary. Only the photo's address is saved in the database.
- Voice recordings of Ivotoerana reports are sent with the report (`POST /api/contacts`). The API stores them in Cloudinary as private files and saves only their Cloudinary id. Admins listen through a short-lived signed address (§6.7).
- The home page videos do not go through the API: the website shows the YouTube thumbnail and opens YouTube's player when a video is clicked (§4.6).

---

## 4. Frontend (website)

### 4.1 Folder structure

```
fanilovitrine/
├── .github/workflows/deploy.yml     Build + FTP deploy on push to main
├── docs/map-data-review.md          Map data notes and items to check
├── scripts/
│   ├── generate-sitemap.mjs         Builds sitemap.xml during deploy
│   └── map/                         Python tools used to build the map data (see §8)
├── src/
│   ├── environments/environment.ts  apiUrl = https://fanilonimadagasikara.mg/api
│   ├── styles.css                   Tailwind + brand colours, buttons, shared styles
│   ├── assets/map/                  Map shapes + built-in copy of the diocese lists
│   └── app/
│       ├── app.routes.ts            Top-level pages
│       ├── app.component.*          Layout: header, breadcrumb, footer (hidden on admin pages)
│       ├── core/                    Login, guards, token interceptor, SEO
│       ├── shared/components/       Header, footer, breadcrumb, admin layout, confirm dialog
│       └── features/                One folder per section of the site (below)
```

### 4.2 Features (`src/app/features/`)

| Folder | Public page(s) | Admin page |
|---|---|---|
| `home` | `/` home page: hero, programme logos, Ny ataonay, Madagascar map band, Vaovao, Horonantsary (YouTube videos), Ivotoerana | – |
| `about` | `/mombamomba` (tiles), `/tantara`, `/mpitondra`, `/aim-panahy`, `/rafitra`, `/diosezy`, `/pejy/:id` (pages added from admin) | `/mombamomba/dashboard` (tiles), `/mombamomba/mpitondra/dashboard` (leaders) |
| `dioceses-map` | Interactive map (inside `/mombamomba/diosezy`) | `/mombamomba/diosezy/dashboard` (Sarintany) |
| `events` | `/lahasa`, `/lahasa/:slug` (Traikefa Mampitombo Talenta, Hetsika iraisam-pirenena, Fiofanana, Sahafanilo, Lasy sy An-tsaha) | `/lahasa/dashboard` |
| `news` | `/vaovao`, `/vaovao/:slug` | `/vaovao/dashboard` |
| `articles` + `categories` | `/shop`, `/shop/:slug` | `/shop/articles-dashboard` |
| `contact` | `/ivotoerana` (reporting form, with voice recorder in `contact/voice-recorder/`) | `/ivotoerana/dashboard` (with audio player) |
| `login` | `/login` | – |
| `not-found` | any unknown address | – |

### 4.3 Core files (`src/app/core/`)
- `auth.service.ts`: logs in, stores the token (`access_token` in the browser), logs out.
- `auth.interceptor.ts`: adds `Authorization: Bearer <token>` to every request to the API.
- `auth.guard.ts`: blocks admin pages when not logged in and sends to `/login`.
- `redirect-if-logged-in.guard.ts`: skips the login page when already logged in.
- `seo.service.ts`: page titles, descriptions and social cards; marks admin pages "noindex".

### 4.4 Shared components (`src/app/shared/components/`)
- `header`, `footer`, `breadcrum`: public layout. The breadcrumb shows readable names, including titles of pages added from admin.
- `admin-shell`: admin layout with the side menu (Vaovao, Momba ny Fanilo, Mpitondra, Sarintany, Lahasa, My Fanilo Shop, Ivotoeran'ny Maherifo, then Miala at the bottom).
- `confirm-dialog`: the confirmation window used before every save, deletion or status change. Use `ConfirmService.save()`, `.delete()` or `.ask()`.

### 4.5 Conventions
- Interface texts are in Malagasy; code comments are in English.
- Every admin page address ends in `dashboard`. That alone hides the public header, footer and breadcrumb (`app.component.ts`).
- Brand colours: ink `#2A255E`, ink-deep `#21205a`, ink-soft `#3b3795`, sun `#FFD600`, lav `#EEEDFE`, lav-soft `#F6F5FD`, line `#E6E4F5`, mute `#5b5880`.
- Only the association's own texts and photos are used on the site.

### 4.6 Home page videos (Horonantsary)
- **Where:** a "Horonantsary" section on the home page, between Vaovao and Ivotoeran'ny Maherifo. A button opens the YouTube channel.
- **Which videos:** the list is in the code, in `videos` in `src/app/features/home/home.component.ts` (YouTube id + title). To change a video, edit that list and publish (§11). It is not editable from admin yet.
- **How it plays:** each card shows the YouTube thumbnail (`i.ytimg.com`), the YouTube play button and the channel name. Nothing from YouTube loads until a click. A click opens a big player window over the page (`youtube-nocookie.com`, YouTube's privacy-enhanced player). The window closes with ✕, Escape or a click outside it. Views still count on the channel.
- **Layout:** 4 videos per row on a computer, 2 on a tablet, 1 on a phone.
- The first ideas were drawn in `design-mockups/youtube-videos-mockup.html` (options A, B and C; A was chosen).

### 4.7 Voice recorder (Ivotoeran'ny Maherifo)
- **Where:** the "Zava-nitranga" step of the reporting form at `/ivotoerana`. The person can write the report, record it, or both. At least one of the two is required.
- **Component:** `src/app/features/contact/voice-recorder/`. It uses the browser's MediaRecorder: record, stop, listen back, delete and record again. Recording stops on its own after **5 minutes**. The form cannot be sent while recording.
- **Format:** WebM/Opus where the browser supports it, otherwise MP4 (Safari/iPhone) or Ogg, at 64 kbit/s.
- **Microphone:** the browser asks for permission. If it is refused or not supported, a message tells the person to write the report instead.
- **Sending:** `ContactService.createContact()` sends plain JSON for a text-only report, and form data (`audio` file + the other fields) when there is a recording.
- **Dashboard:** in `/ivotoerana/dashboard`, a report with a recording shows "Feo voaraikitra" with its length and a **Henoy ny feo** button. The button asks the API for a signed address (`GET /contacts/:id/audio`) and plays it in an audio player. If the address has expired, click the button again.

---

## 5. Backend (API)

### 5.1 Folder structure

```
fanilovitrineback/
├── .github/workflows/          Build + FTP deploy on push to main
├── scripts/prepare-server-packages.sh   Puts runtime packages in dist/node_modules for the server
├── .env                        Settings and secrets (never committed, see §5.3)
└── src/
    ├── main.ts                 Start-up: /api prefix, CORS, helmet, validation, trust proxy
    ├── app.module.ts           Connects all modules + MongoDB + rate limiting
    ├── auth/  users/           Admin login (JWT) and admin users
    ├── news/                   Vaovao
    ├── events/                 Lahasa (activities and their items)
    ├── gouvernance/            Filoha Iombonana and Pretra Aomonie
    ├── about-sections/         Momba ny Fanilo tiles (+ pages added from admin)
    ├── dioceses/               Dioceses, faritra, fivondronana, pins
    ├── shop/  shop/category/   My Fanilo Shop products and categories
    ├── contact/                Ivotoerana reports (+ contact-audio.service.ts: voice recordings)
    ├── upload/  cloudinary/    Photo uploads to Cloudinary
    └── common/pagination.ts    Shared paging helper
```

Each module follows the NestJS pattern:
- `*.module.ts` connects the parts;
- `*.controller.ts` defines the web addresses;
- `*.service.ts` holds the logic and database access;
- `schemas/` holds the database model;
- `dto/` holds the rules for incoming data.

### 5.2 API endpoints

All addresses start with `https://fanilonimadagasikara.mg/api`. 🔒 = needs the admin login token.

| Resource | Read (public) | Write (🔒 admin) |
|---|---|---|
| Login | – | `POST /auth/login` (max 5 attempts per minute) |
| News | `GET /news`, `/news/latest`, `/news/category/:category`, `/news/:slug` | `POST /news`, `PATCH /news/:id`, `DELETE /news/:id` |
| Activities | `GET /events`, `/events/:slug` | `POST /events`, `PATCH /events/:id`, `DELETE /events/:id` |
| Leaders | `GET /gouvernance`, `/gouvernance/:id` | `POST /gouvernance`, `PUT /gouvernance/:id`, `DELETE /gouvernance/:id` |
| Momba ny Fanilo tiles | `GET /about-sections`, `/about-sections/:id` | `POST /about-sections`, `PUT /about-sections/:id`, `DELETE /about-sections/:id` |
| Dioceses (map) | `GET /dioceses` | `PUT /dioceses/:id` |
| Shop products | `GET /shops`, `/shops/:slug` | `POST /shops`, `PATCH /shops/:id`, `DELETE /shops/:id` |
| Shop categories | `GET /categories`, `/categories/:id`, `/categories/tree/all` | `POST /categories`, `PUT /categories/:id`, `DELETE /categories/:id` |
| Ivotoerana reports | – | public `POST /contacts` (max 5 per minute; JSON, or form data with an optional `audio` file up to 10 MB); 🔒 `GET /contacts`, `GET/PATCH/DELETE /contacts/:id`, `GET /contacts/:id/audio` (signed address of the recording, valid 1 hour) |
| Photos | – | `POST /upload` (field `files`, up to 10 files, 10 MB each, jpg/png/webp) → returns `{ urls: [...] }` |

### 5.3 Settings (`.env` on the server)

| Name | Meaning |
|---|---|
| `MONGODB_URI` | Database address (contains the database password) |
| `JWT_SECRET` | Secret used to sign admin login tokens |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Cloudinary account |
| `FRONTEND_URL` | Extra allowed website address for CORS (optional) |
| `BASE_URL`, `API_URL` | Public addresses |
| `PORT` | Port the API listens on |

The values are secret. They are never written in the code, in Git or in this document.

---

## 6. Database

**MongoDB Atlas**, accessed with Mongoose. Each model below is one collection, named after the model in the plural.

### 6.1 `news` (Vaovao)
| Field | Type | Notes |
|---|---|---|
| `title` | string | required |
| `slug` | string | required, unique; used in `/vaovao/:slug` |
| `introduction` | string | required |
| `content` | string (HTML) | required; written with the rich text editor |
| `date` | Date | required |
| `photo` | string (URL) | required; main photo |
| `othersPhotos` | string[] | gallery |
| `category` | string[] | among: Fiofanana, Fifandraisana, Fanabeazana, Fitantanana, Iombonana, Fampivoarana |
| `createdAt` | Date | automatic |

### 6.2 `events` (Lahasa)
| Field | Type | Notes |
|---|---|---|
| `title`, `slug`, `introduction` | string | required; `slug` is unique (e.g. `traikefa-mampitombo-talenta`) |
| `content` | array of **Card** | the items of the activity (programmes, hetsika) |
| `dateStart` | Date | required |
| `dateEnd`, `location`, `photo` | – | optional |

**Card** (inside `content`, in display order): `title` (required), `content` (required, text), `image` (URL).

### 6.3 `gouvernances` (leaders)
| Field | Type | Notes |
|---|---|---|
| `name` | string | required |
| `role` | `commissaire` (Filoha Iombonana) or `aumonier` (Pretra Aomonie) | required |
| `startYear` | number | required |
| `endYear` | number | empty = still in post ("ankehitriny") |
| `photo` | string (URL) | shown cropped around the face |

### 6.4 `aboutsections` (Momba ny Fanilo tiles)
| Field | Type | Notes |
|---|---|---|
| `title`, `text` | string | tile title and short text |
| `image` | string (URL) | tile photo |
| `contain` | boolean | show the whole picture (for charts) |
| `link` | string | page opened by the tile; fixed for the first six, `/mombamomba/pejy/<id>` for tiles added from admin |
| `icon` | string | Tabler icon name |
| `order` | number | position on the page and in the side menu |
| `body` | string | page text (tiles added from admin only) |
| `custom` | boolean | `true` for tiles added from admin |

On its first start the API wrote the six original tiles into this collection if it was empty.

### 6.5 `dioceses` (map)
| Field | Type | Notes |
|---|---|---|
| `name` | string | unique; one of the 22 dioceses |
| `seat` | [lat, lng] | position of the diocese pin on the home page map |
| `faritra` | array of **Faritra** | in display order |
| `otherFivondronana` | string[] | "Fivondronana mahaleo tena" (independent, not in a faritra) |

**Faritra**: `name` (required), `pin` ([lat, lng], optional), `fivondronana` (string[]).

On its first start the API wrote the 22 dioceses from the website's map file into this collection if it was empty.

### 6.6 `shops` and `categories` (My Fanilo Shop)
- **shops:** `title`, `slug` (unique), `description`, `price`, `currency` (default MGA), `stock`, `images[]`, `category` (link to a category), `sizes[]`, `tags[]`, timestamps.
- **categories:** `name`, `parent` (link to another category, or none, for sub-categories).

### 6.7 `contacts` (Ivotoeran'ny Maherifo reports)
| Field | Type | Notes |
|---|---|---|
| `genre` | `vavy`, `lahy`, `tsy-ambara` | required |
| `age` | number 0–120 | required |
| `diosezy`, `faritra`, `fivondronana` | string | optional |
| `fait` | `fampahafantarana`, `fitorohana`, `fitoriana` | required |
| `message` | string | written report; may be empty when a recording was sent |
| `audio` | object | optional voice recording: `publicId` (Cloudinary id), `format`, `duration` (seconds), `bytes` |
| `status` | `non-traite` (default) or `traite` | changed in admin |
| `createdAt` | Date | automatic |

These reports are sensitive. Only logged-in admins can read them.

**Voice recordings** (`src/contact/contact-audio.service.ts` in the backend):
- Stored in Cloudinary, folder `fanilovitrine/ivotoerana`, as **authenticated** files (resource type `video`, which Cloudinary uses for audio). Their normal address does not work without a signature.
- Only the Cloudinary id is saved in the database. The recording's address is never public and is not sent back to the person who reported.
- Admins get a signed address that expires after 1 hour, only through `GET /contacts/:id/audio`, which needs the login.
- Deleting a report also deletes its recording from Cloudinary. A report's recording cannot be changed through an update.
- Accepted: audio files only, one per report, up to 10 MB.

### 6.8 `users` (admins)
`username` (unique) and `password` (stored as a bcrypt hash, never in plain text).

---

## 7. Admin area

Sign in at `/login`. Admin pages:

| Menu | Address | What you can do |
|---|---|---|
| Vaovao | `/vaovao/dashboard` | Add, change, delete news with photos |
| Momba ny Fanilo | `/mombamomba/dashboard` | Change tile title, text, photo; add tiles with their own page; delete; reorder (then "Tehirizina ny filaharana") |
| Mpitondra | `/mombamomba/mpitondra/dashboard` | Add, change, delete Filoha Iombonana and Pretra Aomonie (name, years, photo) |
| Sarintany | `/mombamomba/diosezy/dashboard` | For each diocese: add, rename, delete faritra; place a pin by clicking on the map; add or remove fivondronana |
| Lahasa | `/lahasa/dashboard` | Traikefa Mampitombo Talenta and Hetsika iraisam-pirenena: add, change, reorder, remove items |
| My Fanilo Shop | `/shop/articles-dashboard` | Products and categories |
| Ivotoeran'ny Maherifo | `/ivotoerana/dashboard` | Read reports, listen to voice recordings (**Henoy ny feo**), mark Traité / Non traité, delete (also deletes the recording) |

Rules that apply on every admin page:
- **Confirmation before every change:** saving, deleting, changing a status and discarding changes all open a confirmation window. Deletions have a red button.
- **List editors save in one go** (Lahasa, Sarintany, tile order): changes stay local until you click **Tehirizina**. The window then lists what will be added, changed and deleted.
- **Leaving with unsaved changes** asks first.
- **Traikefa buttons** show the short code in brackets in the title, e.g. "Free Being Me (FBM)" → FBM.
- **Map pins outside their diocese** trigger a warning; their district is not coloured purple.

---

## 8. Maps

### 8.1 How the maps work
- **Full map** (`/mombamomba/diosezy`, `dioceses-map.component.ts`): Leaflet with no map tiles.
  - Dioceses are shown in blue, districts with Fanilo in purple, and there is one pin per faritra.
  - The side list goes from all dioceses, to one diocese, to one faritra.
  - `?diosezy=Name` opens a diocese directly.
- **Home page band** (`home-map.component.ts`): a light SVG map with one pin per diocese and the totals (Diosezy, Faritra, Fivondronana).
- **Purple districts** are computed in the browser (`map-areas.ts`): a district is purple when it contains the pin of a faritra of its own diocese. Pins just off the coast count for the nearest district. Both maps use the same rule.

### 8.2 Files (`src/assets/map/`)
| File | Content | Changes when |
|---|---|---|
| `districts.json` | District borders (geoBoundaries) and the district → diocese assignment | Rarely (only if borders change) |
| `diocese-borders.json` | Diocese border lines | Rarely |
| `madagascar-home.json` | Simplified outline of each district for the home map | Only if `districts.json` changes (`scripts/map/update-areas.py`) |
| `fanilo-dioceses.json` | **Built-in copy** of the diocese lists, used only as fallback (§9) | When you refresh the fallback copy |

The live lists of dioceses, faritra and fivondronana come from the database (`/api/dioceses`) and are edited in **Sarintany**.

### 8.3 Map tools (`scripts/map/`, Python 3)
- `from-list.py`: rebuilds `fanilo-dioceses.json` from a nested text list and finds pins with Nominatim. This was used before the admin editor existed.
- `update-areas.py`: checks pins and rebuilds `madagascar-home.json`.
- `clean.py`, `simplify.py`, `geocode.py`, `district-dioceses.json`: the original preparation of borders, simplification and pins.
- `docs/map-data-review.md`: items still to check, such as the district → diocese draft, the Diego duplicates, and Isotry and Mahamasina under Ambositra.

Credit that must stay visible under the map: *geoBoundaries (BNGRC / OCHA), CC BY 3.0 IGO*.

---

## 9. Fallback content (when the API is down)

If the API does not answer (server restarting, outage, new routes not yet loaded), these public parts use content built into the website instead of staying empty:

| Part | Built-in copy is in |
|---|---|
| Momba ny Fanilo tiles and the side menu of its pages | `DEFAULT_TILES` in `src/app/features/about/about-sections.service.ts` |
| Full map and home page map (dioceses, faritra, fivondronana, numbers) | `src/assets/map/fanilo-dioceses.json` |

How it decides (`getAllOrDefault()` in `about-sections.service.ts` and `dioceses.service.ts`):
1. It asks the API first, every time a visitor opens the page.
2. **If the API answers, the database content is used.** This includes everything changed in admin.
3. Only if the API fails is the built-in copy shown.

Admin pages never use the built-in copy. They show "Tsy voaangona…" instead, so nobody edits a copy by mistake.

The built-in copy is a snapshot from 16 December 2026. It does **not** update itself when you change things in admin (see §14.2).

---

## 10. Security

- **Admin login:** JWT token valid for 1 day; passwords hashed with bcrypt; maximum 5 login attempts per minute.
- **Every write route** (create, change, delete, upload) requires the token (`JwtGuard`).
- **Data checking:** incoming data is validated (class-validator). The tile and diocese editors only accept the allowed fields.
- **CORS:** only `https://fanilonimadagasikara.mg`, `https://www.fanilonimadagasikara.mg`, `http://localhost:4200` and the `.env` addresses can call the API from a browser.
- **helmet** sets security headers. The reporting form is limited to 5 messages per minute.
- **Voice recordings** are private Cloudinary files. Admins only get addresses that expire after 1 hour (§6.7).
- **Secrets** live only in the server's `.env`, never in Git.
- **Still to do:** rotate (change) the MongoDB password, `JWT_SECRET`, the Cloudinary secret and the admin password, then update `.env` on the server.

---

## 11. Deployment

Both repositories deploy automatically when something is merged into `main`.

| Repository | Workflow steps |
|---|---|
| `fanilovitrine` | `npm install` → `ng build --configuration production` → generate `sitemap.xml` → FTP upload of `dist/fanilovitrine/browser/` |
| `fanilovitrineback` | `npm install` → `nest build` → `scripts/prepare-server-packages.sh` (copies runtime packages into `dist/node_modules`) → FTP upload |

**How to publish a change:**
1. Work on a new branch, never directly on `main`.
   - In the terminal: `git switch -c my-change --no-track origin/main`.
   - In GitHub Desktop: create the branch from `main`.
2. Commit, then **Publish branch** in GitHub Desktop.
3. **Create Pull Request** → check the base is `main` → **Merge**.
4. Wait for the green tick in the repository's **Actions** tab.

**Order when both repositories change:** publish the **backend first**, then the frontend.

**Important about the API server:**
- The FTP account cannot write to `/web/api/node_modules`, so packages go to `/web/api/dist/node_modules`. The deploy script handles this.
- **The hosting does not restart the API after a deploy.** New backend code only runs after the Node.js application restarts, either from the hosting panel or by the hosting company. Until then the old version keeps running.

---

## 12. Working on the project locally

**Website:**
```bash
cd fanilovitrine
npm install
npx ng serve --port 4200        # http://localhost:4200
npx ng build --configuration development   # quick check that it compiles
```
By default the local website talks to the **live** API (`src/environments/environment.ts`).

**API:**
```bash
cd fanilovitrineback
npm install
npx nest build
PORT=3100 node dist/main.js     # http://localhost:3100/api
```
Port 3000 is used by another program on this computer (a network monitor), so use 3100.

The local `.env` points to the **live** database: changes made locally are real.

**Testing the website against the local API:**
1. Temporarily set `apiUrl` to `http://localhost:3100/api` in `src/environments/environment.ts`.
2. **Put it back** to `https://fanilonimadagasikara.mg/api` before committing.

---

## 13. Troubleshooting

| Symptom | Likely cause | What to do |
|---|---|---|
| Admin page says "Tsy voaangona…" | API not answering, or running an old version without that route | Open the route in the browser (e.g. `/api/dioceses`). "Cannot GET" means the API needs a restart (§11). |
| Whole site without data, `/api/...` gives 503 | API stopped, often missing packages after a restart | Check the deploy logs; make sure `dist/node_modules` is on the server; restart the API |
| Map or tiles show the old content | API down, so the fallback copy is shown | Restart the API; see §9 |
| Login refused after several tries | Rate limit (5 per minute) | Wait one minute |
| Video doesn't go fullscreen in an app's built-in preview | Some embedded previews block fullscreen | Use the big player window, or open the site in a normal browser |
| "Henoy ny feo" shows an error | Signed address expired, or the API isn't running the version with `/contacts/:id/audio` | Click again; if "Cannot GET", restart the API (§11) |
| Recorder says the microphone is refused | The browser or phone blocked the microphone | Allow the microphone for the site in the browser settings, or write the report |
| `ng build` fails on "Inlining of fonts" | No internet access to Google Fonts during the build | Build with internet, or use the development build to check the code |

---

## 14. What to do next

### 14.1 Switching from the fallback back to the live API after the server restarts

**Nothing needs to change in the code.** The pages ask the API first on every visit, so once the API runs the new version, the database content (with your admin changes) shows automatically.

Steps after the hosting company restarts the API:
1. **Check the API:**
   - open https://fanilonimadagasikara.mg/api/dioceses: you should see a list of dioceses, not "Cannot GET";
   - open https://fanilonimadagasikara.mg/api/about-sections: you should see the tiles.
2. **Reload the pages** (Ctrl+F5 / pull down on a phone):
   - `/mombamomba`;
   - `/mombamomba/diosezy`;
   - the home page map band.

   They now show the database content.
3. **Open the admin editors** (Momba ny Fanilo, Sarintany, Mpitondra). They now load, and every change you save there appears on the public pages right away.
4. To be sure a page uses the API and not the fallback, make a small harmless change in admin (for example add a word to a tile's text), check that it appears on the page, then undo it.

### 14.2 Refreshing the fallback copy (optional, from time to time)

The built-in copy is only a safety net, so it can fall behind your admin changes. To bring it up to date, after big changes in admin:

1. Download the current dioceses into the website's map file:
   ```bash
   cd fanilovitrine
   git switch -c refresh-fallback --no-track origin/main
   curl -s https://fanilonimadagasikara.mg/api/dioceses | python3 -c "
   import json,sys
   d=json.load(sys.stdin)
   keep=[{'name':x['name'],'seat':x['seat'],'faritra':[{k:v for k,v in f.items() if k in('name','pin','fivondronana')} for f in x['faritra']],'otherFivondronana':x['otherFivondronana']} for x in d]
   json.dump(keep,open('src/assets/map/fanilo-dioceses.json','w',encoding='utf-8'),ensure_ascii=False)
   print(len(keep),'dioceses saved')"
   ```
2. If you changed the Momba ny Fanilo tiles, copy their new titles, texts and photo addresses from https://fanilonimadagasikara.mg/api/about-sections into `DEFAULT_TILES` in `src/app/features/about/about-sections.service.ts`.
3. Run `npx ng build --configuration development` to check it compiles, commit, then publish the branch and merge it (§11).

### 14.3 Other open items
- Ask the hosting company how to restart the Node.js API yourself (panel button or `tmp/restart.txt`). Deploys of the backend will then take effect immediately.
- Rotate the secrets listed in §10.
- Review `docs/map-data-review.md` (district → diocese draft, Diego duplicates, Isotry and Mahamasina under Ambositra, faritra without pins, dioceses still empty).
- Fix TAHINORO Berthe's end year in **Mpitondra** (shows "ankehitriny").
- Possible next editors: Fiofanana, Sahafanilo and Lasy sy An-tsaha (their content is not editable from admin yet).
- Possible: manage the home page YouTube videos from admin instead of in the code.
- After the voice recorder goes live: send one short test voice report and play it in the dashboard, to check the private Cloudinary storage with the real account. Then delete the test report.

---

## 15. Change history

| Date | Change | Repositories and branches |
|---|---|---|
| 16 Dec 2026 | **Home page YouTube videos (Horonantsary).** New section with 4 videos from the channel, played in a big player window (§4.6). | `fanilovitrine`: branch `home-youtube-videos`, pull request #12 (merged) |
| 17 Dec 2026 | **Voice recorder for Ivotoeran'ny Maherifo.** Reports can be recorded as well as written; recordings are stored privately in Cloudinary and played in the dashboard (§4.7, §6.7). | `fanilovitrineback`: branch `ivotoerana-voice-recorder` (must be live before the frontend); `fanilovitrine`: branch `ivotoerana-voice-recorder`, pull request #13 (merged) |

---

*Documentation for the Fanilon'I Madagasikara website, all designed, coded and created by **Nomenjanahary Niriniaina Florencia**.*
