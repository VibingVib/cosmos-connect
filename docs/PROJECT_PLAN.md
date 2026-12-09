# Cosmos Connect: project plan

**Tagline:** Explore Beyond. Discover Within.

Cosmos Connect is a space exploration, astronomy learning and community platform. People explore a 3D solar system, take courses, ask an astronomy assistant, follow live space data and talk to other enthusiasts.

## Starting point

- The project folder was empty on 7 December 2026, so nothing existing was replaced.
- The demo is on 8 December 2026. Scope is ordered by what matters most in a demo.

## Decisions

| Topic | Decision | Reason |
| --- | --- | --- |
| Images | NASA images plus custom graphics | Realistic, and easy to replace with your own photos later |
| Database | MongoDB Atlas | Free, and works once deployed |
| Database fallback | Project-local MongoDB in development when no Atlas address is set | The demo still runs without internet access to Atlas |
| AI | Any OpenAI-compatible provider, Groq by default | Free plan, and switching to OpenAI only changes settings |
| Sessions | Signed JWT in an httpOnly cookie | Page scripts cannot read it |

## Scope for the demo

| Module | Included | Left for later |
| --- | --- | --- |
| 1 Landing | Hero, features, planets, picture of the day, missions | |
| 2 Accounts | Register, login, profile, interests, dashboard | Password reset by email |
| 3 Explorer | 3D solar system, info panels, comparison, scale levels | Detailed moon surfaces |
| 4 Academy | Courses, lessons, quizzes, progress, certificates | Video lessons |
| 5 COSMO AI | Three modes, saved conversations, practice quizzes, limits | Source retrieval |
| 6 Live data | Picture of the day, asteroids, ISS, space weather | |
| 7 Simulations | Gravity and orbits, black hole, eclipses, weight, distance | |
| 8 Missions | Curated missions, ISRO section, upcoming launches | |
| 9 Discovery | News with sources, search, bookmarks | Reading history |
| 10 Sky calendar | Moon phases, eclipses, meteor showers, location | Email reminders |
| 11 Community | Posts, comments, likes, follows, reports | Photo uploads |
| 12 Rewards | XP, streaks, badges, leaderboard | Unlockable rewards |
| Admin | Statistics, user roles, report review | Editing courses and missions in the browser |

Also left for later: knowledge graph, astronaut journey, Socket.IO, Redis and Cloudinary.
