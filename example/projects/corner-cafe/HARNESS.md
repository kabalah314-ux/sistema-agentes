# Harness: Corner Café website

> `[x]` = done and verified, with how. No phase starts with a box open in the previous one.

## Phase 1 · Page
- [x] 1.1 Menu, hours and map sections · verify: rendered at 375 px and 1280 px, screenshots in `assets/checks/`
- [x] 1.2 Photos compressed (WebP, under 120 KB each) · verify: `ls -lh assets/img`
- [x] 1.3 Phase check: Lighthouse ≥ 90 on mobile · verify: Lighthouse report 2026-03-11, score 96

## Phase 2 · Booking form
- [x] 2.1 `hours.json` as the single source of opening hours · verify: page and validation both import it
- [x] 2.2 Validation: date, hours, 1–6 people, phone · verify: `npm test` → 14/14 green
- [x] 2.3 Append row to the bookings sheet · verify: test booking row visible in the sheet
- [ ] 2.4 Message to Sam's phone with details and call-back link · verify: message received
- [ ] 2.5 Phase check: test booking reaches the phone in < 60 s · verify: timestamps in the sheet and on the phone
- [ ] 2.6 Android and iPhone checks · verify: screenshots

## Phase 3 · Launch (with Sam's yes)
- [ ] 3.1 Privacy notice next to the form
- [ ] 3.2 Weekly job deleting bookings older than 3 months · verify: dry run lists the right rows
- [ ] 3.3 Domain and publish · verify: live URL, test booking from a phone

## Found while building
- Public holidays: guide says "every day", menu says "closed on public holidays". Asked Sam via the inbox (2026-03-12).
