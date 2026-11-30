# Amlak OS v2: design system and build plan

## Problems with v1 (JD review, 30 Nov 2026)
- Type looked blurry and broken: fractional sizes (12.5px, 13.5px) render soft on Windows; Inter came from Google Fonts with a fallback to SF Pro that Windows does not have.
- Screens explained themselves in sentences, showed partner logos and compliance claims everywhere, and exposed internal journey tracks to customers.
- Flows were single screens; real products split each task into steps.
- Visual design was flat next to Fasset Infinity: no phone stage, no motion, little depth.

## Decisions
- Type: Inter Variable with the optical size axis, self-hosted (@fontsource-variable/inter/opsz.css). Arabic: IBM Plex Sans Arabic. Numbers and references: JetBrains Mono. Integer sizes only: 11, 12, 13, 14, 15, 16, 17, 20, 24, 28, 34, 40, 48.
- Theme: dark first, Amlak night green canvas (#020c0b to #0a1714), Amlak gold (#DFC42B) as the accent, Amlak green (#0C653A, bright #19a463 on dark) as the brand action colour. Light theme kept for workspaces.
- Language: English and Arabic, toggled in the presenter bar and in the app profile; dir=rtl with logical spacing (ms, me, ps, pe, start, end).
- Customer views (buyer, tenant, owner, investor, overseas): an iOS-style app on a phone stage, with a side panel holding the persona, device and language switches. Full screen on a phone.
- Workspace views: night side rail, slim top bar, dense data, multi-step sheets for every action, no explanatory subtitles.
- Copy: titles and labels only. Numbers carry their unit. Badges are icons with a tooltip.

## Build order
1. Foundations: fonts, tokens, i18n, phone stage, new shells.
2. Amlak app (phone): sign-in with UAE Pass, home per persona, search with map and filters, property page, viewing and offer, mortgage pre-approval wizard and tracker, deal room, rent and Ejari, owner wallet, invest marketplace and buy flow, trading, portfolio, wallet, profile.
3. Amlak Pro: lead inbox with conversation, pipeline board, listing manager with quality score, listing wizard, viewings calendar, deals, performance.
4. Bank workspace: pipeline with SLA, loan file (applicant, income, bureau, property, conditions, decision), offer letter.
5. Developer: inventory grid, unit hold and booking, collections, escrow, broker channel.
6. Console and supervisory views: restyle, remove explanatory copy, live visuals.
7. Remaining partner workspaces: restyle and remove copy.

## Status, 30 Nov 2026
- Done: 1, 2, 3 (lead inbox and pipeline), 4 (queue, loan file, decision, offer letter), 5 (stack plan with hold and reserve), and the copy pass on 6 and 7 (header subtitles removed across every workspace).
- Every role and every Amlak app screen loads without runtime errors in English and Arabic (smoke test across 35 roles).
- Next: listing wizard with quality score and viewings calendar in Pro; collections and escrow releases for developers; live visuals in the console; Arabic for workspaces.
