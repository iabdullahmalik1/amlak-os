/* One way to reach anyone from the app: Message opens (or reuses) the chat, sends the opener and schedules the
   other side's answer; Call rings them through the live call layer, and if no device answers their Amlak assistant
   picks up. Organisations without a named person are reached through Amlak Care. */
import { useOS } from "@/os/store";
import { CARE_ID } from "@/os/chat";
import { go } from "@/lib/router";
import { startCall } from "@/lib/calls";
import { publish } from "@/lib/relay";
import { sound } from "@/lib/sound";
import { scheduleReply } from "./thread";

export function chatWith(me: string, to: string | undefined, title?: string) {
  const st = useOS.getState();
  const person = to ? st.people.find((p) => p.id === to) : undefined;
  if (person && person.id !== me) return st.openChat("agent", [me, person.id], title ?? person.name);
  return st.chats.find((c) => c.kind === "support" && c.members.includes(me)) ?? st.openChat("support", [me, CARE_ID], "Amlak Care");
}

export function messagePerson(me: string, to: string | undefined, opener?: string, opts: { title?: string; open?: boolean } = {}) {
  const chat = chatWith(me, to, opts.title);
  if (opener) {
    const m = useOS.getState().sendMessage(chat.id, me, opener);
    void publish({ t: "msg", m, chat });
    sound("send");
    scheduleReply(chat, me, opener, m);
  }
  if (opts.open !== false) go("c.chat", chat.id);
  return chat;
}

export function callPerson(me: string, to: string | undefined, video = false) {
  const chat = chatWith(me, to);
  const target = chat.members.find((m) => m !== me) ?? CARE_ID;
  void startCall(target, chat.id, video);
}
