# Guide: Corner Café website

> **Version:** v1.1 · **Date:** 2026-03-11 · **Status:** v1 approved by Sam on 2026-03-10; v1.1 adds the review fixes (section 7)
> There is only one current guide: this one.

## 1. Idea and audience
**What it is:** a one-page website for Corner Café with the menu, opening hours, a map and a booking form. A booking lands in a shared sheet and Sam gets a message on the phone with the details and a "call back" link.
**Who it is for:** 1) neighbours who want to book a table for the weekend brunch; 2) Sam, who today takes bookings by phone while serving.
**What it is NOT:** no online payment, no customer accounts, no loyalty points, no delivery.

## 2. Goal and how we will know it works
| Measure | How it is checked | Minimum |
|---|---|---|
| A booking reaches Sam's phone | End-to-end test with a test booking | under 60 s |
| Form works on a phone | Manual check on Android and iPhone, screenshots in `HARNESS.md` | both pass |
| No booking above 6 people or outside opening hours | Automated tests on the validation | 100% |
| Page weight | Lighthouse | under 500 KB, performance ≥ 90 |
| Cost | — | €0 per month |

## 3. How it works
- Static HTML/CSS page; the form posts to a small serverless function.
- The function validates (date, time inside opening hours, 1–6 people, phone format), appends a row to the bookings sheet and sends Sam a message.
- Spam: honeypot field plus a rate limit per IP.
- Privacy: short notice next to the form; bookings older than 3 months are deleted by a weekly job.

## 4. Phases
| Phase | What it includes | Done when… | Status |
|---|---|---|---|
| 0 · Decide | Sam answers section 5 | Guide approved | ✅ done |
| 1 · Page | Menu, hours, map, photos | Lighthouse ≥ 90 on mobile | ✅ done |
| 2 · Booking form | Form, validation, sheet, message to Sam | Test booking reaches the phone in < 60 s | in progress |
| 3 · Launch | Domain, privacy notice, cleanup job. **Publish with Sam's yes** | Live and announced on the café's window | pending |

Checklist: `HARNESS.md`.

## 5. Open questions (decided on 2026-03-10)
1. Online payment? No.
2. Maximum group size? 6; bigger groups call.
3. Message channel to Sam? The messaging app Sam already uses on the phone.

## 6. Risks
- Sam misses a message during a busy shift → bookings also stay in the sheet, and a daily summary arrives at 7:30.
- Spam bookings → honeypot + rate limit; Sam can mark a row as spam.

## 7. Review before building (2026-03-11)
An independent review found 4 issues, all fixed in v1.1:
1. Opening hours lived in two places (page and validation) → one `hours.json` read by both.
2. No plan for public holidays → open question added to the inbox (Codex, 2026-03-12).
3. The rate limit would block the café's own Wi-Fi when staff test it → allow-list for the café's network.
4. "Delete after 3 months" had no owner → weekly job, logged in the sheet.

## Version history
- v1.1 (2026-03-11): review fixes (section 7).
- v1 (2026-03-10): first version; approved by Sam the same day.
