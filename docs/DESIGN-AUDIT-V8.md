# Amlak OS design audit and question list (v8)

Prepared by DAO Proptech Consultants, 15 Dec 2026. Internal.

This file is the standard every screen of the app, the team console and the website is checked against. Each redesign in v8 traces to a numbered question or finding here.

## 1. Who uses it

| Surface | Persona | What they come to do | What they must never feel |
|---|---|---|---|
| App | New resident (first week in Dubai) | Find a home to rent, verify once, pay rent | Lost in finance or investment screens before they need them |
| App | Overseas investor | Understand Property Share, buy shares from AED 500, see rent arrive | That it is a crypto product or a residency route |
| App | Tenant | Pay rent, raise a request, renew | Buried in a list of twelve identical payments |
| App | Owner or landlord | List a home, see the tenant pay, offer shares in it | Unsure what Amlak checked and when |
| App | Buyer | Search, book a viewing, make an offer, follow each step to the keys | Pushed into finance as the first thing on Home |
| Console | Operations analyst | Clear the day's queue: approvals, checks, stuck deals | Hunting across menus for what needs them |
| Console | Compliance officer | Decide verification cases, screen, report | Deciding without the evidence on the same screen |
| Console | Venture head | See revenue, gate progress and risks for one venture | A wall of numbers with no comparison or target |
| Console | Care agent | Answer the customer with their full context | Switching tools to see the deal behind the question |
| Console | Partner manager | Connect, monitor and fix integrations | A logo grid that does not say what is live or broken |
| Site | Visitor, investor or Board member | Understand what Amlak OS is in one scroll, then open the app | Reading paragraphs to find out what is on offer |

## 2. Principles taken from the research

1. A tab bar navigates; it does not act. Three to five tabs, concrete names, and badges only for what needs attention. (Apple HIG, tab bars)
2. One primary number and one primary action per screen. Fintech home screens lead with the balance and keep Add money and Pay one tap away. (Revolut, Cash App analyses)
3. Teach at the moment of need, in short steps the person opens themselves. Deck-of-cards tutorials pushed at launch are skipped and forgotten. (Nielsen Norman Group; Markswebb on micro-learning)
4. Explain a new product with a familiar analogy. Stake explains fractional property as buying shares in a company where the company is a property. (Stake founders, Entrepreneur ME)
5. Trust signals sit on the card, with a time: Bayut shows when a listing was last checked; Property Finder marks verified listings. (Bayut TruCheck; Property Finder)
6. The listing card is the product: photo carousel with dots, save heart top right, one label top left, price first, three facts with icons, place last. (Airbnb card anatomy)
7. A dashboard shows what the person must act on before everything that exists. (Stripe home: actions needed first; Linear: status first)
8. Integrations follow four jobs: discover (search, categories, coming soon), connect (only the fields needed), confirm (status, last activity, test), manage (owner, date, remove). (SaaSFrame integration UX)
9. A CRM pipeline is a view of a list, and every card opens a side preview without leaving the board. (Attio)
10. Lists are inset and grouped, numbers right-aligned, icons in tinted rounded tiles, one icon family. (Apple HIG lists, SF Symbols)
11. Motion explains a change of state and never makes the person wait. (Linear; Material motion)

## 3. Question list

Every element is checked against the questions for its type. A "no" is a finding.

### Screen
- S1 Can a first-time user say what this screen is for within five seconds?
- S2 Is there one primary action, and is it the most visible control?
- S3 Does the top of the screen show what matters most to this persona today?
- S4 Is any text there only to explain the interface? Replace it with a better control or a "How it works" entry.
- S5 Does Back return to the screen the person came from, never to a finished step?
- S6 Is there an empty state with a title, one line and an action?
- S7 Does the screen work at 360 px wide and on desktop?

### Navigation
- N1 Is each tab a place, named with a noun?
- N2 Are badges used only where something needs the person?
- N3 Can every deep screen be reached in three taps or fewer from a tab?

### Card
- C1 Does the card show its subject first (photo or the key number)?
- C2 Does it carry one label at most in each corner, and is each label earned?
- C3 Is the price or value the strongest text?
- C4 Are facts shown with icons, not sentences?
- C5 Does the whole card open the detail, with secondary actions (save, share) as icon buttons?
- C6 Does it show trust (verified, checked when) and cross-product status (shares available) where true?

