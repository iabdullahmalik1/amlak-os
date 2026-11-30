import * as React from "react";
import { toast } from "sonner";
import { useOS, usePersona, useRole } from "@/os/store";
import { COMMUNITIES } from "@/os/seed/properties";
import type { Listing, Property } from "@/os/types";
import { aed, cn, num, pct } from "@/lib/utils";
import { go, back } from "@/lib/router";
import { Icon } from "@/ui/icon";
import { Avatar, Badge, Button, Card, CardHeader, Chips, Empty, Field, Input, KV, OrgLogo, PageHeader, Photo, Section, Segmented, Select, Sheet } from "@/ui/kit";
import { ListingCard, MoneyLine, TokenCard } from "@/ui/domain";
import type { ScreenProps } from "../shared";

type Purpose = "sale" | "rent";

export function Explore({ query }: ScreenProps) {
  const listings = useOS((s) => s.listings.filter((l) => l.status === "live"));
  const properties = useOS((s) => s.properties);
  const role = useRole();
  const [purpose, setPurpose] = React.useState<Purpose>((query.get("purpose") as Purpose) ?? (role.key === "tenant" ? "rent" : "sale"));
  const [beds, setBeds] = React.useState("any");
  const [kind, setKind] = React.useState("all");
  const [community, setCommunity] = React.useState("All communities");
  const [sort, setSort] = React.useState("featured");
  const [view, setView] = React.useState<"grid" | "map">("grid");
  const [q, setQ] = React.useState("");

  const rows = React.useMemo(() => {
    const list = listings.filter((l) => l.purpose === purpose).map((l) => ({ l, p: properties.find((p) => p.id === l.propertyId)! })).filter(({ p }) => {
      if (beds !== "any" && (beds === "3" ? p.beds < 3 : String(p.beds) !== beds)) return false;
      if (kind === "offplan" && p.status !== "Off-plan") return false;
      if (kind === "ready" && p.status !== "Ready") return false;
      if (kind === "villa" && !(p.type === "Villa" || p.type === "Townhouse")) return false;
      if (community !== "All communities" && p.community !== community) return false;
      if (q && !`${p.building} ${p.community} ${p.title}`.toLowerCase().includes(q.toLowerCase())) return false;
      return true;
    });
    return list.sort((a, b) => sort === "low" ? a.l.price - b.l.price : sort === "high" ? b.l.price - a.l.price : sort === "yield" ? b.p.rent / b.p.value - a.p.rent / a.p.value : Number(!!b.l.featured) - Number(!!a.l.featured));
  }, [listings, properties, purpose, beds, kind, community, sort, q]);

  return (
    <div>
      <PageHeader title={purpose === "sale" ? "Homes for sale" : "Homes to rent"} sub="Every listing on Amlak carries a valid Trakheesi permit, a licensed agent and a title checked with Dubai REST." actions={<Segmented value={view} onChange={setView} options={[{ value: "grid", label: "List", icon: "layout-grid" }, { value: "map", label: "Map", icon: "map" }]} />} />
      <div className="sticky top-0 z-10 -mx-4 mb-4 space-y-3 bg-background/90 px-4 py-2 backdrop-blur md:static md:mx-0 md:bg-transparent md:px-0 md:py-0 md:backdrop-blur-none">
        <div className="flex flex-wrap items-center gap-2">
          <Segmented value={purpose} onChange={setPurpose} options={[{ value: "sale", label: "Buy" }, { value: "rent", label: "Rent" }]} />
          <div className="relative min-w-[200px] flex-1">
            <Icon name="search" className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-subtle" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Building, community or area" className="h-10 w-full rounded-full bg-surface pl-10 pr-4 text-[14px] outline-none hairline focus:shadow-[0_0_0_3px_color-mix(in_oklab,var(--brand)_22%,transparent)]" />
          </div>
          <select value={community} onChange={(e) => setCommunity(e.target.value)} className="h-10 rounded-full bg-surface px-4 text-[13.5px] font-semibold outline-none hairline">
            <option>All communities</option>{Object.keys(COMMUNITIES).map((c) => <option key={c}>{c}</option>)}
          </select>
          <select value={sort} onChange={(e) => setSort(e.target.value)} className="h-10 rounded-full bg-surface px-4 text-[13.5px] font-semibold outline-none hairline">
            <option value="featured">Featured first</option><option value="low">Lowest price</option><option value="high">Highest price</option><option value="yield">Highest rental yield</option>
          </select>
        </div>
        <div className="flex flex-wrap gap-2">
          <Chips value={beds} onChange={setBeds} options={[{ value: "any", label: "Any beds" }, { value: "0", label: "Studio" }, { value: "1", label: "1 bed" }, { value: "2", label: "2 beds" }, { value: "3", label: "3+ beds" }]} />
          <Chips value={kind} onChange={setKind} options={[{ value: "all", label: "All" }, { value: "ready", label: "Ready" }, { value: "offplan", label: "Off-plan" }, { value: "villa", label: "Villas and townhouses" }]} />
        </div>
      </div>
      <div className="mb-3 text-[13px] text-muted">{rows.length} verified {purpose === "sale" ? "homes for sale" : "rentals"}</div>
      {view === "map" ? <MapView rows={rows} /> : rows.length ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{rows.map(({ l, p }) => <ListingCard key={l.id} listing={l} property={p} onOpen={() => go("c.property", l.id)} />)}</div>
      ) : <Empty icon="search" title="No homes match" text="Widen the filters or try another community." />}
    </div>
  );
}

