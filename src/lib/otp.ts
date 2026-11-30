import * as React from "react";

/* Email sign-in codes. A deployed code service sends real email; otherwise the code is delivered to this device. */

declare global {
  interface Window { AMLAK_OTP_URL?: string; AMLAK_TEAM_FALLBACK_URL?: string }
}

export type Mode = "app" | "team";
export type SendResult = { ok: boolean; msg: string; delivery?: "email" | "device"; code?: string };

/** Who may enter the Amlak team console when the team list is checked here. */
export const TEAM_DOMAINS = ["@amlakfinance.com", "@daoproptech.com"];
export const isTeamEmail = (e: string) => TEAM_DOMAINS.some((d) => e.toLowerCase().endsWith(d));
const validEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);

function endpoint(mode: Mode) {
  const own = window.AMLAK_OTP_URL;
  if (own) return { url: own, kind: "own" as const };
  if (mode === "team" && window.AMLAK_TEAM_FALLBACK_URL) return { url: window.AMLAK_TEAM_FALLBACK_URL, kind: "dataroom" as const };
  return null;
}

async function call(url: string, q: Record<string, string>) {
  const r = await fetch(`${url}?${new URLSearchParams(q)}`, { method: "GET", redirect: "follow" });
  return r.json() as Promise<{ ok: boolean; msg: string; email?: string; exp?: number }>;
}

const KEY = "amlak-otp";
const digest = async (s: string) => {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return Array.from(new Uint8Array(b)).map((x) => x.toString(16).padStart(2, "0")).join("");
};

export async function sendCode(email: string, mode: Mode, name = ""): Promise<SendResult> {
  email = email.trim().toLowerCase();
  if (!validEmail(email)) return { ok: false, msg: "Enter a valid email address." };
  if (mode === "team" && !isTeamEmail(email)) return { ok: false, msg: "This email is not on the Amlak team list." };
  const ep = endpoint(mode);
  if (ep) {
    try {
      const r = await call(ep.url, ep.kind === "own" ? { action: "send", mode, email, name } : { action: "send", email, name: name || email.split("@")[0] });
      return { ok: r.ok, msg: r.msg, delivery: "email" };
    } catch {
      return { ok: false, msg: "We could not reach the code service. Check your connection and try again." };
    }
  }
  const code = String(Math.floor(100000 + crypto.getRandomValues(new Uint32Array(1))[0] % 900000));
  sessionStorage.setItem(KEY, JSON.stringify({ email, mode, h: await digest(`${email}|${code}`), exp: Date.now() + 10 * 60000, n: 0 }));
  return { ok: true, msg: `We sent a six-digit code to ${email}.`, delivery: "device", code };
}

export async function verifyCode(email: string, mode: Mode, code: string): Promise<{ ok: boolean; msg: string }> {
  email = email.trim().toLowerCase();
  code = code.replace(/\D/g, "");
  const ep = endpoint(mode);
  if (ep) {
    try {
      const r = await call(ep.url, ep.kind === "own" ? { action: "verify", mode, email, code } : { action: "verify", email, code });
      return { ok: r.ok, msg: r.ok ? "Verified" : r.msg };
    } catch {
      return { ok: false, msg: "We could not reach the code service. Try again." };
    }
  }
  const raw = sessionStorage.getItem(KEY);
  if (!raw) return { ok: false, msg: "The code has expired. Request a new one." };
  const rec = JSON.parse(raw) as { email: string; mode: Mode; h: string; exp: number; n: number };
  if (rec.email !== email || rec.mode !== mode || Date.now() > rec.exp) return { ok: false, msg: "The code has expired. Request a new one." };
  if (rec.n >= 5) return { ok: false, msg: "Too many attempts. Request a new code." };
  if ((await digest(`${email}|${code}`)) !== rec.h) {
    sessionStorage.setItem(KEY, JSON.stringify({ ...rec, n: rec.n + 1 }));
    return { ok: false, msg: "That code is not right. Check the email and try again." };
  }
  sessionStorage.removeItem(KEY);
  return { ok: true, msg: "Verified" };
}

/* Sessions: the app stays signed in for 30 days, the team console for 8 hours. */
export type AuthSession = { email: string; personId?: string; name?: string; exp: number };
const SKEY = (m: Mode) => `amlak-auth.${m}`;
export function readSession(mode: Mode): AuthSession | null {
  try {
    const s = JSON.parse(localStorage.getItem(SKEY(mode)) ?? "null") as AuthSession | null;
    return s && s.exp > Date.now() ? s : null;
  } catch { return null; }
}
export function writeSession(mode: Mode, s: Omit<AuthSession, "exp">) {
  const v = { ...s, exp: Date.now() + (mode === "team" ? 8 : 720) * 3600 * 1000 };
  localStorage.setItem(SKEY(mode), JSON.stringify(v));
  window.dispatchEvent(new Event("amlak-auth"));
  return v;
}
export function clearSession(mode: Mode) {
  localStorage.removeItem(SKEY(mode));
  window.dispatchEvent(new Event("amlak-auth"));
}
export function useAuth(mode: Mode) {
  const [s, setS] = React.useState(() => readSession(mode));
  React.useEffect(() => {
    const f = () => setS(readSession(mode));
    window.addEventListener("amlak-auth", f);
    window.addEventListener("storage", f);
    return () => { window.removeEventListener("amlak-auth", f); window.removeEventListener("storage", f); };
  }, [mode]);
  return s;
}
