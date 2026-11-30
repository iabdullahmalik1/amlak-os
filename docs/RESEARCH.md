# Research: how the live platforms work (30 Nov 2026)

Sources: App Store listings and press for Bayut, Property Finder, Huspy, PRYPCO Mint, Stake, Dubai REST, MyEmaar and Vyom; Property Finder Partner Hub (PF Expert); Blend and nCino product pages. The Fasset Infinity codebase was read for design and presentation patterns.

## What each live product does

| Product | Who | What the user actually does |
| --- | --- | --- |
| Bayut app | Buyers, tenants | Search with filters, map view, commute search, AI search in plain language, New Projects, TruEstimate valuation from DLD data, sales and rental history per property, TruCheck verified listings, TruBroker agent badges. English, Arabic, Russian, Chinese. |
| Property Finder app | Buyers, tenants | Search, Data Guru (transactions, price trends, community data), home valuation with a six-month forward view, SuperAgent ranking, mortgage calculator and Mortgage Finder, track up to 10 homes. |
| Bayut Profolio, PF Expert | Agents, agency admins | Lead inbox with alerts and quality filter, listing manager with a three-colour quality score, verify a listing by taking a photo on site, boosts, agent score, owner management, performance against market averages, mobile and desktop. |
| Huspy | Buyers, agents | Five-minute eligibility, sign up, questions on residency, employment and finances, document list, pre-approval in days (valid about 60 days), compares 20+ banks, valuation, final offer, disbursal; whole process four to eight weeks. Agents follow cases in their own app. |
| PRYPCO Mint | UAE residents | Account, KYC, browse offerings, pick price level, pay by card or bank transfer, tokens land in the Mint wallet, DLD token ownership certificate, ownership also visible in Dubai REST, secondary marketplace, digital gold. From AED 2,000 primary, AED 1,000 secondary; 20% cap per property. |
| Stake | Investors worldwide | Browse properties and funds, invest from AED 500, monthly rent to the Stake wallet, exit windows twice a year, investor votes on full exits, Golden Visa route, StakeOne for whole units. |
| Dubai REST | Owners, tenants, brokers, developers | Pick a role at first sign-in (UAE Pass, Emirates ID, title deed); title deeds, Ejari register and renew, off-plan progress, procedure status and fee calculator, valuation, rent index, document vault, owner wallet with value, yield and service fees. |
| MyEmaar, Vyom | Brokers, owners, buyers | Search available units, filter, share brochures and offers, book units with a token payment, payment plans and floor plans, owner resale listings. |
| Blend, nCino | Bank loan officers | One workspace per pipeline: status of each loan, outstanding conditions, borrower activity, tasks, pre-approval letters, rate lock, automated condition summaries. |

## What this means for Amlak OS

1. Customers use phone apps. The customer views run as a native-style mobile app on a phone on desktop, full screen on a phone.
2. Professionals and partners use dense desktop workspaces, each shaped around one job: a CRM, a loan file, an inventory grid, an inspection report, a register.
3. Products show their state through data and controls, never through explanations. A verified listing carries a small tick; nobody reads a sentence about checks.
4. Progress is shown as a dated checklist of the customer's own milestones (Huspy, Dubai REST procedure status). Internal actors, connectors and rules stay inside Amlak's operator console.
5. Every flow that moves money or ownership is a multi-step screen sequence with confirmation: consent, UAE Pass, payment, receipt.
6. Arabic is expected on day one (Bayut ships four languages), with right-to-left layout.
