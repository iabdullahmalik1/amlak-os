# Amlak OS: live test, 30 Nov 2026

## Method
An automated browser pass (Chrome, Playwright) visited 356 screens: every role and every navigation item in the platform views (35 roles, 211 screens), 21 app screens for each of five customer personas, all 19 team console modules, plus phone-size, light-theme and Arabic samples. On each screen it recorded page errors, console errors, page-level horizontal overflow, raw values in the text (NaN, undefined, [object Object]), broken local images and empty screens, then clicked up to 12 visible controls and recorded any error a click raised. No email was sent: the code service was blocked and sessions were written directly. Screenshots of the first screen of every role, every app screen and every console module were reviewed by eye.

## Result
No page or console errors on load in any of the 356 screens; no raw values; no page-level overflow; one click error. The defects are in behaviour and quality rather than crashes.

## Defects
| # | Where | Finding | Severity |
|---|---|---|---|
| 1 | App, every screen | On first load and after sign-in the screen slides in twice, leaving a ghost copy beside the title ("et Wallet", double Arabic titles). Cause: the transition key includes the role, which is set after the first render. | High |
| 2 | App | Blank screens: verification status for a customer without a file, bank offers without a case. Weak empty states: Properties shows AED 0 tiles for a non-owner; Your deals says "Nothing here yet" with no action. | High |
| 3 | App stage, desktop | The live activity panel shows only above 1536 px, so at common laptop widths the right third of the stage is empty. | Medium |
| 4 | App, Arabic | Wallet total and currency rows keep Latin AED formatting while the rest of the screen is Arabic. | Medium |
| 5 | App, token page | The share button does nothing; a click on the asset page raised a storage access error in a detached document. | Low |
| 6 | Platform views | Nine partner workspaces (valuer, trustee, supplier, takaful, escrow, payroll, consultant, issuer, fund administrator) share one home template with "No completed journeys yet". Nine Amlak team roles share one console home. | Medium |
| 7 | Console, phone width | Tab rows and the token strip scroll sideways with no edge fade or hint. | Low |
| 8 | All | When remote photos fail, the same six local photos repeat everywhere. | Low |

## Gaps against the brief
1. The demo and the product share the root address; there is no public Amlak website.
2. No video anywhere; motion is mostly fades and slides; no scroll-driven or cursor-driven scenes.
3. Icons are one stroke weight with no duotone or brand treatment; many controls give no press feedback.
4. No AI assistant and no AI features; no social features (stories, reels, community, sharing, invites).
5. The ten effects in the reference reel are absent: liquid cursor reveal, 3D page flythrough, object click momentum, particle disintegration, genie scroll, 3D product flip, hyperspace tunnel, clip-path reveal, cylinder carousel, agentic build.

## Decisions
- Four addresses: the public site at `/`, the demo with the stakeholder picker at `/demo/`, the Amlak app at `/app/`, the team console at `/team/`. The demo stays a presentation tool; the app and console stay products.
- The reference effects go on the public site, where they serve a story. The app and console get fluid motion and micro-interactions, not spectacle: they are tools used daily.
- Video: cinematic clips are rendered from the project's own Dubai photography and served locally, so they always load. Licensed drone footage can replace them file for file.
- AI features run on the platform's own data through a local intent engine, labelled Amlak AI. A model endpoint can be set in `public/config.js` later; nothing claims a model that is not connected.
