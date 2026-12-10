# Project brief

## Purpose

Build a static, mobile-first React SPA for two private Christmas events sharing the same date, venue, and core details. One page resolves the event variant from query parameters; the site has no RSVP backend or authentication.

## Approved behavior

- `evento=1` selects Anderson's 30th birthday; `evento=2` selects the Novena Navideña Bailable.
- `para` personalizes the invitation and takes priority over `nombre`; if `para` is blank, use `nombre`.
- Normalize whitespace and Unicode; names over 80 code points fall back to generic invitation copy.
- Missing or invalid event parameters show a generic invitation.
- The instruction to bring Christmas food or a drink is exclusive to Event 2.
- WhatsApp and Google Calendar links are generated from the selected event data. Joining a WhatsApp group is not an RSVP.
- Countdown states are `before`, `during`, and `after`, with no negative time values.
- The shared music experience contains an official DJ timetable, WAYNE closing set, and a client-only Live Now status based on the configured schedule.
- The Hero provides direct access to Live Now and resolves pending music animations before smooth scrolling.
- Keep the page indexable. Static query parameters do not provide privacy or access control.
- Do not configure hosting or deploy until explicitly approved.

## Shared event details

- Saturday, December 19, 2026 at 09:00 through Sunday, December 20, 2026 at 00:40.
- Time zone: `America/Bogota`.
- Address: Cl. 89a #21-31, Bogotá.
- Christmas theme, live DJs, Colombian barbecue, and the dress code “Tu mejor outfit navideño.”
- Event 2 guests bring a Christmas food or drink to share.
- Music schedule: 13 sets from IVAN DJ at 09:00 through WAYNE at 23:00-00:40, including three B2B sets.
- WAYNE is the special closing performance with pyrotechnics.
- Live Now is an informational schedule status, not an audio/video stream or proof of the currently performing artist.

## Technical and visual direction

- Start from scratch with React, TypeScript strict mode, Vite, Sass / SCSS Modules, and a proportionate Clean Architecture.
- Centralize shared and variant event data; group presentation by feature. Do not use Atomic Design.
- Use the proposed dark-green, cranberry, gold, ivory, and lime palette and typography as the starting direction.
- The visual composition uses a shared immersive hero, with event-specific accents: more red and gold for Event 1; more green and gold for Event 2. Avoid the tropical scrapbook style of the reference project.
- No Figma reference was supplied. Use system font fallbacks until local WOFF2 font assets are provided; do not load external font URLs.
- Request other assets when their implementation phase approaches; do not use unapproved external or generated assets.
- The closing set uses CSS/SVG-like decorative effects and no official WAYNE image or logo.

## Reference

The user-supplied November Fest project was inspected as a read-only reference for centralized data, testable use cases, mobile behavior, and accessibility. Do not reuse its tropical scrapbook style, Atomic Design structure, or unrelated features.
