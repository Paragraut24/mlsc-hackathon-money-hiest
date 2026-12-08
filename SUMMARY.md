# Vault Protocol website

This is the first project summary. The homepage and timeline use the selected Heist Poster direction, with cream paper, vermilion ink, and original illustrations.

## Visitor experience

The homepage opens at the police perimeter and follows the crew through the frozen lobby, three developer workstations, and the prize room. On desktop, sticky scenes cover each other as the artwork zooms with scroll progress. Mobile visitors read the scenes as stacked panels. Reduced-motion preferences disable the zoom and ambient animation.

The timeline places five illustrated cards and a red thread on a wooden-framed greenboard. The camera interpolates between card centers, pauses at each milestone, and returns to the entire board. The links and milestone descriptions are available without animation.

Challenges include an agentic message-sorting exercise, an invented ticket machine to reverse engineer, and a creative coding track. The site also includes team registration, sponsorship information, an organizer contact form, and a participant handbook. The dates, team rules, and briefs are proposed. Venue, prizes, and sponsors need organizer confirmation.

## Forms and storage

The registration and contact forms POST to the shared handler in api.mjs. It validates fields, limits input size, and accepts same-origin JSON submissions. A registration is keyed by normalized contact email. Retries of the same request return success without recording a second submission. Conflicting registrations receive an instruction to contact the organizers. Contact messages use separate request IDs. Forms clear only after the server acknowledges a write.

The hosted Worker uses private object storage bound as BUCKET. Organizers with storage access can read the registrations/ and messages/ prefixes. Submission confirmations acknowledge storage. The site does not send email notifications.

## Local use

With Node 22.13 or later, run npm start from this folder and open http://127.0.0.1:3000. The local server stores submissions in .data/submissions.sqlite, outside the public directory. No package installation is required. npm run build packages the hosted Worker. npm test runs the form cases in tests/forms.test.mjs.

## Implementation notes

The project began without application files or previous summaries. The Sites helper scripts were unavailable in this workspace, so the build script assembles the deployment artifact from the same authored pages, fonts, and artwork used locally. The local and hosted entry points share one submission handler.

Source syntax, page destinations, section anchors, and packaged assets are checked statically. The app, browser flows, and form tests were not run, following the project instructions.

## Timeline rebuild · 2026-12-09

The earlier timeline enlarged the entire board image and repeatedly measured each phase during scrolling. The replacement builds the wall, wooden frame, lamp, green surface, red thread, and paper details as separate HTML and CSS layers. Five photos are placed into shuffled, spaced slots on each load. The thread and milestone descriptions retain the chronological sequence.

A scroll controller caches the position of each milestone when the layout changes. It eases between scroll positions and moves, rotates, and lifts the individual photo cards as their milestones pass. The background stays at the same size. At the final milestone summary all five cards return to the board. Reduced motion keeps the cards pinned and offers the same links and dates.

## Timeline video reference

The reference opens on a wide shot of a framed pinboard, follows red thread past close-ups of pinned photos and plans, and ends on the full board. The new timeline uses that sequence with Vault Protocol's own photos, a CSS floor plan and street map, a checklist, and a pinned timetable. The camera now follows each card's position instead of pulling cards away from the board. It eases into and out of the close-ups and briefly widens between milestones. The reference video is omitted from the published assets.
