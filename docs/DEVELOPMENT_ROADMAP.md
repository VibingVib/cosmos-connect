# Development roadmap

A box is ticked only after the feature has been run and checked.

- [x] **Phase 0: Planning.** Folder inspected, data sources checked, documents written
- [x] **Phase 1: Foundation.** Logo, design system, navigation, landing page
- [x] **Phase 2: Accounts.** Register, login, profile, dashboard
- [x] **Phase 3: Academy.** Courses, lessons, quizzes, progress, certificates
- [x] **Phase 4: Live data.** Picture of the day, asteroids, ISS, space weather
- [ ] **Phase 5: COSMO AI.** Chat, modes, history and practice quizzes are built and checked with a stand-in server. Real answers still need a check once an AI key is added
- [x] **Phase 6: 3D explorer.** Solar system, information panels, comparison, scale levels
- [x] **Phase 7: Simulations and missions**
- [x] **Phase 8: Community.** Posts, comments, likes, follows, reports
- [x] **Phase 9: Rewards and search**
- [x] **Phase 10: Admin**
- [x] **Phase 11: Testing and run guide**

## Checked on 7 December 2026

- 14 backend tests pass
- Both projects build for production
- A clean copy installs, starts and fills its database by following the README
- In the browser: register, login, lessons, quiz, certificate, daily challenge, saving, collections, posts, replies, reports, moderation, suspension and search
- No page scrolls sideways at phone width (375 pixels)
- After the colour and font redesign: text contrast on the opening view of each page, on a computer and a phone. The error page, COSMO answers and the admin Reports and Members tabs were not opened

Not checked yet: a real AI key, a real Atlas cluster, real phones, and browsers other than the one built into the Claude app.

## Checked on 8 December 2026, after the animations were added

- 14 backend tests pass and both projects pass their type checks. The frontend builds for production
- The public pages at 1366 and 375 pixels wide: no sideways scroll, page errors or contrast problems found. The home page also at 320, 768, 1024 and 1920
- Home page in Chrome on an Apple M2: about 60 frames a second at rest and no stutter while scrolling
- Dragging Mars, the planet buttons, pausing and playing animations, reduced motion, and the XP burst after a daily challenge

Not checked: real phones, Safari, Firefox and slower computers.

## Checked on 8 December 2026, after the black and white redesign

- 15 backend tests pass and both projects build for production
- Public and signed-in pages at 1366 and 390 pixels wide: no sideways scroll, page errors or contrast problems found
- Home page text measured against the Milky Way behind it at 1366, 1920, 768 and 390: at least 5.9 to 1. In narrow windows a planet can pass behind the text for a moment while scrolling, which lowers it
- Home page in Chrome on an Apple M2: about 60 frames a second while scrolling
- Explorer: opening objects, comparing, closing, and going back and forth to the home page
- Explorer with WebGL turned off: all 30 objects open from the list
- Picture of the Day from NASA's new service

Not checked: a real AI key, real phones, Safari, Firefox and slower computers.

## After the demo

- [ ] Deploy to Vercel and Render
- [ ] Photo uploads with Cloudinary
- [ ] Live notifications with Socket.IO
- [ ] Knowledge graph and astronaut journey
- [ ] Course and mission editing in the admin area
- [ ] Password reset and event reminders by email
