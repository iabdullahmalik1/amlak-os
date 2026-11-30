import { useOS, useRole } from "@/os/store";
import { canOpen } from "@/os/roles";
import { go } from "@/lib/router";
import { cn } from "@/lib/utils";
import { Icon } from "./icon";
import { OrgLogo } from "./kit";
import { BUSINESS_META } from "./domain";
import type { Business } from "@/os/types";

const BIZ: { b: Business; to: string }[] = [
  { b: "portal", to: "o.portal" },
  { b: "financing", to: "o.financing" },
  { b: "tokenization", to: "o.tokenization" },
  { b: "investment", to: "o.investment" },
  { b: "liquidity", to: "o.liquidity" },
];

const SHORT: Record<string, string> = { portal: "Portal", financing: "Finance", tokenization: "Tokens", investment: "Funds", liquidity: "Resale" };

const CORE = [
  { icon: "fingerprint", label: "Identity and consent" },
  { icon: "route", label: "Journeys" },
  { icon: "scale", label: "Rules" },
  { icon: "book-open", label: "Ledger" },
  { icon: "file-text", label: "Documents" },
  { icon: "plug", label: "Connectors" },
];

const EDGE = ["dld", "vara", "cbuae", "uaepass", "ei", "dib", "adib", "ctrlalt", "zand", "apex", "aecb", "dewa"];

function Beams({ n, reverse }: { n: number; reverse?: boolean }) {
  return (
    <svg className="block h-7 w-full text-brand" viewBox="0 0 600 28" preserveAspectRatio="none" aria-hidden>
      {Array.from({ length: n }, (_, i) => {
        const x = ((i + 0.5) / n) * 600;
        return (
          <g key={i}>
            <line x1={x} y1="0" x2={x} y2="28" stroke="currentColor" strokeOpacity="0.14" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
            <line x1={x} y1="0" x2={x} y2="28" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 9" vectorEffect="non-scaling-stroke" style={{ animation: `dash ${1.4 + (i % 3) * 0.35}s linear infinite`, animationDirection: reverse ? "reverse" : "normal" }} />
          </g>
        );
      })}
    </svg>
  );
}

export function OsMap() {
  const orgs = useOS((s) => s.orgs);
  const connectors = useOS((s) => s.connectors);
  const live = connectors.filter((c) => c.status === "live").length;
  const role = useRole();
  return (
    <div className="@container px-4 pb-5 pt-1 md:px-5">
      <div className="grid grid-cols-5 gap-1.5 @md:gap-2">
        {BIZ.map(({ b, to }) => {
          const m = BUSINESS_META[b];
          return (
            <button key={b} type="button" disabled={!canOpen(role, to)} onClick={() => go(to)} className="group disabled:cursor-default flex flex-col items-center gap-1.5 rounded-[14px] bg-surface-2 px-1 py-3 text-center hairline transition-colors enabled:hover:bg-brand-soft">
              <span className="grid size-9 place-items-center rounded-[11px] bg-brand text-white shadow-1 transition-transform group-hover:-translate-y-0.5"><Icon name={m.icon} className="size-[18px]" /></span>
              <span className="w-full truncate text-[11px] font-semibold leading-tight @md:text-[12px]"><span className="@md:hidden">{SHORT[b]}</span><span className="hidden @md:inline">{m.label}</span></span>
            </button>
          );
        })}
      </div>
      <Beams n={5} reverse />
      <div className="relative overflow-hidden rounded-[18px] bg-[var(--amlak-deep)] p-4 text-white">
        <div className="pointer-events-none absolute -right-10 -top-16 size-48 rounded-full bg-[var(--amlak-gold)] opacity-[0.12] blur-2xl" />
        <div className="pointer-events-none absolute -bottom-20 left-10 size-56 rounded-full bg-[var(--amlak-green)] opacity-40 blur-3xl" />
        <div className="relative flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5"><img src={`${import.meta.env.BASE_URL}brand/amlak-tile.png`} alt="" className="size-7 rounded-[6px]" /><span className="text-[15px] font-semibold tracking-[-0.01em]">Amlak OS</span></div>
          <span className="inline-flex items-center gap-1.5 text-[11.5px] text-white/70"><span className="relative flex size-2"><span className="absolute inset-0 animate-[ping-soft_1.8s_ease-out_infinite] rounded-full bg-[var(--amlak-gold)]" /><span className="relative size-2 rounded-full bg-[var(--amlak-gold)]" /></span>{live} of {connectors.length} connections live</span>
        </div>
        <div className="relative mt-3 grid grid-cols-2 gap-1.5 @md:grid-cols-3 @4xl:grid-cols-6">
          {CORE.map((c) => (
            <div key={c.label} className="flex items-center gap-2 rounded-[11px] bg-white/[0.07] px-2.5 py-2 ring-1 ring-white/10">
              <Icon name={c.icon} className="size-4 shrink-0 text-[var(--amlak-gold)]" />
              <span className="truncate text-[12px] font-medium">{c.label}</span>
            </div>
          ))}
        </div>
      </div>
      <Beams n={6} />
      <div className={cn("grid grid-cols-4 gap-2 @md:grid-cols-6 @4xl:grid-cols-12")}>
        {EDGE.map((id) => {
          const o = orgs.find((x) => x.id === id);
          return o ? (
            <div key={id} title={o.name} className="flex flex-col items-center gap-1">
              <OrgLogo org={o} size={34} />
              <span className="w-full truncate text-center text-[10.5px] text-muted">{o.short ?? o.name}</span>
            </div>
          ) : null;
        })}
      </div>
    </div>
  );
}