/** A schematic map of Dubai: coastline, Sheikh Zayed Road and the communities, with a pin per home. */
export function MapView({ rows }: { rows: { l: Listing; p: Property }[] }) {
  const [active, setActive] = React.useState<string | null>(rows[0]?.l.id ?? null);
  const sel = rows.find((r) => r.l.id === active);
  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
      <Card className="relative aspect-[4/3] overflow-hidden lg:aspect-auto lg:h-[560px]">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full">
          <defs>
            <linearGradient id="sea" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stopColor="#cfe6ee" /><stop offset="1" stopColor="#b7d7e2" /></linearGradient>
            <pattern id="dots" width="2.2" height="2.2" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="0.18" fill="#0c653a" opacity="0.18" /></pattern>
          </defs>
          <rect width="100" height="100" fill="var(--surface-2)" />
          <rect width="100" height="100" fill="url(#dots)" />
          <path d="M0,0 L100,0 L100,12 C88,16 80,18 72,14 C64,12 56,18 46,22 C36,26 28,30 18,36 C12,40 6,46 0,50 Z" fill="url(#sea)" opacity="0.9" />
          <path d="M14,30 C17,26 24,26 26,30 C27,33 22,36 19,35 C16,34 13,33 14,30 Z" fill="#e9f1ec" stroke="#0c653a" strokeOpacity="0.25" strokeWidth="0.2" />
          <path d="M84,26 C86,30 87,36 84,42 C81,46 76,44 75,40" fill="none" stroke="#9cc6d4" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M4,62 C20,54 36,46 52,40 C62,36 72,28 92,18" fill="none" stroke="#dfc42b" strokeOpacity="0.55" strokeWidth="0.8" strokeLinecap="round" />
          <path d="M30,96 C38,80 46,66 56,58 C64,52 74,48 96,44" fill="none" stroke="#0c653a" strokeOpacity="0.18" strokeWidth="0.5" strokeDasharray="1.2 1" />
        </svg>
        <div className="absolute left-3 top-3 rounded-full bg-surface/90 px-3 py-1 text-[11.5px] font-semibold text-muted shadow-1 backdrop-blur">Dubai · Sheikh Zayed Road in gold</div>
        {Object.entries(COMMUNITIES).map(([name, c]) => <span key={name} className="pointer-events-none absolute -translate-x-1/2 translate-y-3 whitespace-nowrap text-[9.5px] font-semibold uppercase tracking-[0.04em] text-subtle" style={{ left: `${c.x}%`, top: `${c.y}%` }}>{name}</span>)}
        {rows.map(({ l, p }) => (
          <button key={l.id} type="button" onClick={() => setActive(l.id)} className={cn("absolute -translate-x-1/2 -translate-y-full rounded-full px-2 py-1 text-[11px] font-bold shadow-2 transition-[transform,background-color] duration-200 hover:z-10 hover:scale-110", active === l.id ? "z-10 scale-110 bg-deep text-[#ead567]" : "bg-surface text-foreground hairline")} style={{ left: `${p.x}%`, top: `${p.y}%` }}>
            {aed(l.price, { compact: true }).replace("AED ", "")}
          </button>
        ))}
      </Card>
      <div className="space-y-3">
        {sel ? <ListingCard listing={sel.l} property={sel.p} onOpen={() => go("c.property", sel.l.id)} /> : <Empty icon="map-pin" title="Pick a home on the map" />}
        <Card className="p-4 text-[12.5px] text-muted">Positions are by community. Exact addresses are shared after a viewing is confirmed, with the owner's consent.</Card>
      </div>
    </div>
  );
}

