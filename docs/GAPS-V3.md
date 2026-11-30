# Amlak OS v3: gap review and build plan

Source: JD's review of v2 on 30 Nov 2026, read against Fasset Infinity (the reference platform), the Amlak research (telco, payments, KYC) and the v2 build.

## 1. Gaps found

### Type and display
1. Workspace text still renders soft on Windows. Causes: Inter instead of the system font; a `translateZ(0)` layer on the frame; page transitions that leave a transform on the content. Fix: Apple system stack (SF Pro on Apple devices, Segoe UI Variable on Windows), no transform layers on text, opacity-only transitions.
2. The phone is scaled down on shorter screens, which makes the app look zoomed and blurs it. Type inside the phone is larger than iOS uses. Fix: no scaling; the phone height fits the screen; iOS sizes (body 15 to 16, titles 28).
3. The iOS or Android switch adds nothing. Remove it; keep language.
4. The loading screen is a simple splash. Fix: a proper start screen with the Amlak mark, a living background, the three ways in, and Powered by DAO Proptech.

### Accounts and access
5. No one can open an account. Fix: an Amlak app at /app/ with sign up and sign in by email code, then KYC.
6. KYC exists only as a scripted sign-in. Fix: a full onboarding for residents and people abroad: country, identity by digital ID or document, liveness, address proof, tax residency, source of funds, investor profile, declarations, review, then a status that the compliance team decides on.
7. The Amlak team has no separate place to work. Fix: an Amlak team console at /team/ with email code sign-in limited to the team list, without the customer and partner views.

### Live system
8. Views only show notifications. Fix: every view reads one shared record that syncs across tabs and windows at once, so a sign-up, a chat message, an order or an approval appears everywhere it should without a reload.

### Businesses on the admin side
9. The six businesses are single screens. Each needs its own module with overview, operations, products, partners, customers, reports and settings.
10. No way to tokenize an asset from the admin side. Fix: a tokenization wizard (asset, valuation and title, structure, economics, token terms, compliance, offering, documents, review), then approvals, mint and listing.
11. Market making is static. Fix: a live market terminal: order book, depth, trades, quotes with spread and size, inventory, limits, profit and loss, automatic quoting.
12. No integrations catalogue. Fix: an Integrations page in the style of Fasset Infinity: live partners and supported options by function, health and latency, keys and webhooks, test and connect.
13. Reports are on-screen lists. Fix: real PDF reports and statements generated from the record.

### Customers worldwide
14. One wallet in dirhams and UAE rails only. Fix: accounts in AED, USD, EUR, GBP and SAR; Apple Pay, Google Pay, cards, Aani, UAE transfer, SWIFT, SEPA, UK Faster Payments and ACH; FX at a shown rate; payouts.
15. KYC documents are UAE only. Fix: country rules for identity, address and tax for the main source markets.

### Conversations
16. Messages are text rows. Fix: a real chat for customers, agents and Amlak support, with emoji, reactions, typing, read receipts, attachments and live replies, shared between the app and the workspaces.

### Stakeholders
17. Telco shows home internet installations only. The research use cases are: Amlak services inside the telco app; rent paid monthly from the telco wallet with rewards; plans offered at move-in; network checks for fraud on the GSMA Open Gateway standard (number verification, SIM swap, KYC match), billed per check; revenue share both ways.
18. Several partner workspaces are a task list and a statement. Each needs the tools its job uses.

## 2. Build order
1. Foundations: system font, no blur, live sync, new start screen, three entry points.
2. Amlak app: sign up, email code, KYC, global wallet and payments, chat, PDFs, phone fixes.
3. Amlak team console: sign-in, business modules, tokenization wizard, live market terminal, integrations, KYC decisions, reports.
4. Stakeholders: telco rebuilt on the research use cases; market maker terminal; partner tools.
5. Checks across every view, push, copy to F:\Amlak OS, register.

## 3. Status, 30 Nov 2026
Steps 1 to 4 are built and pushed (commits 595f97e and 698ce79 onward).
- Three entries: platform views at `/`, the Amlak app at `/app/`, the Amlak team console at `/team/`.
- Team console modules: control centre, approvals, journeys, property portal, financing, tokenization (pipeline, asset wizard, minting, offers, register, rent distributions), funds (NAV approval, dealing, distributions), markets (live book, tape, quoting engine, halts and bands, customer fills, inventory, surveillance), verification, Amlak Care, accounts, payments and treasury, ledger, compliance, Sharia, reports (eight PDF reports from live data), integrations (53 providers in 11 groups, connect, test, keys, webhooks, call log), team and access.
- One market engine prices the app and the desk; a marketable customer order fills against the liquidity provider's quote and settles in both views.
- Telco workspace: Amlak in the e& app, rent on e& money with Smiles points, Open Gateway network checks with rules and billing, installations, move-in offers.
- Pro lead chat uses the shared chats: a message from a property page creates the lead and appears in the agent's inbox live.

Open: deploy the code service (below); partner workspaces other than telco, liquidity and Pro still use the v2 tools; Arabic copy for the team console.

## 4. Email codes
Sign-in codes go by email through a Google Apps Script web app, the same pattern as the data room. `ops/AmlakOS-OTP.gs` is ready to deploy from JD's Google account; its URL goes in `public/config.js`. Until it is deployed, the team console uses the data room service (same team list) and the Amlak app shows the code as an email notification on screen.
