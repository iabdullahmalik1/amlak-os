import * as React from "react";
import { CaseScreen, PropertyScreen, type ScreenProps } from "./shared";
import { ConsumerHome } from "./consumer/home";
import { Explore, PropertyDetail } from "./consumer/explore";
import { Finance } from "./consumer/finance";
import { Invest, AssetDetail, FundDetail, Portfolio } from "./consumer/invest";
import { Wallet, Journeys, Profile, MyHome, MyProperties } from "./consumer/account";

/** Workspaces load on first use, so the Amlak app opens fast and each workspace ships as its own chunk. */
type Mod = Record<string, unknown>;
const lazy = (load: () => Promise<Mod>, name: string) =>
  React.lazy(() => load().then((m) => ({ default: m[name] as React.ComponentType<ScreenProps> })));
const pro = () => import("./pro") as Promise<Mod>;
const partner = () => import("./partner") as Promise<Mod>;
const developer = () => import("./developer") as Promise<Mod>;
const consoleMod = () => import("./console") as Promise<Mod>;
const gov = () => import("./gov") as Promise<Mod>;
const leads = () => import("./leads") as Promise<Mod>;
const loanfile = () => import("./loanfile") as Promise<Mod>;
const team = () => import("@/team/modules") as Promise<Mod>;
const telco = () => import("./telco") as Promise<Mod>;
const autoMod = () => import("@/team/automation") as Promise<Mod>;
const labMod = () => import("@/team/lab") as Promise<Mod>;
const from = (load: () => Promise<Mod>, names: Record<string, string>) =>
  Object.fromEntries(Object.entries(names).map(([id, name]) => [id, lazy(load, name)]));

export const SCREENS: Record<string, React.ComponentType<ScreenProps>> = {
  case: CaseScreen,
  property: PropertyScreen,
  /* Amlak app */
  "c.home": ConsumerHome, "c.explore": Explore, "c.property": PropertyDetail, "c.finance": Finance, "c.invest": Invest,
  "c.asset": AssetDetail, "c.fund": FundDetail, "c.portfolio": Portfolio, "c.wallet": Wallet, "c.journeys": Journeys,
  "c.profile": Profile, "c.rent": MyHome, "c.owner": MyProperties,
  ...from(pro, { "p.home": "ProHome", "p.listings": "ProListings", "p.viewings": "Viewings", "p.deals": "Deals", "p.performance": "Performance", "p.team": "Team", "p.oversight": "Oversight", "p.billing": "Billing" }),
  ...from(leads, { "p.leads": "LeadsInbox" }),
  ...from(loanfile, { "b.applications": "BankQueue", "b.file": "LoanFile" }),
  ...from(partner, {
    "x.home": "PartnerHome", "x.tasks": "PartnerTasks", "x.integration": "Integration", "x.statements": "Statements",
    "b.pools": "BankPools", "b.book": "BankBook", "b.products": "BankProducts",
    "m.portfolio": "ManagedHomes", "m.collections": "Collections", "m.distributions": "Distributions", "m.maintenance": "Maintenance",
    "e.accounts": "EscrowAccounts", "i.register": "TokenRegister", "f.nav": "NavScreen",
    "n.home": "InstitutionHome", "n.pools": "InstitutionPools", "l.home": "MarketMaking",
  }),
  ...from(developer, { "d.home": "DevHome", "d.projects": "Projects", "d.sales": "DevSales", "d.finance": "DevFinance", "d.tokenize": "DevTokenize", "d.brokers": "DevBrokers" }),
  ...from(consoleMod, {
    "o.home": "ConsoleHome", "o.approvals": "Approvals", "o.journeys": "AllJourneys", "o.portal": "PortalOps", "o.financing": "FinancingOps",
    "o.tokenization": "TokenizationOps", "o.investment": "InvestmentOps", "o.liquidity": "LiquidityOps", "o.customers": "Customers",
    "o.partners": "Partners", "o.ledger": "Ledger", "o.compliance": "Compliance", "o.sharia": "Sharia", "o.access": "Access", "o.activity": "Activity",
  }),
  ...from(team, {
    "o.kyc": "KycModule", "o.care": "CareInbox", "o.crm": "Crm", "o.partners": "Integrations", "o.tokenization": "Tokenization", "o.liquidity": "Markets", "l.home": "LiquidityProvider",
    "o.portal": "PortalDesk", "o.financing": "FinancingDesk", "o.investment": "FundsDesk", "o.payments": "Payments", "o.reports": "Reports", "o.access": "TeamAccess",
    "o.launch": "Launcher", "o.rules": "RulesScreen", "o.membership": "MembershipAdmin", "o.apps": "AppDirectory", "o.social": "SocialDesk",
    "s.group": "SpaceHome", "s.os": "SpaceHome", "s.capital": "SpaceHome", "s.portal": "SpaceHome", "s.share": "SpaceHome", "s.funds": "SpaceHome", "s.finance": "SpaceHome", "s.member": "SpaceHome",
  }),
  ...from(labMod, { "o.lab": "TestingLab" }),
  ...from(autoMod, { "o.automation": "Automation" }),
  ...from(telco, { "t.home": "TelcoHome", "t.miniapp": "TelcoMiniApp", "t.rent": "TelcoRent", "t.checks": "TelcoChecks", "t.plans": "TelcoPlans" }),
  ...from(gov, { "g.home": "GovHome", "g.register": "GovRegister", "g.permits": "GovPermits", "g.reports": "GovReports", "g.market": "GovMarket", "g.financing": "GovFinancing", "g.consents": "GovConsents" }),
};
