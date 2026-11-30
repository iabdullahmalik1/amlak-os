import * as React from "react";
import { useOS } from "@/os/store";
import { CARE_ID } from "@/os/chat";
import { cn } from "@/lib/utils";
import { go, useRoute } from "@/lib/router";
import { Icon } from "@/ui/icon";
import { Avatar, Badge } from "@/ui/kit";
import { usePresence } from "@/lib/live";
import { Composer, Thread, useInbox } from "@/chat/thread";
import { FLAG } from "@/lib/kyc-countries";
import { ModuleHeader, Pairs } from "./ui";
import { CallButtons } from "@/chat/call";

/* Amlak Care: every customer conversation in one inbox, answered live by the team. */

const when = (iso: string) => {
  const m = (Date.now() - new Date(iso).getTime()) / 60000;
  return m < 60 ? `${Math.max(1, Math.round(m))}m` : m < 1440 ? new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) : new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
};

export function CareInbox({ param }: { param?: string }) {
  usePresence(CARE_ID);
  const rows = useInbox(CARE_ID, "support");
  const people = useOS((s) => s.people);
  const r = useRoute();
  const [q, setQ] = React.useState("");
  const [filter, setFilter] = React.useState<"all" | "unread">("all");
  const sel = param ?? rows[0]?.chat.id;
  const shown = rows.filter((x) => (filter === "all" || x.unread > 0) && (!q || people.find((p) => p.id === x.chat.members.find((m) => m !== CARE_ID))?.name.toLowerCase().includes(q.toLowerCase())));
  const unread = rows.reduce((a, x) => a + x.unread, 0);
  const chat = rows.find((x) => x.chat.id === sel)?.chat;
  const customer = people.find((p) => p.id === chat?.members.find((m) => m !== CARE_ID));
  return (
    <div>
      <ModuleHeader icon="headphones" title="Amlak Care" kpis={[["Open conversations", rows.length], ["Unread", unread], ["First reply", "2 min", "median today"], ["Resolved today", 46], ["Satisfaction", "4.8 of 5", "last 30 days"], ["Agents online", 3]]} />
      <div className="grid h-[calc(100dvh-330px)] min-h-[520px] overflow-hidden rounded-[18px] bg-surface hairline lg:grid-cols-[320px_minmax(0,1fr)] 2xl:grid-cols-[330px_minmax(0,1fr)_320px]">
        <div className="flex min-h-0 flex-col border-e border-[var(--border)]">
          <div className="space-y-2.5 border-b border-[var(--border)] p-3">
            <label className="flex h-9 items-center gap-2 rounded-[10px] bg-surface-3 px-3 text-[14px]"><Icon name="search" className="size-4 text-muted" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Customer name" className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-subtle" /></label>
            <div className="flex gap-1.5">{(["all", "unread"] as const).map((f) => <button key={f} type="button" onClick={() => setFilter(f)} className={cn("h-7 rounded-full px-3 text-[12px] font-semibold capitalize", filter === f ? "bg-foreground text-background" : "bg-surface-3 text-muted")}>{f}{f === "unread" && unread ? ` ${unread}` : ""}</button>)}</div>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto scrollbar-thin">
            {shown.map(({ chat: c, last, unread: u }) => {
              const p = people.find((x) => x.id === c.members.find((m) => m !== CARE_ID));
              return (
                <button key={c.id} type="button" onClick={() => go(r.screen, c.id)} className={cn("flex w-full gap-3 border-b border-[var(--border)] px-3 py-3 text-start", sel === c.id ? "bg-brand-soft/50" : "hover:bg-surface-2")}>
                  <Avatar person={p} size={38} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline gap-2"><span className={cn("min-w-0 flex-1 truncate text-[14px]", u ? "font-bold" : "font-semibold")}>{p?.name}</span><span className="shrink-0 text-[11px] text-subtle">{last && when(last.at)}</span></span>
                    <span className="flex items-center gap-1.5"><span className={cn("min-w-0 flex-1 truncate text-[13px]", u ? "text-foreground" : "text-subtle")}>{last?.from === CARE_ID ? "You: " : ""}{last?.text}</span>{u > 0 && <span className="grid min-w-[18px] place-items-center rounded-full bg-brand px-1 text-[11px] font-bold leading-[18px] text-white">{u}</span>}</span>
                  </span>
                </button>
              );
            })}
            {!shown.length && <div className="px-4 py-10 text-center text-[13px] text-muted">No conversations</div>}
          </div>
        </div>
        {chat ? (
          <div className="flex min-h-0 min-w-0 flex-col">
            <div className="flex h-[60px] shrink-0 items-center gap-3 border-b border-[var(--border)] px-4">
              <Avatar person={customer} size={36} />
              <div className="min-w-0 flex-1"><div className="truncate text-[15px] font-semibold">{customer?.name}</div><div className="truncate text-[12px] text-muted">{customer?.email} · replying as Amlak Care</div></div>
              <CallButtons personId={customer?.id} chatId={chat.id} />
              <button type="button" onClick={() => go("o.crm", customer?.id)} className="h-8 rounded-full bg-surface-3 px-3 text-[12px] font-semibold">Customer 360</button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3 scrollbar-thin"><div className="mx-auto max-w-[720px]"><Thread chatId={chat.id} me={CARE_ID} /></div></div>
            <div className="shrink-0 border-t border-[var(--border)] p-3"><Composer chat={chat} me={CARE_ID} placeholder={`Reply to ${customer?.name.split(" ")[0] ?? ""}`} quick={[["Greeting", `Hi ${customer?.name.split(" ")[0] ?? ""} 👋 Thanks for your message, I'm looking into it now.`], ["Deposit times", "Card and Apple Pay arrive at once, UAE transfers in minutes, international transfers in one business day."], ["Verified", "Your account is verified 🎉 You can add money and invest now."], ["Need a document", "Could you upload a bank statement under three months that shows your address? You can do it from Account."]]} /></div>
          </div>
        ) : <div className="hidden place-items-center text-muted lg:grid">Select a conversation</div>}
        {customer && <CustomerCard personId={customer.id} />}
      </div>
    </div>
  );
}

