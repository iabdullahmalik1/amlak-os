import * as React from "react";
import { useOS, usePersona } from "@/os/store";
import { useT } from "@/lib/i18n";
import { go } from "@/lib/router";
import { cn } from "@/lib/utils";
import { Icon } from "@/ui/icon";
import { Avatar, OrgLogo } from "@/ui/kit";
import { usePresence } from "@/lib/live";
import { Composer, Thread, useInbox, useThread } from "@/chat/thread";
import { Screen } from "./ui";

const when = (iso: string) => {
  const d = new Date(iso);
  if (Date.now() - d.getTime() < 864e5 && d.getDate() === new Date().getDate()) return d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
};

export function Chats() {
  const t = useT();
  const me = usePersona();
  usePresence(me.id);
  const people = useOS((s) => s.people);
  const orgs = useOS((s) => s.orgs);
  const rows = useInbox(me.id);
  const [q, setQ] = React.useState("");
  const shown = rows.filter((r) => !q || `${r.chat.title} ${people.find((p) => p.id === r.chat.members.find((m) => m !== me.id))?.name}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <Screen title={t("Messages", "الرسائل")} backTo="c.profile" tabbar={false}>
      <div className="px-4 pb-3"><label className="flex h-10 items-center gap-2 rounded-[12px] bg-surface-3 px-3"><Icon name="search" className="size-4 text-muted" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("Search", "بحث")} className="min-w-0 flex-1 bg-transparent text-[16px] outline-none placeholder:text-subtle" /></label></div>
      <div className="mx-4 overflow-hidden rounded-[18px] bg-surface edge">
        {shown.map(({ chat, last, unread }, i) => {
          const other = people.find((p) => p.id === chat.members.find((m) => m !== me.id));
          const org = orgs.find((o) => o.id === other?.orgId);
          return (
            <button key={chat.id} type="button" onClick={() => go("c.chat", chat.id)} className={cn("flex w-full items-center gap-3 px-4 py-3 text-start active:bg-surface-2", i > 0 && "border-t border-[var(--border)]")}>
              <span className="relative">{chat.kind === "support" ? <span className="grid size-12 place-items-center rounded-full bg-brand text-white"><Icon name="headphones" className="size-6" /></span> : <Avatar person={other} size={48} />}{org && chat.kind !== "support" && <OrgLogo org={org} size={18} className="absolute -bottom-0.5 -end-0.5 ring-2 ring-surface" />}</span>
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline gap-2"><span className={cn("min-w-0 flex-1 truncate text-[16px]", unread ? "font-bold" : "font-semibold")}>{chat.kind === "support" ? "Amlak Care" : other?.name}</span><span className="shrink-0 text-[12px] text-subtle">{last && when(last.at)}</span></span>
                <span className="block truncate text-[13px] text-muted">{chat.kind === "support" ? other?.name : chat.title}</span>
                <span className="flex items-center gap-2"><span className={cn("min-w-0 flex-1 truncate text-[14px]", unread ? "text-foreground" : "text-subtle")}>{last?.from === me.id ? `${t("You", "أنت")}: ` : ""}{last?.kind === "file" ? `📎 ${last.file?.name}` : last?.text}</span>{unread > 0 && <span className="grid min-w-[20px] place-items-center rounded-full bg-brand px-1.5 text-[12px] font-bold leading-5 text-white">{unread}</span>}</span>
              </span>
            </button>
          );
        })}
        {!shown.length && <div className="px-4 py-10 text-center text-[15px] text-muted">{t("No conversations yet", "لا توجد محادثات")}</div>}
      </div>
    </Screen>
  );
}

export function ChatScreen({ param }: { param?: string }) {
  const me = usePersona();
  usePresence(me.id);
  const { chat } = useThread(param);
  const people = useOS((s) => s.people);
  const orgs = useOS((s) => s.orgs);
  const other = people.find((p) => p.id === chat?.members.find((m) => m !== me.id));
  const org = orgs.find((o) => o.id === other?.orgId);
  if (!chat) return <Screen title="" backTo="c.chats"><div /></Screen>;
  const support = chat.kind === "support";
  return (
    <div className="relative flex h-full flex-col bg-background">
      <div className="glass z-20 shrink-0 border-b border-[var(--border)]" style={{ paddingTop: "var(--status-h)" }}>
        <div className="flex h-14 items-center gap-2 px-2">
          <button type="button" onClick={() => go("c.chats")} className="grid size-9 place-items-center rounded-full text-brand-ink" aria-label="Back"><Icon name="chevron-left" className="size-6 rtl:rotate-180" /></button>
          {support ? <span className="grid size-9 place-items-center rounded-full bg-brand text-white"><Icon name="headphones" className="size-5" /></span> : <Avatar person={other} size={36} />}
          <div className="min-w-0 flex-1"><div className="truncate text-[16px] font-semibold">{support ? "Amlak Care" : other?.name}</div><div className="flex items-center gap-1.5 truncate text-[12px] text-muted"><span className="size-1.5 rounded-full bg-[#30d158]" />{support ? `${other?.name} · replies in minutes` : `${org?.name ?? ""} · ${chat.title}`}</div></div>
          {!support && <button type="button" className="grid size-9 place-items-center rounded-full text-brand-ink" aria-label="Call"><Icon name="phone" className="size-5" /></button>}
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-4 pt-2 scrollbar-none"><Thread chatId={chat.id} me={me.id} /></div>
      <div className="shrink-0 border-t border-[var(--border)] bg-background px-2 pb-[30px] pt-2">
        <Composer chat={chat} me={me.id} quick={support ? [["Deposit", "How long does a deposit take?"], ["Fees", "What fees do you charge?"], ["Verification", "Where is my verification?"]] : [["Viewing", "Can I view it this Saturday?"], ["Offer", "Would the owner consider an offer?"], ["Floor plan", "Could you send the floor plan?"]]} />
      </div>
    </div>
  );
}

/** Unread messages across the customer's conversations, for badges. */
export function useUnread(me: string) {
  return useInbox(me).reduce((a, r) => a + r.unread, 0);
}