### List row
- R1 Leading icon in a tinted rounded tile, title, one line of detail, value right-aligned, chevron only when it opens something.
- R2 Are rows of the same kind grouped under one header?
- R3 Are repeated rows (schedules, zero balances) collapsed to a summary?

### Icon
- I1 One family (Lucide), drawn at whole-pixel sizes, never decorative without a label nearby.
- I2 Does every icon-only button have an accessible name?
- I3 Is the meaning the same everywhere (house = home, chart-pie = Property Share, layers = Vaults)?

### Copy
- W1 No paragraph where a heading and three facts would do.
- W2 Labels are nouns; buttons start with a verb and say what happens.
- W3 No dashes, no jargon, no internal names (token, OpCo).
- W4 Product names as the Board pack sets them: Property Portal, Property Share, Property Vaults, Amlak OS.

### Numbers and charts
- D1 Every figure has a unit and a period.
- D2 Up and down use colour and a sign, never colour alone.
- D3 Projections and sample figures are labelled.

### Sheets, forms and confirmations
- F1 Only the fields needed, with the limit shown before the person commits.
- F2 The confirm button names the amount.
- F3 A finished flow ends with the next useful place (Home, the deal, the holding).

### Notifications
- A1 Raised by an event, grouped by thread, banner only when new.
- A2 "Needs you" items lead, each with its action.

### Console page
- P1 Does the page open on what needs the operator (queue, exceptions) before reports?
- P2 Does every row open a side preview with the evidence and the decision?
- P3 Are bulk actions offered on selection?
- P4 Is every KPI compared with something (target, last period)?
- P5 Is there a keyboard path (Command K, shortcuts shown in tooltips)?

### Integrations and CRM
- G1 Integrations: search, categories, status, last activity, test, owner, remove.
- G2 CRM: table and board views of one list, record preview from the board, timeline, next task.

### Brand and credit
- B1 Amlak tile and colours as the brand skill sets them.
- B2 DAO Proptech Consultants shown clearly in every footer and in the app's About, never inside a customer task.

## 4. Findings

Priority: P1 blocks a persona or breaks a guardrail; P2 hurts comprehension or trust; P3 polish.

### App

| # | Screen | Finding | Questions | Priority | Fix in v8 |
|---|---|---|---|---|---|
| A1 | Home | Leads with "You can buy up to AED 1.9M" from partner banks; finance is presented first, against the guardrail that home finance comes later through partner banks | S3, W4 | P1 | Home leads with the person's money and what needs them; finance moves to its own screen |
| A2 | Home | Seven stacked blocks (stories, community, search, finance, deals) with no primary purpose | S1, S2 | P1 | Rebuilt: balance card with actions, Needs you, Property Share entry, homes for you, community |
| A3 | Tab bar | Badge on the Home tab while the person is on Home | N2 | P2 | Badges only on the bell and Messages |
| A4 | Explore, Shares | A card with an icon and a paragraph explains Property Share | S4, W1 | P1 | "How Property Share works" opens a five-step explainer; the list keeps a slim entry row |
| A5 | Listing card | No sign that a home also has shares on offer; verified badge has no time | C6 | P1 | "Shares from AED 500" label and "Checked 2d ago" |
| A6 | Listing card | Map button floats over cards and price | C5 | P3 | Map button sits above the tab bar with clearance |
| A7 | Asset page | Price chart and "Last price" read like a trading app; no route to learn | S4, D3 | P2 | "How it works" link to the explainer; figures labelled |
| A8 | Wallet | Five currency rows at 0.00 | R3 | P2 | Only currencies held, plus "Add a currency" |
| A9 | My home | Twelve identical scheduled payments | R3 | P2 | Next payment card, paid this year, schedule collapsed |
| A10 | Portfolio | "Funds" label | W4 | P2 | "Vaults" |
| A11 | Account | No About section, no credit for the team that built it | B2 | P2 | About Amlak OS row and a footer with the DAO Proptech Consultants logo |
| A12 | Notifications | Rows mix finance words for people without a finance case | A1 | P3 | Kept; seed only raises finance items for the finance persona |

