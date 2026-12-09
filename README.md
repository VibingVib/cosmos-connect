# Cosmos Connect

**Explore Beyond. Discover Within.**

A space exploration, astronomy learning and community website. Final-year engineering project.

- 3D solar system, Milky Way and universe explorer
- Nine courses with lessons, quizzes and certificates
- COSMO, an AI astronomy assistant
- Live data: space station, asteroids, space weather, exoplanets, launches and news
- Simulations: orbits, black hole light bending, eclipses, weight and distance
- Missions, with an ISRO section, and a sky calendar
- Community, XP, badges, leaderboard, search and an admin area

**Built with:** Next.js, React, TypeScript, Tailwind CSS, Three.js, Recharts, Express, MongoDB and Mongoose.

## Run it

You need [Node.js](https://nodejs.org) 22 or newer. Open two terminal windows in this folder.

**First time only**

```bash
npm --prefix backend install
npm --prefix frontend install
```

If `backend/.env` doesn't exist, copy `backend/.env.example` to `backend/.env` and set `JWT_SECRET` to the output of `openssl rand -hex 32`.

**Window 1**

```bash
npm --prefix backend run dev
```

**Window 2**

```bash
npm --prefix frontend run dev
```

Open <http://localhost:3000>. Courses, missions and planets are added to the database automatically. The first start on a new computer also downloads a local copy of MongoDB, so it needs the internet.

## Settings

All settings are in `backend/.env`. **Stop the backend with Ctrl+C and start it again after a change.** Never share this file or put it on GitHub. `.gitignore` already excludes it.

### COSMO AI

1. Sign in at <https://console.groq.com/keys> and create a key.
2. Put it after `AI_API_KEY=`.

Until then, COSMO says it isn't connected. Each person can ask `AI_DAILY_LIMIT` questions a day. To use another OpenAI-compatible provider, change `AI_BASE_URL`, `AI_MODEL` and `AI_API_KEY`.

### NASA

Get a free key at <https://api.nasa.gov> and put it after `NASA_API_KEY=`. It's used for the asteroid list. The shared `DEMO_KEY` runs out quickly, and then the site shows the last copy or says the list is unavailable. The picture of the day doesn't need a key.

### MongoDB Atlas

With `MONGODB_URI` empty, data is stored on this computer in `backend/.local-db`. To use Atlas:

1. Create a free cluster at <https://cloud.mongodb.com>.
2. Under **Database Access**, add a user with a password.
3. Under **Network Access**, add your current IP address. Do this again if you present from a different network.
4. Choose **Connect**, then **Drivers**, and copy the address into `MONGODB_URI=`. Replace `<db_password>` with the password. Symbols such as `@` or `#` must be URL-encoded, so letters and numbers are easiest.

Accounts in the local database don't move to Atlas. Register again after switching.

### Make yourself an admin

Register on the website first, stop the backend, then run this with your own email:

```bash
npm --prefix backend run set-role -- you@example.com admin
```

Start the backend again. **Admin** appears in your account menu.

## Put it online

The website and the API run in one [Vercel](https://vercel.com) project. `vercel.json` sets it up, and each push to GitHub publishes a new version.

1. Import the GitHub repository in Vercel. Keep the root directory as it is and choose **Services** as the framework.
2. Add **MongoDB Atlas** from the project's Storage tab. This sets `MONGODB_URI`.
3. Under **Environment Variables**, add `JWT_SECRET` (at least 32 random characters), then `NASA_API_KEY` and `AI_API_KEY` if you have them.
4. Deploy. The courses, missions and objects are saved during each deployment.

Request limits are counted separately by each running copy of the API, so they're looser online than on one computer.

## Use your own photos

Photos are in `frontend/public/images/nasa`. Replace a file and keep its name. Planet photos are square, with the planet filling the frame. For the rest, landscape photos about 1,600 pixels wide work best. The turning planets on the home page use flat maps in `frontend/public/textures`, twice as wide as they are tall, so a normal photo won't work there. Then update the credits in `frontend/app/credits/page.tsx`.

Colours and fonts are explained under Design system in `docs/ARCHITECTURE.md`.

The logo is in `frontend/components/Logo.tsx`, `frontend/public/logo.svg` and `frontend/app/icon.svg`.

## Demo checklist

**Before**

- [ ] Start both windows and open the home page, explorer and live data once
- [ ] Register two accounts and make one an admin
- [ ] Ask COSMO one question to check the key
- [ ] Finish one course, so the dashboard and a certificate have content
- [ ] On Atlas, check Network Access from the presentation network
- [ ] Keep the laptop plugged in

**Suggested order, about 8 minutes**

1. Home page, then **Begin your exploration**
2. Explorer: Saturn, compare with Earth, then Milky Way and Observable Universe
3. Academy: finish a lesson, take the quiz, open the certificate
4. Dashboard: XP, streak and badges
5. COSMO: ask the same question as Beginner and as Expert
6. Live data: space station and space weather
7. Simulation lab: launch a satellite too slowly, then too fast
8. Missions: ISRO
9. Community: post, then report it from the second account and remove it as admin

**If the internet fails:** with the local database, the explorer, courses, simulations, missions, sky calendar and community still work. Most live data shows its last saved copy. COSMO needs the internet.

## If something goes wrong

| Message | What to do |
| --- | --- |
| The Cosmos Connect server isn't responding | Start the backend in window 1 |
| Port 4000 is busy, or the local database is already open | Close the other backend window |
| Check MONGODB_URI | Check the Atlas password and Network Access, or empty `MONGODB_URI` to use the local database |
| The AI provider rejected the key | Copy the key again, with no spaces |
| COSMO has reached its free limit | Wait a minute |

## Checks

```bash
npm --prefix backend test
```

```bash
npm --prefix frontend run build
```

## Documents

- [Project plan](docs/PROJECT_PLAN.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Database schema](docs/DATABASE_SCHEMA.md)
- [API documentation](docs/API_DOCUMENTATION.md)
- [Development roadmap](docs/DEVELOPMENT_ROADMAP.md)