/* ------------------------------ Property page ------------------------------ */

export function PropertyDetail({ param }: ScreenProps) {
  const listing = useOS((s) => s.listings.find((l) => l.id === param));
  const property = useOS((s) => s.properties.find((p) => p.id === listing?.propertyId));
  const agent = useOS((s) => s.people.find((p) => p.id === listing?.agentId));
  const agency = useOS((s) => s.orgs.find((o) => o.id === listing?.agencyId));
  const developer = useOS((s) => s.orgs.find((o) => o.id === property?.developerId));
  const token = useOS((s) => s.tokens.find((t) => t.propertyId === property?.id && (t.status === "Offer open" || t.status === "Live")));
  const me = usePersona();
  const role = useRole();
  const saved = useOS((s) => (s.saved[me.id] ?? []).includes(param ?? ""));
  const toggle = useOS((s) => s.toggleSave);
  const createCase = useOS((s) => s.createCase);
  const existing = useOS((s) => s.cases.find((c) => c.propertyId === property?.id && c.parties.customer === me.id && c.status === "active"));
  const [sheet, setSheet] = React.useState<null | "viewing" | "offer" | "rent" | "gallery">(null);
  const [photo, setPhoto] = React.useState(0);
  if (!listing || !property) return <Empty title="This listing is no longer live" action={<Button onClick={() => go("c.explore")}>Explore homes</Button>} />;
  const p = property;
  const sale = listing.purpose === "sale";
  const dld = Math.round(listing.price * 0.04);
  const loan = Math.round(listing.price * 0.8);
  const monthly = Math.round((loan * (4.29 / 1200)) / (1 - Math.pow(1 + 4.29 / 1200, -300)));
  const overseas = me.residency === "overseas";

  return (
    <div>
      <button type="button" onClick={() => back("c.explore")} className="mb-3 inline-flex items-center gap-1 text-[13.5px] font-semibold text-muted hover:text-foreground"><Icon name="chevron-left" className="size-4" /> Homes</button>
      <div className="grid gap-2 md:grid-cols-[2fr_1fr] md:grid-rows-2">
        <button type="button" onClick={() => setSheet("gallery")} className="md:row-span-2"><Photo k={p.images[0]} className="aspect-[4/3] rounded-[22px] md:aspect-auto md:h-full md:min-h-[420px]" w={1400}>
          <div className="absolute left-4 top-4 flex flex-wrap gap-1.5">
            <span className="inline-flex h-7 items-center gap-1 rounded-full bg-white/92 px-2.5 text-[12px] font-bold text-deep"><Icon name="badge-check" className="size-4 text-[#0c653a]" /> Verified listing</span>
            {listing.tour3d && <span className="inline-flex h-7 items-center gap-1 rounded-full bg-black/50 px-2.5 text-[12px] font-semibold text-white backdrop-blur"><Icon name="box" className="size-4" /> 3D tour by Matterport</span>}
          </div>
          <span className="absolute bottom-4 right-4 inline-flex h-8 items-center gap-1.5 rounded-full bg-black/55 px-3 text-[12.5px] font-semibold text-white backdrop-blur"><Icon name="image" className="size-4" /> {p.images.length} photos</span>
        </Photo></button>
        <Photo k={p.images[1]} className="hidden rounded-[22px] md:block" w={700} />
        <Photo k={p.images[2]} className="hidden rounded-[22px] md:block" w={700} />
      </div>

      <div className="mt-5 grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="min-w-0">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="text-[13px] font-semibold text-muted">{p.community}{developer ? ` · ${developer.short}` : ""}</div>
              <h1 className="mt-0.5 text-[26px] font-bold tracking-[-0.03em] md:text-[30px]">{p.title}</h1>
              <div className="mt-2 flex flex-wrap items-center gap-3 text-[14px] text-muted">
                <span className="inline-flex items-center gap-1.5"><Icon name="bed-double" className="size-4" />{p.beds === 0 ? "Studio" : `${p.beds} bedrooms`}</span>
                <span className="inline-flex items-center gap-1.5"><Icon name="bath" className="size-4" />{p.baths} bathrooms</span>
                <span className="inline-flex items-center gap-1.5"><Icon name="ruler" className="size-4" />{num(p.area)} sq ft</span>
                {p.floor && <span className="inline-flex items-center gap-1.5"><Icon name="building" className="size-4" />Floor {p.floor}</span>}
              </div>
            </div>
            <button type="button" onClick={() => toggle(me.id, listing.id)} aria-label="Save" className="grid size-11 shrink-0 place-items-center rounded-full bg-surface shadow-1 hairline"><Icon name="heart" className={cn("size-5", saved ? "fill-[#d1343b] text-[#d1343b]" : "text-muted")} /></button>
          </div>

          <Card className="mt-5 p-5">
            <div className="text-[13px] font-semibold text-muted">Checked by Amlak OS before publishing</div>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
              {[
                ["Agent licence", `${agent?.name}, ${agency?.short}`, "Dubai REST"],
                ["Advertising permit", `Trakheesi ${listing.permit}`, "Trakheesi"],
                ["Title", p.status === "Ready" ? `Title deed ${p.titleDeed}` : "Oqood, registered project", "Dubai REST"],
                ["Photos", "Match the unit and the floor plan", "Image check"],
              ].map(([k, v, src]) => (
                <div key={k} className="flex items-start gap-3 rounded-[14px] bg-surface-2 p-3 hairline">
                  <span className="mt-0.5 grid size-7 place-items-center rounded-full bg-success-soft text-success"><Icon name="check" className="size-3.5" strokeWidth={3} /></span>
                  <span className="min-w-0"><span className="block text-[13px] font-semibold">{k}</span><span className="block truncate text-[12.5px] text-muted">{v}</span><span className="text-[11px] font-medium text-subtle">{src}</span></span>
                </div>
              ))}
            </div>
          </Card>

          <Section title="About this home">
            <p className="text-[15px] leading-relaxed text-muted">{p.title} in {p.building}, {p.community}. {p.view ? `${p.view}. ` : ""}{p.furnished ? "Furnished. " : "Unfurnished. "}{p.status === "Off-plan" ? `Handover ${p.handover}, with payments released from the project escrow only on certified stages.` : `Built ${p.built}. Service charge AED ${p.serviceCharge} a sq ft a year, paid through Mollak.`}</p>
            <div className="mt-4 flex flex-wrap gap-2">{p.amenities.map((a) => <Badge key={a} tone="neutral">{a}</Badge>)}</div>
          </Section>

          {sale ? (
            <Section title="What it costs to buy" sub="Dubai Land Department and market fees, 2026">
              <Card className="p-5">
                <MoneyLine label="Price" value={aed(listing.price)} />
                <MoneyLine label="DLD transfer fee" sub="4% of the price" value={aed(dld)} />
                <MoneyLine label="Registration trustee" sub="AED 4,000 plus VAT" value={aed(4200)} />
                <MoneyLine label="Title deed and map" value={aed(520)} />
                <MoneyLine label="Agency commission" sub="2% plus VAT" value={aed(Math.round(listing.price * 0.021))} />
                <MoneyLine label="Financing registration, if financed" sub="0.25% of the amount plus AED 290" value={aed(Math.round(loan * 0.0025) + 290)} />
                <MoneyLine strong label="Cash needed with 80% finance" value={aed(listing.price * 0.2 + dld + 4200 + 520 + Math.round(listing.price * 0.021) + Math.round(loan * 0.0025) + 290)} />
              </Card>
            </Section>
          ) : (
            <Section title="What it costs to rent">
              <Card className="p-5">
                <MoneyLine label="Annual rent" value={aed(listing.price)} />
                <MoneyLine label="Security deposit" sub="5% unfurnished, refundable" value={aed(Math.round(listing.price * 0.05))} />
                <MoneyLine label="Ejari registration" sub="Online through Dubai REST" value={aed(177.75, { decimals: true })} />
                <MoneyLine label="Agency fee" sub="5% plus VAT" value={aed(Math.round(listing.price * 0.0525))} />
                <MoneyLine strong label="Or pay monthly" sub="Ijara plan funded by Dubai Islamic Bank" value={`${aed(Math.round((listing.price * 1.049) / 12))} a month`} />
              </Card>
            </Section>
          )}

          {token && (
            <Section title="Prefer to own a share?" sub="This building has DLD-registered tokens on Amlak">
              <TokenCard t={token} onOpen={() => go("c.asset", token.id)} />
            </Section>
          )}

          <Section title="Where it is">
            <Card className="relative h-[220px] overflow-hidden">
              <MiniMap x={p.x} y={p.y} label={p.community} />
            </Card>
          </Section>
        </div>

        <div className="space-y-4 lg:sticky lg:top-0 lg:self-start">
          <Card className="p-5">
            <div className="text-[13px] font-semibold text-muted">{sale ? "Asking price" : "Annual rent"}</div>
            <div className="mt-1 text-[32px] font-bold tabular tracking-[-0.03em]">{aed(listing.price)}</div>
            {sale && <div className="mt-1 text-[13px] text-muted">From <b className="text-foreground tabular">{aed(monthly)}</b> a month with 80% Islamic finance at 4.29%</div>}
            <div className="mt-4 grid gap-2">
              {existing ? (
                <Button full size="lg" icon="route" onClick={() => go("case", existing.id)}>Continue your {existing.journey === "rent" ? "rental" : "purchase"}</Button>
              ) : sale ? (
                <>
                  <Button full size="lg" icon="calendar" onClick={() => setSheet("viewing")}>Book a viewing</Button>
                  <Button full size="lg" variant="secondary" icon="file-signature" onClick={() => setSheet("offer")}>Make an offer</Button>
                  <Button full size="lg" variant="outline" icon="landmark" onClick={() => go("c.finance", undefined, { price: String(listing.price), listing: listing.id })}>See finance offers</Button>
                </>
              ) : (
                <>
                  <Button full size="lg" icon="key-round" onClick={() => setSheet("rent")}>Apply to rent</Button>
                  <Button full size="lg" variant="outline" icon="calendar" onClick={() => setSheet("viewing")}>Book a viewing</Button>
                </>
              )}
            </div>
            {overseas && sale && <p className="mt-3 rounded-[12px] bg-info-soft p-3 text-[12.5px] text-info">Buying from abroad: sign with a verified passport and face check, and transfer through the registration trustee with a power of attorney or by video.</p>}
          </Card>
          <Card className="p-4">
            <div className="flex items-center gap-3">
              <Avatar person={agent} size={46} />
              <div className="min-w-0 flex-1"><div className="flex items-center gap-1.5 text-[14.5px] font-semibold">{agent?.name}<Icon name="badge-check" className="size-4 text-brand-ink" /></div><div className="text-[12.5px] text-muted">{agency?.name} · replies in about 6 min</div></div>
              <OrgLogo org={agency} size={34} />
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Button variant="outline" icon="message-circle" onClick={() => toast.success("Message sent", { description: `${agent?.name} usually replies within minutes.` })}>Message</Button>
              <Button variant="outline" icon="phone" onClick={() => toast("Calling through Amlak", { description: "Numbers stay private on both sides." })}>Call</Button>
            </div>
          </Card>
          <Card className="p-4 text-[12.5px] leading-relaxed text-muted"><b className="text-foreground">Your data stays yours.</b> The agent sees only that your budget is verified; your statements stay with you. Every share of your data is recorded in Consents.</Card>
        </div>
      </div>

      <ViewingSheet open={sheet === "viewing"} onOpenChange={(o) => !o && setSheet(null)} listing={listing} property={p} />
      <OfferSheet open={sheet === "offer"} onOpenChange={(o) => !o && setSheet(null)} listing={listing} property={p} onConfirm={(price) => {
        const c = createCase("buy", p.title, { customer: me.id, agent: listing.agentId, agency: listing.agencyId, landlord: p.ownerId ?? "c015", trustee: "conveyance" }, { propertyId: p.id, amount: price });
        setSheet(null); toast.success("Offer started", { description: "Prove your budget once to send it to the seller." }); go("case", c.id);
      }} />
      <RentSheet open={sheet === "rent"} onOpenChange={(o) => !o && setSheet(null)} listing={listing} property={p} onConfirm={(monthlyPlan) => {
        const c = createCase("rent", p.title, { customer: me.id, agent: listing.agentId, agency: listing.agencyId, landlord: p.ownerId ?? "c025" }, { propertyId: p.id, amount: listing.price });
        if (monthlyPlan) createCase("rentfin", `Monthly rent for ${p.building}`, { customer: me.id, employer: "bayzat", bank: "dib" }, { propertyId: p.id, amount: listing.price });
        setSheet(null); toast.success("Application started", { description: "Prove your income privately to send it to the landlord." }); go("case", c.id);
      }} />
      <Sheet open={sheet === "gallery"} onOpenChange={(o) => !o && setSheet(null)} title={p.building} sub={`${photo + 1} of ${p.images.length}`} wide>
        <Photo k={p.images[photo]} className="aspect-[4/3] rounded-[18px]" w={1600} />
        <div className="mt-3 flex gap-2">{p.images.map((k, i) => <button key={k + i} type="button" onClick={() => setPhoto(i)} className={cn("overflow-hidden rounded-[12px] ring-2", i === photo ? "ring-brand" : "ring-transparent")}><Photo k={k} className="size-20" w={300} /></button>)}</div>
      </Sheet>
    </div>
  );
}