### Console

| # | Page | Finding | Questions | Priority | Fix |
|---|---|---|---|---|---|
| C1 | Control centre | Greeting and KPI strip ahead of the queue | P1 | P2 | Done in v9: the work queue opens the page, sorted by Amlak AI with reasons; KPIs, ventures and activity follow |
| C2 | Investment Products | Page still says Funds | W4 | P2 | Done: Property Vaults |
| C3 | Integrations | Directory already searches, groups, tests and manages; cards lacked last activity and degraded providers had no banner | G1 | P2 | Done: last call on every card, attention banner with Open and test |
| C4 | CRM | Opened on charts before the pipeline; a card left the board for the contact page | G2, P2 | P1 | Done: opens on the pipeline; a card opens a side preview with stage, tasks, history, call and message |
| C5 | Verification | Rows already open a drawer with evidence and decision | P2 | P3 | Kept |
| C8 | Navigation | Paths such as os/integrations, portal/listings and tokenization/assets resolved to the venture overview, so many sidebar links opened the wrong page | S5 | P1 | Done: exact paths match first; every sidebar item in all eight spaces checked by a click test |
| C6 | Every page | No bulk actions; shortcuts not shown | P3, P5 | P3 | Done in v9: selection with Approve, Decline, Assign, Snooze and Undo; j, k, x, a, d, s, r, g then a letter, and a ? help sheet; key hints on buttons |
| C7 | Sidebar | DAO Proptech credit is small and grey | B2 | P2 | Done: Built by lockup at a readable size in every footer |

### Website

| # | Section | Finding | Priority | Fix |
|---|---|---|---|---|
| W1 | Footer | "Powered by" credit is small at the end of a line | P2 | Done: Built by with the full lockup, never below 24 px |
| W2 | Ventures | Card copy is good; cards need product icons in each chip | P3 | Done in v9 |
| W3 | Journey | Phone cards are drawn; the app screens behind them should match v8 | P3 | Done in v9: light app sheets with the app's own cards; Buy no longer leads with finance; Sell shows sell now or list at your price |

Status of the app findings: A1 to A5 and A7 to A11 are done in v8; A6 is done for Property Share (no map button there); A12 is kept.

## 5. Phases

1. Research and this audit (done).
2. App (done): foundation pieces, Home, listing card, Property Share explainer, Explore, Wallet, My home, Portfolio, Account and credit.
3. Console (done in part): CRM board with preview, integrations banner and last activity, Vaults naming, credit, navigation fix. Next: control centre queue redesign, bulk actions, shortcuts in tooltips.
4. Website (done in part): footer credit. Next: venture chips with icons, journey screens refreshed to v8.
5. Verification as each persona, on phone and desktop, against this list.

## 6. Version 9 (December 2026)

| # | Area | Change |
|---|---|---|
| V1 | Brand | Lighter shades of Amlak green and gold as 12-step scales, a warm canvas, deep green text and green-tinted shadows; light is the default appearance. Brand kit page at `/brand/` and rules in `docs/BRAND-KIT.md`. Off-brand blues and purples in icon tiles, charts and the inventory grid moved into the brand family. |
| V2 | First run | Three-screen welcome for new devices only, each on a 3D visual (phone with proof cards, a tower of 100 share blocks, a verified membership phone). Skippable and shown once. |
| V3 | Explainer | Property Share steps use the 3D tower and the deed stack; the selling step shows sell now or list at your price. |
| V4 | Resale | Rebuilt as a simple form: Sell now at the liquidity provider's quote, or List at your price within a usual range; value of one share by quarter in place of a trading chart; the Resale tab lists homes, not an order book. The demo views follow. |
| V5 | Amlak AI, app | Today's brief on Home (rent from shares, offers closing, saved homes under the estimate, vacant homes and renewals for owners), a price read-out on every home with questions to send the agent, a deal summary in the deal room, and a monthly rent figure while choosing an amount. Assistant copy no longer leads with borrowing. |
| V6 | Amlak AI, console | Work queue triage with verdict, reasons and confidence; draft replies for Amlak Care; next best action on CRM deals with Add as a task. Suggestions never act on their own. |
| V7 | Console | Control centre rebuilt around the queue; bulk actions and keyboard shortcuts; Approvals "For me" uses the same queue. |
| V8 | Website | Product chips carry icons; journey phone screens match the v9 app. |
| V9 | Fixes | Agent chat threads could show the opening message last; threads now keep their order (store version 8 repairs saved data). Membership card moved from black to deep green. Property page finance card now says home finance comes later through partner banks. |