function CustomerCard({ personId }: { personId: string }) {
  const p = useOS((s) => s.people.find((x) => x.id === personId));
  const k = useOS((s) => s.kyc.find((x) => x.personId === personId));
  const aed = useOS((s) => s.wallets[personId] ?? 0);
  const fx = useOS((s) => s.fx[personId]);
  const holdings = useOS((s) => s.holdings.filter((h) => h.personId === personId && h.units > 0));
  const tokens = useOS((s) => s.tokens);
  const funds = useOS((s) => s.funds);
  const orders = useOS((s) => s.orders.filter((o) => o.personId === personId).slice(0, 4));
  return (
    <div className="hidden min-h-0 flex-col overflow-y-auto border-s border-[var(--border)] p-5 scrollbar-thin 2xl:flex">
      <div className="flex flex-col items-center text-center"><Avatar person={p} size={60} /><div className="mt-2 text-[16px] font-semibold">{p?.name}</div><div className="text-[12px] text-muted">{FLAG(k?.country ?? (p?.residency === "resident" ? "AE" : "GB"))} {p?.residency === "overseas" ? "Overseas" : "UAE resident"}</div>
        <div className="mt-2"><Badge tone={p?.kyc === "verified" ? "success" : "gold"}>{p?.kyc === "verified" ? "Verified" : k?.status === "info" ? "Waiting on customer" : k?.status === "draft" ? "Onboarding" : "In review"}</Badge></div></div>
      <div className="mt-5 text-[12px] font-semibold uppercase tracking-[0.06em] text-muted">Balances</div>
      <Pairs className="mt-2" rows={[["AED", aed.toLocaleString("en-US", { minimumFractionDigits: 2 })], ...Object.entries(fx ?? {}).filter(([, v]) => v).map(([c, v]) => [c, (v as number).toLocaleString("en-US", { minimumFractionDigits: 2 })] as [string, string])]} />
      <div className="mt-5 text-[12px] font-semibold uppercase tracking-[0.06em] text-muted">Holdings</div>
      <Pairs className="mt-2" rows={holdings.length ? holdings.map((h) => [tokens.find((t) => t.id === h.assetId)?.symbol ?? funds.find((f) => f.id === h.assetId)?.short ?? h.assetId, `${h.units.toLocaleString("en-US")} units`]) : [["None yet", ""]]} />
      <div className="mt-5 text-[12px] font-semibold uppercase tracking-[0.06em] text-muted">Recent orders</div>
      <Pairs className="mt-2" rows={orders.length ? orders.map((o) => [`${o.kind} ${tokens.find((t) => t.id === o.assetId)?.symbol ?? funds.find((f) => f.id === o.assetId)?.short ?? ""}`, o.status]) : [["None yet", ""]]} />
    </div>
  );
}