export function MiniMap({ x, y, label }: { x: number; y: number; label: string }) {
  return (
    <>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full">
        <rect width="100" height="100" fill="var(--surface-2)" />
        <path d="M0,0 L100,0 L100,12 C88,16 80,18 72,14 C64,12 56,18 46,22 C36,26 28,30 18,36 C12,40 6,46 0,50 Z" fill="#c7e0e9" />
        <path d="M4,62 C20,54 36,46 52,40 C62,36 72,28 92,18" fill="none" stroke="#dfc42b" strokeOpacity="0.6" strokeWidth="0.8" />
      </svg>
      <span className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${x}%`, top: `${y}%` }}>
        <span className="absolute inset-0 -m-3 rounded-full bg-brand/20 ping-soft" />
        <span className="relative grid size-9 place-items-center rounded-full bg-deep text-[#ead567] shadow-2"><Icon name="house" className="size-4" /></span>
      </span>
      <span className="absolute bottom-3 left-3 rounded-full bg-surface/90 px-3 py-1 text-[12px] font-semibold shadow-1">{label}</span>
    </>
  );
}

function ViewingSheet({ open, onOpenChange, listing, property }: { open: boolean; onOpenChange: (o: boolean) => void; listing: Listing; property: Property }) {
  const me = usePersona();
  const [slot, setSlot] = React.useState(1);
  const [mode, setMode] = React.useState<"inperson" | "video" | "tour">("inperson");
  const days = Array.from({ length: 5 }, (_, i) => new Date(Date.now() + (i + 1) * 864e5));
  const [day, setDay] = React.useState(0);
  const slots = ["10:00", "12:30", "15:00", "17:30", "19:00"];
  return (
    <Sheet open={open} onOpenChange={onOpenChange} title="Book a viewing" sub={property.title} footer={<Button full size="lg" icon="calendar-check" onClick={() => {
      useOS.setState((s) => ({ leads: [{ id: `ld${Date.now()}`, listingId: listing.id, personId: me.id, agentId: listing.agentId, stage: "viewing", source: "Amlak app", createdAt: new Date().toISOString(), viewingAt: new Date(days[day].setHours(+slots[slot].slice(0, 2), +slots[slot].slice(3))).toISOString(), budgetProof: true }, ...s.leads] }));
      useOS.getState().log({ title: "Viewing requested", detail: `${property.title}, ${days[day].toDateString()} ${slots[slot]}`, tone: "info", actors: ["agent", "customer"], business: "portal" });
      onOpenChange(false); toast.success("Viewing requested", { description: `${days[day].toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short" })} at ${slots[slot]}. The agent confirms in the app.` });
    }}>Request viewing</Button>}>
      <Segmented value={mode} onChange={setMode} options={[{ value: "inperson", label: "In person" }, { value: "video", label: "Video call" }, { value: "tour", label: "3D tour" }]} className="mb-4" />
      <div className="mb-3 text-[13px] font-semibold">Day</div>
      <div className="mb-4 grid grid-cols-5 gap-2">{days.map((d, i) => <button key={i} type="button" onClick={() => setDay(i)} className={cn("rounded-[14px] py-2.5 text-center hairline", day === i ? "bg-deep text-white" : "bg-surface")}><div className="text-[11px] font-semibold uppercase opacity-70">{d.toLocaleDateString("en-GB", { weekday: "short" })}</div><div className="text-[17px] font-bold">{d.getDate()}</div></button>)}</div>
      <div className="mb-3 text-[13px] font-semibold">Time</div>
      <div className="grid grid-cols-3 gap-2">{slots.map((s, i) => <button key={s} type="button" onClick={() => setSlot(i)} className={cn("h-11 rounded-[12px] text-[14px] font-semibold hairline", slot === i ? "bg-brand text-brand-fg" : "bg-surface")}>{s}</button>)}</div>
      <p className="mt-4 text-[12.5px] text-muted">Your verified budget is shared with the agent as a yes or no proof. Your statements are not.</p>
    </Sheet>
  );
}