## 7. Version 10 (December 2026)

| # | Area | Change |
|---|---|---|
| X1 | Brand | Metallic finishes for marketing (dawn, green, gold, deep, canvas) with grain and one light sweep per view; the app icon in a continuous-corner mask; a realistic phone with real app screenshots; the official App Store and Google Play badges. Brand kit section 11 and a Marketing section on `/brand/`. |
| X2 | Openings | Brand reveal on the site (full) and the app (short), in the manner of the reference starting-screen video: wireframe stage, growing ring, the tile turning in metal, home screen, browser tab, lockup with radar rings. The tile face is never split or recoloured; the metal sits behind it. |
| X3 | Loading | Loading story on the platform views (full, then the three doors) and the team console (short), in the manner of the reference Framer intro: automations, a cursor, the card opening into its console with a chart drawing, a gold focus ring, a customer question answered by Amlak AI, a ticker of finished tasks. Both openings run once per session, skip on tap, Escape or Enter, and show a still lockup under reduced motion. |
| X4 | Website | New app section as a brand board after the hero: story card, hero card with badges and a tilting phone, app icon, type and colour, app interface with glass cards, home-screen close-up, the tile on its construction grid, a download card with a QR code, and a row of five real screens. Store badges added to the hero and the closing section; "The app" added to the navigation. |
| X5 | Home | Stories sit at the top of every home under the greeting; the community teaser shows posts with author, tag, likes and comments. Partner-bank finance steps sort after purchases, rentals and shares in "Needs you". |
| X6 | 3D tours | Building, dollhouse and walk-through modes for every home except offices. The apartment is built from the listing (bedrooms, baths, area, floor) and placed at its real floor in a tower in a city with water, roads and a skyline; furniture uses 13 optimised models; day, sunset and night light. Floor plan with a view cone, room chips, and Buy, rent or invest from inside the tour. VR in a headset (WebXR) or a phone headset with gaze selection; AR through Quick Look on iPhone and WebXR on Android; a QR code on desktop. |

Tradeoffs to note: the store badges imply a listed app, which is right for the marketing mock and wrong for a public launch before the listings exist; the 3D layouts are drawn from the listing, so each tour carries the line "Check the official floor plan before you decide".


## 8. Version 11 (December 2026)

| # | Area | Change |
|---|---|---|
| Y1 | Openings | The site and app reveal now open with a three.js act: a seed of light opens into two chrome rings, the full Amlak tile on a glass face in a chrome body flies in, turns into place under a passing light, then hands over at the same size to the page's icon for the home screen, browser and lockup. Dust, a wireframe globe and a floor grid give depth. About ten seconds on the site and five in the app, once per session, with skip and a still lockup under reduced motion. The app icon now keeps the whole tile with its keyline, so nothing is cut at a corner. |
| Y2 | Website | Real home screen with the official app icons (UAE PASS, DubaiNow, RTA, DEWA, ICP, Salik, banks, telcos) on true iOS spacing. "One account" is a scroll story with seven steps in a phone that turns in 3D. "Checked" is rebuilt with a scanning photo, official marks and a running count. Property Share is told as Own, Earn and Sell with the tower model and real screens. Connected partners carry their own brand colour and mark. Section labels redesigned as a metal tile with a hairline. Native pointer with Apple-style press and hover. DM Sans (the Fasset Infinity typeface) replaces Inter on Windows and Android. |
| Y3 | Prices | Every card leads with the home's name, then the price with its label: "Asking price" for ready homes, "From" or "Starting price" for off-plan and shares, "Annual rent" with "/year". Sale prices on cards are rounded the way Dubai portals round them (AED 1.75M); detail pages show the full figure. |
| Y4 | Finance | Home finance is offered everywhere as partner-bank products with market names: pre-approval, home finance (Ijara), off-plan finance, buyout, equity release and monthly rent. Each sale card shows "Home finance from AED x/mo" (20% down, 25 years, indicative rate). |
| Y5 | Reels | Six creator reels with their own sound (AX Capital, Farooq Syed, fäm, DAO Proptech, DGS, a transfer explainer) between the Amlak reels, each with the creator's official avatar and a verified tick. |
| Y6 | App | New welcome screen with floating 3D cards, a trust strip with the DLD and UAE PASS marks, and a black UAE PASS button. Calls and messages from any contact now answer: the AI receptionist picks up when a call is not answered, and messages get a typed reply. |
| Y7 | 3D tour | The windows look onto Dubai Marina by day and the skyline at sunset (photographs); the model city stays for the night. Plaster walls, coves with warm LED lines, sheer curtains, fluted feature walls with wall lights, a floor lamp, canvases and patterned rugs. The ceiling now shades the floor, and the sky lights a room less than it lights the outside, so rooms read as rooms. Look and walking glide (damped turning, walking pace, hold keys to walk through doorways). The depth range changes with the view, which removes the flicker on the building. Price bar, room pins and the floor-plan note redesigned. |

