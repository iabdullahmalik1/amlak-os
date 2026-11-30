# Amlak OS

The Amlak platform on one operating system: the Amlak app for buyers, tenants, owners and investors, Amlak Pro for agencies, Amlak for Developers, the Partner Hub for banks and service providers, Amlak Institutional, the Amlak OS console for the group, and supervisory access for DLD, VARA and the Central Bank.

Powered by DAO Proptech.

## Run

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check and production build into dist/
npm run preview    # serve dist/
```

Node 20 or later.

## Views

The bar above the platform switches between 35 views in eight groups. Each view has its own navigation, screens and permissions, and every view works on the same records, so a step taken in one view appears in every other view at once.

| Group | Views |
| --- | --- |
| Amlak | Group executive, platform administrator, portal, financing, tokenization, fund manager, liquidity, compliance, Sharia, treasury |
| Customers | Buyer, tenant, owner, investor, overseas investor |
| Market | Agency manager, agent, valuer, registration trustee, property manager, project consultant |
| Developers | Developer sales, supplier |
| Finance | Partner bank, takaful provider, escrow bank, token issuer, fund administrator |
| Capital | Family office, liquidity provider |
| Partners | Telco, payroll platform |
| Government | Dubai Land Department, VARA, Central Bank of the UAE |

**Present** hides the bar for a full-screen walkthrough (Esc to leave). On a phone the platform runs full screen and the view is switched from the profile menu. **Restore records** in the bar menu returns every record to its starting state.

## Journeys

Fourteen journeys run across the businesses: buy a home, rent a home, list a property, home finance, monthly rent, off-plan purchase, tokenize a property, invest, resell tokens, subscribe to a fund, construction finance, supplier early payment, partner connection and move-in services. Each step has an owner. Amlak OS completes its own steps (identity checks, eligibility, escrow, reconciliation) and hands every other step to the party that owns it; **Open as** on any journey switches to that party's view.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the structure of the code.

## Deploy

`.github/workflows/deploy.yml` publishes `dist/` to GitHub Pages when it is run by hand from the Actions tab. It does not run on push. The site carries `noindex` and a `robots.txt` that disallows crawling; put it behind access control before sharing the address outside the engagement.