function OfferSheet({ open, onOpenChange, listing, property, onConfirm }: { open: boolean; onOpenChange: (o: boolean) => void; listing: Listing; property: Property; onConfirm: (price: number) => void }) {
  const [price, setPrice] = React.useState(String(Math.round(listing.price * 0.97 / 1000) * 1000));
  const [fin, setFin] = React.useState(true);
  return (
    <Sheet open={open} onOpenChange={onOpenChange} title="Make an offer" sub={property.title} footer={<Button full size="lg" icon="arrow-right" onClick={() => onConfirm(parseInt(price))}>Start the offer</Button>}>
      <Field label="Your offer (AED)" hint={`Asking ${aed(listing.price)}. Offers within 5% are accepted most often in ${property.community}.`}><Input inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value.replace(/[^0-9]/g, ""))} /></Field>
      <div className="mt-4 flex items-center justify-between rounded-[14px] bg-surface p-3.5 hairline">
        <span><span className="block text-[14px] font-semibold">I will use finance</span><span className="block text-[12.5px] text-muted">Partner banks quote in the Finance tab</span></span>
        <button type="button" role="switch" aria-checked={fin} onClick={() => setFin(!fin)} className={cn("relative h-[26px] w-[44px] rounded-full transition-colors", fin ? "bg-brand" : "bg-gray-6")}><span className={cn("absolute top-[3px] size-5 rounded-full bg-white shadow-1 transition-[left]", fin ? "left-[21px]" : "left-[3px]")} /></button>
      </div>
      <Card className="mt-4 p-4">
        <div className="text-[13px] font-semibold">What happens next</div>
        <ol className="mt-2 space-y-1.5 text-[13px] text-muted">
          <li>1. You prove your budget once through Open Finance.</li>
          <li>2. The agent confirms the viewing and presents the offer.</li>
          <li>3. You sign Form F with UAE Pass; the seller countersigns.</li>
          <li>4. Amlak OS requests the developer NOC from Mollak.</li>
          <li>5. The trustee books the transfer and DLD issues your title deed.</li>
        </ol>
      </Card>
    </Sheet>
  );
}

