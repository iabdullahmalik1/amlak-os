import * as React from "react";
import { toast } from "sonner";
import { useOS, usePersona } from "@/os/store";
import { aed, cn, num, pct } from "@/lib/utils";
import { go } from "@/lib/router";
import { Icon } from "@/ui/icon";
import { Badge, Button, Card, CardHeader, Field, Input, OrgLogo, PageHeader, Section, Segmented, Select, Sheet } from "@/ui/kit";
import { CaseCard, MoneyLine } from "@/ui/domain";
import type { ScreenProps } from "../shared";
import { useMyCases } from "./home";

const BANKS = [
  { id: "ei", rate: 4.29, fixed: 2, fee: 0.5, product: "Ijara", note: "Lowest rate this week" },
  { id: "mashreq", rate: 4.35, fixed: 3, fee: 1.0, product: "Ijara", note: "Fee waived for salary transfer" },
  { id: "dib", rate: 4.39, fixed: 3, fee: 0.5, product: "Ijara or diminishing musharaka", note: "Valuation fee refunded on completion" },
  { id: "adib", rate: 4.49, fixed: 5, fee: 0.75, product: "Ijara", note: "Longest fixed period" },
];

const pmt = (p: number, r: number, y: number) => Math.round((p * (r / 1200)) / (1 - Math.pow(1 + r / 1200, -y * 12)));

