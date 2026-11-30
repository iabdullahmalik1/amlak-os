import * as React from "react";
import { useOS, type Lang } from "@/os/store";

/**
 * Two languages, written side by side where the text is used: t("Home", "الرئيسية").
 * Arabic falls back to English when a string has no translation yet.
 */
export function useLang(): Lang {
  return useOS((s) => s.lang);
}

export function useT() {
  const lang = useLang();
  return React.useCallback((en: string, ar?: string) => (lang === "ar" && ar ? ar : en), [lang]);
}

export const isRtl = (l: Lang) => l === "ar";

/** Keeps <html dir> and <html lang> in step with the chosen language. */
export function useDocumentLang() {
  const lang = useLang();
  React.useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = isRtl(lang) ? "rtl" : "ltr";
  }, [lang]);
}

const nf = (lang: Lang, opts: Intl.NumberFormatOptions) => new Intl.NumberFormat(lang === "ar" ? "en-AE" : "en-AE", opts);

/** Amounts in dirhams. Arabic screens use the dirham sign and Western digits, as UAE banks do. */
export function money(n: number, lang: Lang = "en", o: { compact?: boolean; decimals?: boolean; sign?: boolean } = {}) {
  const abs = Math.abs(n);
  const body = o.compact && abs >= 10000
    ? nf(lang, { notation: "compact", maximumFractionDigits: abs >= 1e6 ? 2 : 1 }).format(abs)
    : nf(lang, { minimumFractionDigits: o.decimals ? 2 : 0, maximumFractionDigits: o.decimals ? 2 : 0 }).format(abs);
  const s = n < 0 ? "-" : o.sign && n > 0 ? "+" : "";
  return lang === "ar" ? `${s}${body} د.إ` : `${s}AED ${body}`;
}

export function useMoney() {
  const lang = useLang();
  return React.useCallback((n: number, o?: { compact?: boolean; decimals?: boolean; sign?: boolean }) => money(n, lang, o), [lang]);
}

const AR_MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
const EN_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function useDate() {
  const lang = useLang();
  return React.useCallback((iso: string | Date, withTime = false) => {
    const d = typeof iso === "string" ? new Date(iso) : iso;
    const m = (lang === "ar" ? AR_MONTHS : EN_MONTHS)[d.getMonth()];
    const base = `${d.getDate()} ${m}${d.getFullYear() !== 2026 ? ` ${d.getFullYear()}` : ""}`;
    if (!withTime) return base;
    const t = d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
    return `${base}, ${t}`;
  }, [lang]);
}

/** Relative time, short. */
export function useAgo() {
  const lang = useLang();
  return React.useCallback((iso: string) => {
    const s = (Date.now() - new Date(iso).getTime()) / 1000;
    const ar = lang === "ar";
    if (s < 60) return ar ? "الآن" : "now";
    if (s < 3600) return ar ? `قبل ${Math.round(s / 60)} د` : `${Math.round(s / 60)}m`;
    if (s < 86400) return ar ? `قبل ${Math.round(s / 3600)} س` : `${Math.round(s / 3600)}h`;
    if (s < 86400 * 7) return ar ? `قبل ${Math.round(s / 86400)} ي` : `${Math.round(s / 86400)}d`;
    const d = new Date(iso);
    return `${d.getDate()} ${(ar ? AR_MONTHS : EN_MONTHS)[d.getMonth()]}`;
  }, [lang]);
}
