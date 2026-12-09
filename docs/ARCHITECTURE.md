# Architecture

```
Browser
  │  pages, and /api/v1/* on the same origin
  ▼
Next.js frontend (port 3000)
  │  forwards /api/v1/*
  ▼
Express API (port 4000) ──► MongoDB
  │
  ├──► NASA, NOAA, CelesTrak, launch and news services (cached)
  └──► AI provider (key stays on the server)
```

The browser only talks to the frontend's own address. The session cookie is therefore first-party, and no API key reaches the browser.

## Folders

```
frontend/
  app/          pages (Next.js App Router)
  components/   shared interface, 3D scenes, simulations
  lib/          API client, session, formatting
  public/       logo, NASA images, planet textures
backend/
  src/
    config/       environment and database connection
    models/       Mongoose schemas
    validators/   Zod request schemas
    middleware/   sessions, roles, limits, errors
    services/     XP, space data, sky calculations, AI
    controllers/  request handlers
    routes/       /api/v1 route groups
    data/         courses, missions, objects and the seed script
  tests/          API tests
docs/
```

## Pages

| Path | Page | Access |
| --- | --- | --- |
| `/` | Landing | Everyone |
| `/explore` | 3D universe explorer | Everyone |
| `/academy`, `/academy/[slug]` | Courses, lessons and quizzes | Read: everyone. Progress: signed in |
| `/cosmo` | COSMO AI | Signed in |
| `/live` | Live space data | Everyone |
| `/lab` | Simulations | Everyone |
| `/missions`, `/missions/[slug]` | Missions and launches | Everyone |
| `/discover` | News | Everyone |
| `/sky` | Sky calendar | Everyone |
| `/community`, `/community/[id]` | Discussions | Read: everyone. Post: signed in |
| `/u/[username]` | Public profile | Everyone |
| `/leaderboard` | Rewards and ranking | Everyone |
| `/search` | Search | Everyone |
| `/certificates/[id]` | Course certificate | Everyone |
| `/credits` | Image and data sources | Everyone |
| `/login`, `/register` | Accounts | Guests |
| `/dashboard`, `/settings` | Personal pages | Signed in |
| `/admin` | Administration | Moderator and admin |

## Design system

Black, white and grey, with heavy, wide headings and semi-bold text. Colour comes from the planets, the Milky Way on the home page and NASA's photos. The tokens are in `frontend/app/globals.css`.

| Colour | Value | Used for |
| --- | --- | --- |
| White | `#FFFFFF` | Pages |
| Ink | `#0A0A0A` | Text and main buttons |
| Black | `#000000` | Menu, page titles, 3D explorer, footer |
| Light grey | `#F3F3F3` | Filled blocks |
| Orange | `#FF5A1F` | Logo dot, live markers, the satellite and light beam in the lab |
| Neon green | `#39FF14` | The object chosen in the 3D explorer: its facts panel and its orbit |

- The only typeface is Archivo. Headings and big numbers use its wide cut.
- The `tone-*` classes colour a block and adjust the text, lines and buttons inside it, so they stay readable.
- Each section has a NASA photo beside its title, set in `frontend/lib/photos.ts` and shown in black and white.
- Charts are black, with a darker orange for a warning level. The settings are in `frontend/lib/chart.ts`.
- `frontend/public/images/milky-way.jpg` was drawn for this site. It isn't a photo or a star map.

### Motion

| Part | File in `frontend/components` |
| --- | --- |
| Turning planets | `Globe.tsx`, a small WebGL shader |
| Scroll flight from Earth to Neptune | `Journey.tsx` |
| Milky Way that grows as you scroll, and twinkling stars | `Galaxy.tsx` |
| 3D explorer | `explorer/Scene.tsx` |

- The keyframes are in `frontend/app/globals.css`. An animated element must also look right with no animation.
- "Pause animations" in the footer stops decorative motion and is remembered in the browser. Reduced motion on the device does the same. The flight then becomes a grid. The 3D explorer has its own pause button.
- Planets draw only while they're on screen.
- Without WebGL 2, the explorer shows every object as a list with the same facts and comparison.

## Live data

Each source has a cache time. If a source fails, the API returns the last good copy marked `stale`, with the time it was fetched. With no copy it returns an error and the page says the data is unavailable. Values are never invented.

The space station's position is calculated from CelesTrak orbit data with satellite.js. Moon phases, eclipses, and rise and set times are calculated with Astronomy Engine.

## Security

- Passwords are hashed with bcrypt.
- Sessions use httpOnly, SameSite=Lax cookies.
- Every write is validated with Zod, and unknown fields are dropped.
- Roles are checked on the server for each request.
- Login, AI and general traffic have separate rate limits.
- XP is awarded only by server actions, once per action.
