# Amlak OS v7: design and architecture study

Internal. 15 Dec 2026. Written before the v7 rebuild, after Abdullah's review of v6.

## 1. What the review found

- Back navigation still breaks inside flows. After a new account is verified, "Add money" pushes the wallet on top of the finished verification screen, so back returns to "You're verified".
- Type does not read as Inter or the Apple system font. Cause: v6 turned on Inter's alternate letterforms (`cv11` single-storey a, `ss03`), which change the face.
- Icons look soft. Cause: Lucide icons drawn at in-between sizes (18px, 22px, 25px) with a 1.75 stroke that scales to 1.3px to 1.8px lines, which antialias across pixels.
- Business names do not match Amlak's own structure. Property Share, Funds, Finance marketplace and Membership appeared as separate businesses.
- Notifications are too many on sign-in: every finished step of every deal counted as unread.
- Screens are thin in places, and the site has dated patterns (numbered eyebrows with a rule, a dot grid behind the hero lens, particles that do not track the words, a cluttered 3D footer).

## 2. Business structure (source: Amlak Board pack Business_Case_v1.7, 27 Nov 2026, approved 9 Dec 2026)

Customer journey: Discover, Finance, Buy and register, Invest, Resell.

| Venture | What it is | Customer-facing name in the app |
|---|---|---|
| Amlak OS | The shared base: verified identity, property record, data shared with consent, payments, one deal status, partner connections | Your Amlak account: verified once, used everywhere |
| Property Portal | Property marketplace: verified listings, price data, 3D tours, deal completion | Homes to buy and rent, and the offer to keys journey |
| Tokenization Platform | Fractional ownership: shares in rented property linked to DLD title, rent to holders, regulated resale | Property Share, listed inside the portal next to homes |
| Financing Marketplace | Two-sided finance: requests funded by partner banks or retail investors (Ijarah, Musharakah, Mudarabah, Murabahah). Opens at Gate 4 | Finance from partner banks |
| Investment Products | Property Vaults: one vault holds many property tokens, grouped by location, type or income | Vaults |
| Strategic Capital | Anchor investor in new offers and a regular buyer and seller of listed tokens | Not customer-facing; it shows as "Sell any day" |

The 10 Dec workshop narrows the story to the portal plus Property Share on one OS base. Home finance stays "later, through partner banks". Membership (verified proofs, tiers, perks) belongs to Amlak OS, not a business of its own.

## 3. Reference systems

**Fasset Infinity (repo fasset-infinity-dib, 5d3915a).**
- Real routes for every page, grouped navigation with collapsible children (Dashboard, Approvals, Investors, Assets, Transactions, Distribution, Servicing, Compliance, Platform, Settings).
- One data contract (`services/contracts.ts`) with two adapters: an in-browser mock (database, engine with latency, failures, events and audit) and an HTTP client. Screens call hooks over React Query, never the store directly.
- Lucide icons at 16px to 20px with the default stroke. DM Sans with optical sizes, tabular figures in data. Radii 8, 12, 16. Material 3 motion tokens.

**Apple Human Interface Guidelines (typography).** iOS text styles at the default size: Large Title 34/41 bold, Title 1 28/34, Title 2 22/28, Title 3 20/25 semibold, Headline 17/22 semibold, Body 17/22, Callout 16/21, Subhead 15/20, Footnote 13/18, Caption 12/16 and 11/13. Minimum 11pt. The system font adjusts tracking by size (for example -0.43pt at 17pt, -0.45pt at 20pt).

**Material 3.** Same principle: a small named type scale, state layers, and motion with standard, decelerate and accelerate curves.

## 4. Decisions

1. **Type.** On Apple devices the app uses the system font (SF Pro). Elsewhere it uses Inter, self-hosted, with no alternate letterforms, and tracking that tightens with size the way Inter's own metrics recommend. Nine named text styles follow Apple's scale. Numbers in data use tabular figures.
2. **Icons.** Lucide, drawn only at 16, 20 and 24px, with an absolute stroke (1.5px at 16 and 20, 1.75px at 24) so every line lands on whole pixels. Icon buttons are 36 or 44px with the icon centred.
3. **Routes.** Readable paths for every screen (`#/homes/pr01`, `#/invest/shares/t1`, `#/wallet/add`). Each tab keeps its own history. A flow (verify, add money, buy shares, offer, pre-approval) finishes with `finish(destination)`, which removes the flow from history, so back never returns into a finished flow.
4. **Data.** A service layer (`src/services`) is the only way screens change data. It validates input, adds latency, writes an audit event and raises the right notification. The store stays as the database, versioned, with a reset.
5. **Notifications.** Raised only by the service layer, with an audience and a priority. The inbox groups by deal and shows the latest step of each. The badge counts only what needs the customer and unread messages. Banners appear only for new items while the app is open, one at a time, never for the customer's own action. A new account starts with one welcome item.
6. **Console.** The launcher shows the six ventures in Board order, then the HoldCo shared services. Each venture opens with its own navigation: overview, its operations, rules and limits, revenue, partners and reports.
7. **Site.** New header, section labels without numbers or rules, a hero whose overlay reads the footage, scroll scenes that match their words, and a calmer footer.

## 5. Phases

1. Study (this note).
2. Architecture: routes, flows, service layer, notification policy.
3. Design system: type, icons, tokens, shared components.
4. Businesses and screens: console ventures in depth, app journeys.
5. Site, section by section.
6. Journey tests on phone and desktop, then ship.
