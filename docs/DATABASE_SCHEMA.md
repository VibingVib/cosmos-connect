# Database schema

MongoDB with Mongoose. The models are in `backend/src/models`. Every document has an `_id`. Collections marked **T** also have `createdAt` and `updatedAt`.

```mermaid
erDiagram
  User ||--o{ Enrollment : starts
  Course ||--o{ Lesson : contains
  Course ||--|| Quiz : has
  Course ||--o{ Enrollment : has
  User ||--o{ QuizAttempt : makes
  Quiz ||--o{ QuizAttempt : receives
  User ||--o{ LearningActivity : earns
  User ||--o{ UserAchievement : unlocks
  Achievement ||--o{ UserAchievement : given
  User ||--o{ Post : writes
  Post ||--o{ Comment : has
  Comment ||--o{ Comment : replies
  User ||--o{ Report : files
  User ||--o{ Follow : follows
  User ||--o{ Bookmark : saves
  User ||--o{ CosmicCollection : owns
  CosmicCollection }o--o{ Bookmark : groups
  User ||--o{ Notification : receives
  User ||--o{ Conversation : opens
  Conversation ||--o{ Message : contains
  User ||--o{ AiUsage : uses
```

## People

| Collection | Fields | Indexes |
| --- | --- | --- |
| **User** T | name, username, email, passwordHash, role (user, moderator, admin), suspended, bio, interests[], level, xp, streak, longestStreak, lastActiveDay | username unique, email unique, xp, text on name and username |
| **Follow** T | follower → User, following → User | follower + following unique, following |
| **Bookmark** T | user → User, kind (article, object, mission, post, course), refId, title, url | user + kind + refId unique |
| **CosmicCollection** T | user → User, name, bookmarks[] → Bookmark | user |
| **Notification** T | user → User, text, url, read | user + createdAt |

`email` and `passwordHash` are left out of queries unless the code asks for them.

## Learning

| Collection | Fields | Indexes |
| --- | --- | --- |
| **Course** T | slug, title, category, level, summary, image, order | slug unique, text |
| **Lesson** | course → Course, order, title, minutes, body[], keyIdea, source {label, url} | course + order unique |
| **Quiz** | course → Course, passMark, questions[] {text, options[], answer, explanation} | course unique |
| **QuizAttempt** T | user → User, quiz → Quiz, answers[], score, passed | user + quiz + createdAt |
| **Enrollment** T | user → User, course → Course, completedLessons[] → Lesson, completedAt, certificateId | user + course unique |
| **LearningActivity** T | user → User, key, kind, label, xp, day | user + key unique, user + createdAt |
| **Achievement** | key, name, description, icon, metric, target, order | key unique |
| **UserAchievement** T | user → User, achievement → Achievement | user + achievement unique |

The unique `user + key` on LearningActivity stops one action from earning XP twice, even when two requests arrive together.

## Community

| Collection | Fields | Indexes |
| --- | --- | --- |
| **Post** T | author → User, space, title, body, likes[] → User, commentCount, hidden | author, space + createdAt, text |
| **Comment** T | post → Post, author → User, parent → Comment or null, body, hidden | post + createdAt |
| **Report** T | reporter → User, targetType, targetId, reason, status (open, removed, dismissed), reviewedBy → User | status + createdAt, reporter + target unique |

Moderators hide content by setting `hidden`. The text stays in the database for review.

## Space

| Collection | Fields | Indexes |
| --- | --- | --- |
| **CelestialObject** | slug, name, kind, summary, facts[], texture, color, parent, radiusKm, distanceAu, orbitDays, dayHours, gravity, moons, tempC, tilt, order | slug unique, text |
| **Mission** | slug, name, agency, destination, launchDate, status (completed, ongoing, partial, check), summary, objectives[], spacecraft, timeline[], image, source | slug unique, agency + launchDate, text |
| **DataCache** | key, data, fetchedAt | key unique |

A mission with the status `check` tells visitors to look at the agency's page, because no recent report was found.

## COSMO AI

| Collection | Fields | Indexes |
| --- | --- | --- |
| **Conversation** T | user → User, title, mode (beginner, student, expert) | user + updatedAt |
| **Message** T | conversation → Conversation, role (user, assistant), content | conversation + createdAt |
| **AiUsage** | user → User, day, count | user + day unique |

API keys are never stored in the database.

## Starting content

`backend/src/data/seed.ts` runs each time the backend starts. It adds or updates courses, lessons, quizzes, badges, objects and missions. It doesn't touch accounts, posts or progress.
