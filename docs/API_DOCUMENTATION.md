# API documentation

Base address: `http://localhost:3000/api/v1`. The frontend forwards requests to Express on port 4000.

## Format

```json
{ "success": true, "data": {}, "meta": {} }
```

```json
{ "success": false, "error": { "code": "INVALID_INPUT", "message": "Enter a valid email address.", "details": [{ "field": "email", "message": "Enter a valid email address." }] } }
```

`meta` and `details` appear only when they're needed.

Signing in sets an httpOnly cookie named `cosmos_session` that lasts seven days. **Access** below is Everyone, Member (signed in), Staff (moderator or admin) or Admin.

| Status | Meaning |
| --- | --- |
| 400 | The input isn't valid |
| 401 | Sign in first |
| 403 | Not allowed |
| 404 | Not found |
| 409 | Already exists |
| 429 | Too many requests, or today's COSMO limit is used |
| 503 | An outside service isn't available or isn't set up |

**Limits**

| Requests | Limit |
| --- | --- |
| All | 300 a minute |
| Register and login | 20 in 15 minutes |
| Posting and editing | 20 a minute |
| COSMO | 8 a minute, plus the daily limit |

## Accounts

| Method and path | Access | Input | Purpose |
| --- | --- | --- | --- |
| POST `/auth/register` | Everyone | name, username, email, password (8 or more characters) | Create an account and sign in |
| POST `/auth/login` | Everyone | email, password | Sign in |
| POST `/auth/logout` | Everyone | | Sign out |
| GET `/auth/me` | Everyone | | Current member or null |
| PATCH `/users/me` | Member | name, bio, interests, level (all optional) | Update profile |
| GET `/users/me/dashboard` | Member | | Courses, activity, badges, recommendations |
| GET `/users/leaderboard` | Everyone | | Members with the most XP |
| GET `/users/:username` | Everyone | | Public profile |
| POST `/follows/:id` | Member | | Follow or unfollow |

## Learning

| Method and path | Access | Input | Purpose |
| --- | --- | --- | --- |
| GET `/courses` | Everyone | | All courses |
| GET `/courses/:slug` | Everyone | | Lessons and quiz questions, without answers |
| POST `/courses/:slug/enroll` | Member | | Start a course |
| GET `/courses/certificates/:certificateId` | Everyone | | Check a certificate |
| POST `/lessons/:id/complete` | Member | | Finish a lesson |
| POST `/quizzes/:id/attempts` | Member | answers (numbers) | Mark a quiz on the server |
| GET `/quizzes/daily` | Everyone | | Today's question |
| POST `/quizzes/daily` | Member | answer | One try a day |
| GET `/progress` | Member | | Enrolments and progress |
| GET `/achievements` | Everyone | | Badges, with XP values in `meta.xp` |

## COSMO AI

| Method and path | Access | Input | Purpose |
| --- | --- | --- | --- |
| GET `/cosmo-ai/status` | Member | | Whether COSMO is connected, and questions left |
| GET `/cosmo-ai/conversations` | Member | | Saved chats |
| POST `/cosmo-ai/conversations` | Member | mode | New chat |
| GET `/cosmo-ai/conversations/:id` | Member | | Messages in your own chat |
| DELETE `/cosmo-ai/conversations/:id` | Member | | Delete your own chat |
| POST `/cosmo-ai/conversations/:id/messages` | Member | content (up to 2,000 characters), mode | Ask a question |
| POST `/cosmo-ai/quiz` | Member | topic, level | Five practice questions |

Failed questions aren't counted against the daily limit.

## Space

| Method and path | Input | Source | Kept for |
| --- | --- | --- | --- |
| GET `/space-data/apod` | | NASA Picture of the Day | 1 hour |
| GET `/space-data/near-earth-objects` | | NASA NeoWs | 2 hours |
| GET `/space-data/iss` | | Calculated from CelesTrak orbit data | Orbit data: 6 hours. Position: always new |
| GET `/space-data/weather` | | NOAA | 5 minutes |
| GET `/space-data/exoplanets` | | NASA Exoplanet Archive | 1 day |
| GET `/space-data/launches` | | Launch Library 2 | 30 minutes |
| GET `/space-data/news` | page, q | Spaceflight News API | 15 minutes |
| GET `/space-data/sky` | year, month, lat, lon | Calculated with Astronomy Engine | |
| GET `/celestial-objects` | | Database | |
| GET `/missions`, `/missions/:slug` | | Database | |
| GET `/search` | q (2 to 80 characters) | Database and news | |

Everyone can use these. Responses from outside sources include `meta.fetchedAt`, `meta.source` and `meta.stale`. When a source fails, the last good copy is sent with `stale: true`.

## Community

| Method and path | Access | Input | Purpose |
| --- | --- | --- | --- |
| GET `/posts` | Everyone | page, space, q, feed (all, following) | List posts |
| GET `/posts/:id` | Everyone | | Post and comments |
| POST `/posts` | Member | space, title, body | Create |
| PATCH `/posts/:id` | Author | space, title, body | Edit |
| DELETE `/posts/:id` | Author or staff | | Delete |
| POST `/posts/:id/like` | Member | | Like or unlike |
| POST `/comments` | Member | post, parent (optional), body | Comment or reply |
| DELETE `/comments/:id` | Author or staff | | Delete |
| POST `/reports` | Member | targetType, targetId, reason | Report a post or comment |

## Saved items

| Method and path | Access | Input | Purpose |
| --- | --- | --- | --- |
| GET, POST `/bookmarks` | Member | kind, refId, title, url | List, or save and unsave |
| GET, POST `/collections` | Member | name | List or create |
| POST `/collections/:id/items` | Member | bookmark | Add or remove an item |
| DELETE `/collections/:id` | Member | | Delete a collection |
| GET `/notifications` | Member | | Recent notifications |
| POST `/notifications/read` | Member | | Mark all as read |

## Admin

| Method and path | Access | Input | Purpose |
| --- | --- | --- | --- |
| GET `/admin/stats` | Staff | | Totals and 14 days of activity |
| GET `/admin/reports` | Staff | | Open reports |
| POST `/admin/reports/:id` | Staff | decision (removed, dismissed) | Close a report |
| GET `/admin/users` | Admin | page | Members |
| PATCH `/admin/users/:id` | Admin | role, suspended | Change another member's access |

## Health

GET `/health` returns `{ "status": "ok" }`.