export function Finance({ query }: ScreenProps) {
  const me = usePersona();
  const orgs = useOS((s) => s.orgs);
  const createCase = useOS((s) => s.createCase);
  const cases = useMyCases().filter((c) => c.journey === "homefin" || c.journey === "rentfin");
  const listingId = query.get("listing") ?? undefined;
  const listing = useOS((s) => s.listings.find((l) => l.id === listingId));
  const property = useOS((s) => s.properties.find((p) => p.id === listing?.propertyId));
  const [tab, setTab] = React.useState<"home" | "rent" | "refinance">("home");
  const [price, setPrice] = React.useState(Number(query.get("price") ?? 2350000));
  const [down, setDown] = React.useState(20);
  const [years, setYears] = React.useState(25);
  const [income, setIncome] = React.useState(me.income ?? 40000);
  const [nat, setNat] = React.useState<"resident" | "national">(me.nationality === "UAE" ? "national" : "resident");
  const [apply, setApply] = React.useState(false);

  const maxLtv = nat === "national" ? (price <= 5000000 ? 85 : 75) : price <= 5000000 ? 80 : 70;
  const dp = Math.max(down, 100 - maxLtv);
  const amount = Math.round(price * (1 - dp / 100));
  const dbrCap = income * 0.5;
  const best = BANKS.map((b) => ({ ...b, monthly: pmt(amount, b.rate, years) })).sort((a, b) => a.monthly - b.monthly);
  const affordable = best[0].monthly <= dbrCap;

  return (
    <div>
      <PageHeader title="Finance" sub="Sharia-compliant finance from partner banks, compared side by side. Amlak arranges; the bank decides and is financier of record." />
      <Segmented value={tab} onChange={setTab} options={[{ value: "home", label: "Home finance" }, { value: "rent", label: "Monthly rent" }, { value: "refinance", label: "Move my finance" }]} className="mb-5" />

      {tab === "home" && (
        <div className="grid gap-5 lg:grid-cols-[400px_1fr]">
          <Card className="p-5 lg:sticky lg:top-0 lg:self-start">
            <div className="text-[15px] font-semibold">Your numbers</div>
            {property && <div className="mt-2 rounded-[12px] bg-brand-soft px-3 py-2 text-[12.5px] font-medium text-brand-ink">For {property.title}</div>}
            <div className="mt-4 space-y-4">
              <Slider label="Property price" value={price} min={500000} max={10000000} step={50000} onChange={setPrice} fmt={(v) => aed(v)} />
              <Slider label="Down payment" value={dp} min={100 - maxLtv} max={60} step={1} onChange={setDown} fmt={(v) => `${v}% · ${aed(price * v / 100, { compact: true })}`} />
              <Slider label="Term" value={years} min={5} max={25} step={1} onChange={setYears} fmt={(v) => `${v} years`} />
              <Slider label="Monthly income" value={income} min={10000} max={150000} step={1000} onChange={setIncome} fmt={(v) => aed(v)} />
              <Field label="You are"><Select value={nat} onChange={(e) => setNat(e.target.value as "resident" | "national")}><option value="resident">A UAE resident, first home</option><option value="national">A UAE national, first home</option></Select></Field>
            </div>
            <div className="mt-5 rounded-[16px] bg-deep p-4 text-white">
              <div className="text-[12.5px] text-white/60">You could finance</div>
              <div className="text-[28px] font-bold tabular tracking-[-0.02em]">{aed(amount)}</div>
              <div className="mt-1 text-[12.5px] text-white/60">Up to {maxLtv}% of the price under CBUAE limits. Instalments within 50% of income.</div>
            </div>
          </Card>

          <div className="min-w-0 space-y-5">
            <Card>
              <CardHeader icon="landmark" title="Indicative offers" sub="From partner banks today. Final terms come after valuation and the bank's approval." action={<Badge tone={affordable ? "success" : "warning"} dot>{affordable ? "Within your limit" : "Above 50% of income"}</Badge>} />
              <div className="divide-y divide-[var(--border)]">
                {best.map((b, i) => {
                  const org = orgs.find((o) => o.id === b.id);
                  return (
                    <div key={b.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
                      <OrgLogo org={org} size={40} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 text-[14.5px] font-semibold">{org?.short}{i === 0 && <Badge tone="gold">Lowest monthly</Badge>}</div>
                        <div className="text-[12.5px] text-muted">{b.product} · {b.rate.toFixed(2)}% fixed {b.fixed} years, then 3-month EIBOR plus margin · fee {b.fee}%</div>
                        <div className="mt-0.5 text-[12px] text-brand-ink">{b.note}</div>
                      </div>
                      <div className="text-right"><div className="text-[18px] font-bold tabular">{aed(b.monthly)}</div><div className="text-[11.5px] text-muted">a month</div></div>
                    </div>
                  );
                })}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] px-5 py-4">
                <span className="text-[12.5px] text-muted">Reference: 3-month EIBOR 4.32% on 9 Nov 2026 (CBUAE).</span>
                <Button icon="send" onClick={() => setApply(true)}>Apply once, to every bank</Button>
              </div>
            </Card>

            <Card className="p-5">
              <div className="text-[15px] font-semibold">Upfront costs</div>
              <MoneyLine label="Down payment" value={aed(price * dp / 100)} />
              <MoneyLine label="DLD transfer fee (4%)" value={aed(price * 0.04)} />
              <MoneyLine label="Financing registration" sub="0.25% plus AED 290" value={aed(Math.round(amount * 0.0025) + 290)} />
              <MoneyLine label="Valuation" sub="Paid to the bank's panel valuer" value={aed(3150)} />
              <MoneyLine label="Bank fee" sub={`${best[0].fee}% of the amount`} value={aed(amount * best[0].fee / 100)} />
              <MoneyLine strong label="Total before the transfer" value={aed(price * dp / 100 + price * 0.04 + Math.round(amount * 0.0025) + 290 + 3150 + amount * best[0].fee / 100)} />
            </Card>

            <Section title="How Islamic home finance works here" className="mt-0">
              <div className="grid gap-3 sm:grid-cols-3">
                {[
                  ["Ijara", "The bank buys the home and leases it to you. Each payment is rent plus a part of the price; the title passes to you at the end."],
                  ["Diminishing musharaka", "You and the bank own the home together. You buy the bank's share month by month and pay rent on the part you do not own yet."],
                  ["Approved by Sharia boards", "Each bank's own Sharia board approves its product. Amlak's committee approves how Amlak arranges and services it."],
                ].map(([t, d]) => <Card key={t} className="p-4"><div className="text-[14px] font-semibold">{t}</div><p className="mt-1 text-[12.5px] leading-relaxed text-muted">{d}</p></Card>)}
              </div>
            </Section>
          </div>
        </div>
      )}

      {tab === "rent" && (
        <div className="grid gap-5 md:grid-cols-2">
          <Card className="p-5">
            <div className="text-[17px] font-semibold">Pay rent monthly</div>
            <p className="mt-1 text-[13.5px] text-muted">Dubai Islamic Bank pays your landlord the full year upfront, so you keep the landlord's discount for a single payment. You pay monthly under an Ijara plan. On-time payments build a credit profile you can share.</p>
            <div className="mt-4 grid grid-cols-3 gap-3">{[["From", "AED 24,000 a year"], ["Plan fee", "4.9% a year"], ["Decision", "Same day"]].map(([k, v]) => <div key={k} className="rounded-[14px] bg-surface-2 p-3 hairline"><div className="text-[11.5px] text-subtle">{k}</div><div className="text-[13.5px] font-semibold">{v}</div></div>)}</div>
            <Button className="mt-4" icon="search" onClick={() => go("c.explore", undefined, { purpose: "rent" })}>Find a home to rent</Button>
          </Card>
          <Card className="p-5">
            <div className="text-[15px] font-semibold">What you need</div>
            <ul className="mt-3 space-y-2.5 text-[13.5px]">
              {["Emirates ID through UAE Pass", "Salary band from your employer's payroll (Bayzat and WPS employers)", "A home listed on Amlak with a valid permit", "A UAE bank account for the monthly debit"].map((x) => <li key={x} className="flex gap-2.5"><Icon name="circle-check" className="mt-0.5 size-4 shrink-0 text-success" />{x}</li>)}
            </ul>
          </Card>
        </div>
      )}

      {tab === "refinance" && (
        <Card className="p-6">
          <div className="max-w-2xl">
            <div className="text-[17px] font-semibold">Move your finance to a better rate</div>
            <p className="mt-1 text-[13.5px] text-muted">Share your current finance statement through Open Finance. Partner banks quote a buy-out and a new rate; the trustee re-registers the financing with DLD. Early settlement fees are capped by the Central Bank at 1% of the amount outstanding, up to AED 10,000.</p>
            <Button className="mt-4" icon="refresh-cw" onClick={() => toast("Request sent", { description: "Banks quote within two working days." })}>Ask for buy-out offers</Button>
          </div>
        </Card>
      )}

      {cases.length > 0 && (
        <Section title="Your applications">
          <div className="grid gap-3 md:grid-cols-2">{cases.map((c) => <CaseCard key={c.id} c={c} />)}</div>
        </Section>
      )}

      <Sheet open={apply} onOpenChange={setApply} title="Apply to partner banks" sub={`${aed(amount)} over ${years} years`} footer={<Button full size="lg" icon="fingerprint" onClick={() => {
        const c = createCase("homefin", property ? `Home finance for ${property.building}` : `Home finance, ${aed(price, { compact: true })} home`, { customer: me.id, agent: listing?.agentId, valuer: "valustrat", trustee: "conveyance", takaful: "salama" }, {
          propertyId: property?.id, amount, finance: { product: "Home finance Ijara", amount, price, tenorYears: years, income, offers: [] },
        });
        setApply(false); toast.success("Application started", { description: "Give consent once and it goes to every partner bank." }); go("case", c.id);
      }}>Continue with UAE Pass</Button>}>
        <div className="space-y-3 text-[13.5px]">
          <p className="text-muted">One application reaches every partner bank. You consent once, by purpose, and can withdraw consent in Consents at any time.</p>
          <Card className="p-4">
            <div className="text-[13px] font-semibold">You will share</div>
            <ul className="mt-2 space-y-1.5 text-muted">
              <li>Identity from UAE Pass</li><li>Salary credits and balances, 6 months, through Lean (Open Finance)</li><li>Credit report from AECB</li><li>The property record, if you have chosen a home</li>
            </ul>
          </Card>
          <div className="flex flex-wrap gap-2">{BANKS.map((b) => <OrgLogo key={b.id} org={orgs.find((o) => o.id === b.id)} size={34} />)}</div>
        </div>
      </Sheet>
    </div>
  );
}

function Slider({ label, value, min, max, step, onChange, fmt }: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void; fmt: (v: number) => string }) {
  return (
    <div>
      <div className="flex items-baseline justify-between"><span className="text-[13px] font-semibold">{label}</span><span className="text-[14px] font-semibold tabular">{fmt(value)}</span></div>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="mt-2 w-full accent-[var(--brand)]" aria-label={label} />
    </div>
  );
}