function RentSheet({ open, onOpenChange, listing, property, onConfirm }: { open: boolean; onOpenChange: (o: boolean) => void; listing: Listing; property: Property; onConfirm: (monthly: boolean) => void }) {
  const [plan, setPlan] = React.useState<"monthly" | "cheques">("monthly");
  return (
    <Sheet open={open} onOpenChange={onOpenChange} title="Apply to rent" sub={property.title} footer={<Button full size="lg" icon="arrow-right" onClick={() => onConfirm(plan === "monthly")}>Send application</Button>}>
      <div className="text-[13px] font-semibold">How would you like to pay?</div>
      <div className="mt-2 grid gap-2">
        {[
          { v: "monthly" as const, t: "Monthly", d: `${aed(Math.round((listing.price * 1.049) / 12))} a month. Dubai Islamic Bank pays the landlord for the year under an Ijara plan.` },
          { v: "cheques" as const, t: "Four cheques", d: `${aed(listing.price / 4)} every three months, post-dated.` },
        ].map((o) => (
          <button key={o.v} type="button" onClick={() => setPlan(o.v)} className={cn("rounded-[16px] p-4 text-left transition", plan === o.v ? "bg-brand-soft ring-2 ring-brand" : "bg-surface hairline")}>
            <div className="text-[15px] font-semibold">{o.t}</div><div className="mt-0.5 text-[13px] text-muted">{o.d}</div>
          </button>
        ))}
      </div>
      <Card className="mt-4 p-4">
        <KV rows={[["Income proof", "Salary band from your employer's payroll"], ["Contract", "Unified tenancy contract, signed with UAE Pass"], ["Registration", "Ejari, the same day"], ["Move-in", "DEWA and internet booked in the app"]]} />
      </Card>
    </Sheet>
  );
}

export function useListingFor(propertyId: string) {
  return useOS((s) => s.listings.find((l) => l.propertyId === propertyId && l.status === "live"));
}

export function CommunityPill({ name }: { name: string }) {
  return <Badge tone="neutral" icon="map-pin">{name}</Badge>;
}

