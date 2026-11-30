import * as React from "react";

/*
 * Signals that should not be stored: who is typing and who has a view open.
 * They travel between tabs on a BroadcastChannel and between components in the same tab through listeners.
 */
type Signal = { type: "typing" | "presence"; chatId?: string; by: string; at: number };

const local = new Set<(s: Signal) => void>();
const channel = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel("amlak-live") : null;
channel?.addEventListener("message", (e) => local.forEach((f) => f(e.data as Signal)));
const emit = (s: Signal) => { channel?.postMessage(s); local.forEach((f) => f(s)); };

const seen = new Map<string, number>();
local.add((s) => { if (s.type === "presence") seen.set(s.by, s.at); });

export const pingTyping = (chatId: string, by: string) => emit({ type: "typing", chatId, by, at: Date.now() });
/** Clear the typing dots at once, when the message they announced arrives. */
export const stopTyping = (chatId: string, by: string) => emit({ type: "typing", chatId, by, at: 0 });

/** Who else is typing in a conversation right now. */
export function useTyping(chatId: string | undefined, me: string) {
  const [who, setWho] = React.useState<Record<string, number>>({});
  React.useEffect(() => {
    const f = (s: Signal) => {
      if (s.type !== "typing" || s.chatId !== chatId || s.by === me) return;
      setWho((w) => { if (!s.at) { const n = { ...w }; delete n[s.by]; return n; } return { ...w, [s.by]: s.at }; });
    };
    local.add(f);
    const t = setInterval(() => setWho((w) => Object.fromEntries(Object.entries(w).filter(([, at]) => Date.now() - at < 3500))), 1000);
    return () => { local.delete(f); clearInterval(t); };
  }, [chatId, me]);
  return Object.keys(who);
}

/** Announce that a person has this view open, so replies come from them and not from the automatic reply. */
export function usePresence(personId: string | undefined) {
  React.useEffect(() => {
    if (!personId) return;
    const send = () => emit({ type: "presence", by: personId, at: Date.now() });
    send();
    const t = setInterval(send, 2000);
    return () => clearInterval(t);
  }, [personId]);
}
export const isPresent = (personId: string) => Date.now() - (seen.get(personId) ?? 0) < 5000;
