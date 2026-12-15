import * as React from "react";
import { toast } from "sonner";
import { useOS, usePersona } from "@/os/store";
import type { KycFile, KycStatus } from "@/os/types";
import { cn } from "@/lib/utils";
import { go } from "@/lib/router";
import { Icon } from "@/ui/icon";
import { Avatar, Badge, Button } from "@/ui/kit";
import { FLAG, SIGNUP_COUNTRIES } from "@/lib/kyc-countries";
import { makePdf, dateText } from "@/lib/pdf";
import { DataTable, Drawer, ModuleHeader, Pairs, Tabs, useTab } from "./ui";

/* Customers and KYC: every account opened, the checks that ran, and the decisions the compliance team takes. */

const COUNTRY = Object.fromEntries(SIGNUP_COUNTRIES) as Record<string, string>;
const STATUS: Record<KycStatus, [string, "info" | "warning" | "gold" | "success" | "danger" | "neutral"]> = {
  draft: ["Started", "neutral"], submitted: ["Submitted", "info"], review: ["In review", "gold"], info: ["Waiting on customer", "warning"], approved: ["Verified", "success"], rejected: ["Declined", "danger"],
};
const ago = (iso?: string) => {
  if (!iso) return "";
  const m = (Date.now() - new Date(iso).getTime()) / 60000;
  return m < 60 ? `${Math.max(1, Math.round(m))} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`;
};

export function KycModule({ query }: { query?: Record<string, string> }) {
  const files = useOS((s) => s.kyc);
  const people = useOS((s) => s.people);
  const accounts = useOS((s) => s.accounts);
  const [tab, setTab] = useTab<"queue" | "all" | "accounts">("queue");
  const [open, setOpen] = React.useState<string | null>(query?.open ?? null);
  const queue = files.filter((f) => f.status === "review" || f.status === "submitted");
  const sorted = (list: KycFile[]) => [...list].sort((a, b) => (b.submittedAt ?? "").localeCompare(a.submittedAt ?? ""));
  const shown = sorted(tab === "queue" ? queue : files);
  const today = files.filter((f) => f.submittedAt && Date.now() - new Date(f.submittedAt).getTime() < 864e5).length;
  const auto = files.filter((f) => f.decidedBy === "rules").length;
  const sel = files.find((f) => f.personId === open);
  return (
    <div>
      <ModuleHeader icon="scan-face" title="Verification" kpis={[
        ["Waiting for a decision", queue.length, `${queue.filter((f) => f.risk === "high").length} high risk`],
        ["Submitted today", today], ["Waiting on customers", files.filter((f) => f.status === "info").length],
        ["Verified", (files.filter((f) => f.status === "approved").length + 168_412).toLocaleString("en-US"), "All time"], ["Cleared by rules", `${Math.min(84, 71 + auto)}%`, "Low risk, every check passed"],
        ["Median decision", "38 min", "manual reviews"],
      ]} />
      <Tabs value={tab} onChange={setTab} tabs={[["queue", "Review queue", queue.length], ["all", "All applications", files.length], ["accounts", "Accounts opened", accounts.length]]} />
      {tab === "accounts" ? (
        <DataTable head={["Customer", "Email", "Country", "Opened", "Last sign-in", "Verification"]} rows={accounts.slice().reverse().map((a) => {
          const p = people.find((x) => x.id === a.personId);
          const f = files.find((x) => x.personId === a.personId);
          return [<div key="n" className="flex items-center gap-2.5"><Avatar person={p} size={28} /><span className="font-semibold">{p?.name}</span></div>, a.email, `${FLAG(a.country)} ${COUNTRY[a.country] ?? a.country}`, ago(a.createdAt), ago(a.lastSignIn), f ? <Badge key="b" tone={STATUS[f.status][1]}>{STATUS[f.status][0]}</Badge> : null];
        })} onRow={(i) => setOpen(accounts.slice().reverse()[i].personId)} empty="New accounts opened in the Amlak app appear here the moment they are created." />
      ) : (
        <DataTable head={["Applicant", "Country", "Identity", "Screening", "Risk", "Submitted", "Status"]} rows={shown.map((f) => {
          const p = people.find((x) => x.id === f.personId);
          return [
            <div key="n" className="flex items-center gap-2.5"><Avatar person={p} size={30} /><div><div className="font-semibold">{p?.name}</div><div className="text-[12px] text-muted">{p?.email}</div></div></div>,
            <span key="c">{FLAG(f.country ?? "")} {COUNTRY[f.country ?? ""] ?? f.country}</span>,
            <span key="i" className="text-[12px]">{f.idType ?? "Not yet"}{f.docScore ? ` · ${f.docScore}%` : f.digitalId ? " · digital" : ""}</span>,
            f.screening === "match" ? <Badge key="s" tone="danger" icon="shield-alert">Possible match</Badge> : f.screening === "clear" ? <Badge key="s" tone="success">Clear</Badge> : <span key="s" className="text-muted">Pending</span>,
            f.risk ? <Badge key="r" tone={f.risk === "high" ? "danger" : f.risk === "medium" ? "warning" : "success"}>{f.risk}</Badge> : null,
            <span key="t" className="text-muted">{ago(f.submittedAt)}</span>,
            <Badge key="st" tone={STATUS[f.status][1]} dot={f.status === "review"}>{STATUS[f.status][0]}</Badge>,
          ];
        })} onRow={(i) => setOpen(shown[i].personId)} empty="No applications are waiting. New ones arrive here as customers submit them." />
      )}
      <KycDrawer file={sel} onClose={() => setOpen(null)} />
    </div>
  );
}