Tradeoffs to note: the app icons and partner marks are trademarks shown to illustrate connections and need permission before public use; the creator reels need each creator's permission before any external showing, and the transfer explainer contains film clips; the window view is the city, not the home's own outlook, which the floor-plan note says.

## 9. Version 12 (December 2026)

| # | Area | Change |
|---|---|---|
| Z1 | 3D tour | Every building now has a form of its own: a turning tower for Cayan, a stepped tower with a spire for Princess Tower and the Downtown towers, twin towers with a sky bridge for Act One Act Two, a cluster for Executive Towers, oval banded towers for Sobha and Creek Harbour, finned stone towers for Business Bay and JLT, mid-rise blocks with deep balconies for JVC and Dubai Hills, a crowned glass tower for Marina Gate, and a row of townhouses as well as villas. Glass tints and frames vary by building, and windows light up at night. |
| Z2 | 3D tour, phones | A walking stick appears under the left thumb and disappears when it lifts; the right side turns the view, as in games. A one-time coach shows both. Light, furniture, floor plan, AR and VR sit in a settings panel instead of a rail over the view. The dollhouse fits the whole home on a portrait screen, and room pins that would overlap wait until the view turns. Lamps that are off are removed, and phones keep at most four, which keeps the frame rate up. |
| Z3 | 3D tour, views | Night views are real photographs: the Marina at night for homes near the water and Downtown at night for the others. |
| Z4 | Property page | The 3D chip and the photo counter sit clear of the sheet. One tour card replaces the long banner, with direct ways into the 3D tour, a walk inside and AR. Features, prices and location sit under tabs instead of one long page. |
| Z5 | Sound | One sound at a time across the app; reels stop when you leave the reels tab or the browser tab; no click sound on every press, only on messages, payments, errors and calls. |
| Z6 | Calls | The voice assistant releases the call's microphone to the speech recogniser, listens with live captions, says when the microphone is blocked or missing, and has a Talk button that interrupts it and listens again. |
| Z7 | Chat | Conversations open at the latest message without scrolling through the history; seeded threads carry photos, a viewing booking, follow-up questions and reactions; reactions no longer cover the next message, the picker no longer falls off the top, and removing a reaction now syncs. A first visit no longer pulls hours of other visitors' test messages from the shared demo relay. |
| Z8 | Navigation | Back slides the current screen away and reveals the one beneath; a pushed screen slides in over the current one. The previous screen no longer flashes during the transition. |
| Z9 | Website | One account on phones is a title, a row of steps, the step's words and the phone, each in its own band. The partners are 3D rings of cards in each institution's colours that turn on their own, follow the scroll and can be dragged; they rest when off screen. The opening animation uses a narrower stage on phones so the icon, home screen, browser and lockup stay large, and the app's opening includes the home screen again. |
| Z10 | Team console | Financing Marketplace earns through partner banks (no longer shown as later), revenue stream rows show the basis under the name instead of truncating it, KPI values scale to fit six to a row, and the ledger keeps every column readable. |

