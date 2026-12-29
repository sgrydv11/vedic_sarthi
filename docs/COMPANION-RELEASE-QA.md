# Avantika release 23 QA

Published 29 December 2026. The public site is [Avantika](https://avantika-ujjain-live.sagar-yadav-9356.chatgpt.site/). This review covers the companion milestone and regressions in the shared web, database and Android code.

| Check | Method and evidence | Result |
|---|---|---|
| Public release identity | Before deployment the public catalog had no companion object, its companion asset returned 404, and the public report feed returned 401. Repeated the same requests after deployment. | The catalog included companion content and 10 published blogs. The asset and reviewed report feed both returned 200. |
| Customer password login | Registered a synthetic customer on the live site, signed in, read the session using the returned cookie, tried the staff moderation endpoint, signed out and read the session again. | Correct account retrieved, staff request denied with 403, guest session restored. The production test account is `release-qa-5d512d8715@example.test`. |
| Staff login and permissions | Isolated database. Tested registration invites, fresh admin login, guest/devotee/pandit moderation access, superadmin first-login password change and creation of another administrator. | Passed. Public Google sign-in is disabled. A live staff credential was not exercised. |
| Database migrations | Applied all four hosting migration files in journal order to a fresh SQLite database. Compared column metadata for every local application table. Exercised the built hosting adapter with a SQLite-backed D1 test binding. | Matched. Companion moderation uses existing `managed_catalog` rows with section `lost-found`. Accounts and sessions use `users` and `sessions`. No new table required for this release. |
| Moderation and persistence | Submitted an incomplete form and a valid report. Read the stored row using a second database connection. Approved and rejected the report and repeatedly checked guest visibility and contact fields. | Pending, approved and rejected states persisted. Only approved reports appeared publicly. Reporter contact fields were excluded. SQLite integrity and foreign-key checks passed on the test database. |
| Manual browser flows | Opened guide and history details, preset and custom planning, an unknown route, a checklist after reload, weather during provider failure, and Lost & Found submission. Registered, signed out, signed in again and reloaded the signed-in page. | Retested the broken detail links and false submission error. The report now shows a receipt, the local checklist persists, and weather has an unavailable message. |
| Booking and catalog regressions | Ran the existing API flows with isolated accounts. Covered pooja fulfillment, tour and stay requests, competing reservations, operations access, catalog edits, photos, library and blogs. | Passed. Added assertions for homepage publication, draft visibility and deletion of a sample blog. |
| Forecast and connectivity fallbacks | Supplied a valid provider response, an empty response, a provider error and a disconnected provider to the built hosting handler. Exercised the missing-database-binding response. | Valid observation displayed in API output. All three provider failures produced an empty forecast with an unavailable flag. Missing database binding returned 503. |
| Android delivery | Rebuilt with the existing signing identity. Verified v2 and v3 signatures, ZIP integrity, corrected host in native bytecode and matching embedded UI, styles and companion JSON. Compared the public download digest with the local APK. | Matched SHA-256 `D8EE148C4D08EF649F62B1AA329CB4614BA29A9B58422396ACB18827AD2ED05F`. Physical device installation, touch layout and WebView behavior remain unverified. |

## Comparison with the Simhasth implementation plan

| Planned experience | Current release | Remaining acceptance work |
|---|---|---|
| Calendar, editorial guides, history, news and gallery | Public companion routes and bundled content | Staff content editing, source/freshness review for every record, full Hindi coverage |
| Trip planner | One-to-three-day plans, pace and starting point | Plans up to ten days, travel party and dates, durable private sharing |
| Map and help | Places, directions and emergency contact actions | Interactive map, full accessibility metadata and device-tested SOS location sharing |
| Lost & Found | Guest submission, staff review, public approved reports | Expiry, access-controlled photos and retention workflow |
| Weather and checklists | Weather endpoint with fallback, device-local checklist | Independent verification of live provider accuracy and broader offline device testing |
| Business directory and operations | Existing managed service catalog and booking operations | Business onboarding, verification, lead ownership and lead dashboard |

## Repeatable tests

From `app`, run `node --test` on a Node version with `node:sqlite`. The runner reports three passing tests, including the nested moderation scenario. The tests create temporary databases and a temporary hosted bundle. Production database integrity was not inspected directly. Production checks used public endpoints and one synthetic account. Third-party video availability, Google OAuth, notifications and astrological accuracy were outside the passing results.