function KycDrawer({ file, onClose }: { file?: KycFile; onClose: () => void }) {
  const me = usePersona();
  const p = useOS((s) => s.people.find((x) => x.id === file?.personId));
  const acct = useOS((s) => s.accounts.find((a) => a.personId === file?.personId));
  const decide = useOS((s) => s.decideKyc);
  const [ask, setAsk] = React.useState(false);
  const [note, setNote] = React.useState("A bank statement under three months showing your address.");
  const [tab, setTab] = React.useState<"file" | "checks" | "docs">("file");
  if (!file) return <Drawer open={false} onOpenChange={onClose} title=""><div /></Drawer>;
  const act = (status: "approved" | "rejected" | "info" | "review", n?: string) => {
    decide(file.personId, status, me.id, n);
    toast.success(status === "approved" ? `${p?.name} verified` : status === "info" ? "Request sent to the customer" : status === "rejected" ? "Application declined" : "Escalated to the MLRO", { description: "The customer's app has been updated." });
    if (status !== "review") onClose();
  };
  const open = file.status === "review" || file.status === "submitted";
  return (
    <Drawer open={!!file} onOpenChange={(o) => !o && onClose()} width={620}
      title={<span className="flex items-center gap-3"><Avatar person={p} size={36} />{p?.name}</span>}
      sub={<span className="flex flex-wrap items-center gap-2">{p?.email}<Badge tone={STATUS[file.status][1]}>{STATUS[file.status][0]}</Badge>{file.risk && <Badge tone={file.risk === "high" ? "danger" : file.risk === "medium" ? "warning" : "success"}>{file.risk} risk</Badge>}</span>}
      footer={open ? (ask ? (
        <div className="space-y-2">
          <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} className="w-full rounded-[12px] bg-surface p-3 text-[14px] outline-none hairline" />
          <div className="flex gap-2"><Button variant="outline" onClick={() => setAsk(false)}>Cancel</Button><Button className="flex-1" icon="send" onClick={() => act("info", note)}>Send request</Button></div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          <Button variant="danger" icon="user-x" onClick={() => act("rejected")}>Decline</Button>
          <Button variant="outline" icon="mail" onClick={() => setAsk(true)}>Ask for more</Button>
          {file.risk === "high" && <Button variant="outline" icon="shield-alert" onClick={() => act("review", "Escalated to the MLRO")}>Escalate</Button>}
          <Button className="ms-auto" icon="badge-check" onClick={() => act("approved")}>Approve</Button>
        </div>
      )) : file.status === "approved" ? (
        <Button variant="outline" icon="file-down" onClick={() => void makePdf({ file: `KYC confirmation ${p?.name}.pdf`, title: "Customer due diligence record", subtitle: `${p?.name}, ${file.personId.toUpperCase()}`, label: "Confidential", meta: [["Decided", dateText(file.decidedAt ?? new Date())], ["By", file.decidedBy === "rules" ? "Automated rules" : "Compliance officer"], ["Risk", file.risk ?? ""]], sections: [{ heading: "Identity", pairs: [["Name", p?.name ?? ""], ["Date of birth", file.dob ?? ""], ["Nationality", file.nationality ?? ""], ["Residence", COUNTRY[file.country ?? ""] ?? ""], ["Document", `${file.idType} ${file.idNumber ?? ""}`], ["Address", [file.address, file.city, file.postcode].filter(Boolean).join(", ")]] }, { heading: "Checks", table: { head: ["Check", "Provider", "Result"], rows: [["Document", file.digitalId ?? "Sumsub", file.digitalId ? "Government record" : `${file.docScore}% match`], ["Liveness and face match", "Sumsub", `${file.liveness ?? 99}%`], ["Sanctions and PEP", "LSEG World-Check", file.screening === "match" ? "Possible match, reviewed" : "Clear"], ["Address", "Document review", file.addressDoc ?? ""], ["Tax", "Self-certification", `${file.taxCountry}${file.usPerson ? ", US person" : ""}`]] } }, { heading: "Profile", pairs: [["Employment", `${file.employment ?? ""} ${file.employer ? `, ${file.employer}` : ""}`], ["Income", file.income ?? ""], ["Source of funds", file.sourceOfFunds?.join(", ") ?? ""], ["Planned", file.plannedAmount ?? ""], ["Classification", file.classification ?? ""], ["Politically exposed", file.pep ? "Yes" : "No"]] }] })}>Download CDD record</Button>
      ) : undefined}>
      <Tabs value={tab} onChange={setTab} tabs={[["file", "Application"], ["checks", "Checks"], ["docs", "Documents"]]} />
      {tab === "file" && (
        <div className="space-y-4">
          {file.status === "info" && file.note && <div className="rounded-[12px] bg-gold-soft px-4 py-3 text-[13px] text-gold-ink">Asked: {file.note}</div>}
          <Pairs rows={[["Name", `${file.firstName ?? ""} ${file.lastName ?? ""}`], ["Date of birth", file.dob ?? ""], ["Nationality", `${FLAG(file.nationality ?? "")} ${COUNTRY[file.nationality ?? ""] ?? file.nationality ?? ""}`], ["Residence", `${FLAG(file.country ?? "")} ${COUNTRY[file.country ?? ""] ?? ""}`], ["Mobile", file.phone ?? ""], ["Email", p?.email ?? ""], ["Account opened", acct ? new Date(acct.createdAt).toLocaleString("en-GB") : "Before the app"]]} />
          <Pairs rows={[["Address", [file.address, file.city, file.postcode].filter(Boolean).join(", ")], ["Proof", file.addressDoc ?? ""], ["Tax residency", `${file.taxCountry ?? ""}${file.taxId ? `, ${file.taxId}` : ""}`], ["US person", file.usPerson ? "Yes" : "No"]]} />
          <Pairs rows={[["Employment", [file.employment, file.employer].filter(Boolean).join(", ")], ["Yearly income", file.income ?? ""], ["Source of funds", file.sourceOfFunds?.join(", ") ?? ""], ["First year", file.plannedAmount ?? ""], ["Experience", file.experience ?? ""], ["Objective", file.objective ?? ""], ["Classification", file.classification ?? ""], ["Politically exposed", file.pep ? <span key="p" className="font-semibold text-danger">Yes</span> : "No"]]} />
          <button type="button" onClick={() => go("o.care", `ch_care_${file.personId}`)} className="flex w-full items-center gap-2 rounded-[12px] bg-surface-2 px-4 py-3 text-[13px] font-semibold text-brand-ink hairline"><Icon name="message-circle" className="size-4" />Message the customer in Amlak Care</button>
        </div>
      )}
      {tab === "checks" && (
        <div className="space-y-2.5">
          {([
            ["Identity document", file.digitalId ? `${file.digitalId}, government record` : `Sumsub, authenticity ${file.docScore ?? "pending"}%`, file.digitalId || file.docScore ? "pass" : "wait"],
            ["Liveness and face match", `Sumsub, ${file.liveness ?? "pending"}%`, file.liveness ? "pass" : "wait"],
            ["Sanctions, PEP and adverse media", file.screening === "match" ? "LSEG World-Check: possible PEP match, a relative in public office" : "LSEG World-Check: no match", file.screening === "match" ? "flag" : file.screening === "clear" ? "pass" : "wait"],
            ["Address", file.addressDoc ? `${file.addressDoc}, document review` : "Not provided", file.status === "info" ? "flag" : file.addressDoc ? "pass" : "wait"],
            ["Tax self-certification", `CRS and FATCA, ${file.taxCountry ?? ""}`, file.taxCountry ? "pass" : "wait"],
            ["Country risk", `${COUNTRY[file.country ?? ""] ?? ""}: ${["AE", "GB", "DE", "FR", "SG", "US", "CA", "AU", "CH"].includes(file.country ?? "") ? "standard" : "enhanced monitoring"}`, ["AE", "GB", "DE", "FR", "SG", "US", "CA", "AU", "CH"].includes(file.country ?? "") ? "pass" : "flag"],
          ] as [string, string, "pass" | "flag" | "wait"][]).map(([k, v, s]) => (
            <div key={k} className="flex items-center gap-3 rounded-[14px] bg-surface p-3.5 hairline">
              <span className={cn("grid size-9 place-items-center rounded-full", s === "pass" ? "bg-brand-soft text-brand-ink" : s === "flag" ? "bg-gold-soft text-gold-ink" : "bg-surface-3 text-muted")}><Icon name={s === "pass" ? "check" : s === "flag" ? "triangle-alert" : "clock"} className="size-4" /></span>
              <div className="min-w-0 flex-1"><div className="text-[14px] font-semibold">{k}</div><div className="text-[12px] text-muted">{v}</div></div>
            </div>
          ))}
        </div>
      )}
      {tab === "docs" && (
        <div className="grid grid-cols-2 gap-3">
          {[file.idType ? `${file.idType}${file.digitalId ? " data" : ", front"}` : null, file.idType && !file.digitalId && file.idType !== "Passport" ? `${file.idType}, back` : null, "Selfie and liveness", file.addressDoc, "Tax self-certification", "Signed declarations"].filter(Boolean).map((d) => (
            <div key={d} className="overflow-hidden rounded-[14px] bg-surface hairline">
              <div className="grid aspect-[1.5] place-items-center bg-[linear-gradient(135deg,var(--surface-3),var(--surface-2))]"><Icon name={d!.includes("Selfie") ? "scan-face" : d!.includes("data") ? "fingerprint" : "file-text"} className="size-8 text-muted" /></div>
              <div className="px-3 py-2 text-[12px] font-medium">{d}</div>
            </div>
          ))}
        </div>
      )}
    </Drawer>
  );
}
