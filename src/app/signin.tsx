import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import { useOS, usePersona } from "@/os/store";
import { useT } from "@/lib/i18n";
import { go } from "@/lib/router";
import { cn } from "@/lib/utils";
import { Icon } from "@/ui/icon";
import { Photo, Avatar } from "@/ui/kit";
import { AmlakTile } from "@/brand/brand";
import { Btn, Steps } from "./ui";

type Stage = "welcome" | "uaepass" | "approve" | "consent" | "passport" | "selfie" | "secure" | "done";

/** First run: sign in with UAE Pass (residents) or passport and a selfie (overseas), then secure the app. */
export function SignIn() {
  const t = useT();
  const me = usePersona();
  const signIn = useOS((s) => s.signIn);
  const overseas = me.residency === "overseas";
  const [stage, setStage] = React.useState<Stage>("welcome");
  const order: Stage[] = overseas ? ["welcome", "passport", "selfie", "secure", "done"] : ["welcome", "uaepass", "approve", "consent", "secure", "done"];
  const at = order.indexOf(stage);
  const next = () => setStage(order[Math.min(order.length - 1, at + 1)]);
  React.useEffect(() => {
    if (stage === "approve") { const id = setTimeout(next, 2200); return () => clearTimeout(id); }
  }, [stage]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="relative h-full overflow-hidden bg-[#020c0b] text-white">
      <AnimatePresence mode="wait">
        <motion.div key={stage} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.32, ease: [0.2, 0, 0, 1] }} className="absolute inset-0 flex flex-col">
          {stage === "welcome" && (
            <>
              <Photo k="c1" className="absolute inset-0" w={900} />
              <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgb(2_12_11/0.2),rgb(2_12_11/0.15)_30%,rgb(2_12_11/0.92)_62%,#020c0b)]" />
              <div className="relative mt-auto px-6 pb-[34px]">
                <AmlakTile size={60} className="rounded-[16px] shadow-[0_16px_40px_-12px_rgb(223_196_43/0.7)]" />
                <h1 className="mt-6 text-[34px] font-bold leading-[1.08] tracking-[-0.03em]">{t("Find it. Finance it. Own it.", "ابحث. موّل. تملّك.")}</h1>
                <p className="mt-3 text-[17px] leading-snug text-white/70">{t("Homes to buy and rent, home finance from UAE banks, and property you can own from AED 2,000.", "منازل للشراء والإيجار، وتمويل عقاري من البنوك، وتملّك العقار من ٢٬٠٠٠ درهم.")}</p>
                {overseas ? (
                  <Btn className="mt-7 w-full" variant="light" icon="scan-line" onClick={next}>{t("Sign up with your passport", "التسجيل بجواز السفر")}</Btn>
                ) : (
                  <Btn className="mt-7 w-full" variant="light" onClick={next}><img src={`${import.meta.env.BASE_URL}logos/x-uaepass.png`} alt="" className="size-6 object-contain" />{t("Continue with UAE Pass", "الدخول عبر الهوية الرقمية")}</Btn>
                )}
                <button type="button" className="mt-3 h-11 w-full text-[15px] font-medium text-white/70">{overseas ? t("I live in the UAE", "أقيم في الإمارات") : t("I live outside the UAE", "أقيم خارج الإمارات")}</button>
              </div>
            </>
          )}

          {stage === "uaepass" && <UaePassScreen onApprove={next} />}
          {stage === "approve" && (
            <div className="grid flex-1 place-items-center bg-white text-[#111]">
              <div className="flex flex-col items-center">
                <div className="relative grid size-24 place-items-center">
                  <span className="absolute inset-0 animate-spin rounded-full border-[3px] border-[#e8e8e8] border-t-[#00804d]" />
                  <img src={`${import.meta.env.BASE_URL}logos/x-uaepass.png`} alt="" className="size-12 object-contain" />
                </div>
                <div className="mt-5 text-[17px] font-semibold">{t("Verifying", "جارٍ التحقق")}</div>
                <div className="mt-1 text-[14px] text-[#666]">{t("Returning to Amlak", "العودة إلى أملاك")}</div>
              </div>
            </div>
          )}
          {stage === "consent" && (
            <Panel step={at} total={order.length - 1} title={t("Share your UAE Pass details with Amlak", "مشاركة بيانات الهوية الرقمية مع أملاك")}>
              <div className="flex items-center gap-3 rounded-[18px] bg-white/[0.06] p-4">
                <Avatar person={me} size={52} />
                <div className="min-w-0">
                  <div className="truncate text-[17px] font-semibold">{me.name}</div>
                  <div className="text-[14px] text-white/60">784-1992-•••••••-3</div>
                </div>
                <span className="ms-auto inline-flex h-6 items-center gap-1 rounded-full bg-[#1fa463]/20 px-2 text-[12px] font-semibold text-[#7be3ad]"><Icon name="badge-check" className="size-3.5" />{t("Verified", "موثّق")}</span>
              </div>
              <div className="mt-4 divide-y divide-white/[0.07] overflow-hidden rounded-[18px] bg-white/[0.06]">
                {[["user-round", t("Full name", "الاسم الكامل")], ["id-card", t("Emirates ID", "الهوية الإماراتية")], ["flag", t("Nationality", "الجنسية")], ["smartphone", t("Mobile", "الهاتف")], ["mail", t("Email", "البريد الإلكتروني")]].map(([i, l]) => (
                  <div key={l} className="flex items-center gap-3 px-4 py-3 text-[16px]"><Icon name={i} className="size-5 text-white/55" />{l}<Icon name="check" className="ms-auto size-5 text-[#7be3ad]" /></div>
                ))}
              </div>
              <Btn className="mt-auto w-full" onClick={next}>{t("Allow", "سماح")}</Btn>
            </Panel>
          )}
          {stage === "passport" && <PassportScan step={at} total={order.length - 1} onDone={next} />}
          {stage === "selfie" && <Selfie step={at} total={order.length - 1} onDone={next} />}
          {stage === "secure" && (
            <Panel step={at} total={order.length - 1} title={t("Use Face ID to open Amlak", "استخدم بصمة الوجه لفتح أملاك")}>
              <div className="grid flex-1 place-items-center">
                <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="relative grid size-40 place-items-center">
                  {[0, 1, 2, 3].map((k) => <span key={k} className="absolute size-12 border-[#1fa463]" style={{ [k < 2 ? "top" : "bottom"]: 0, [k % 2 ? "right" : "left"]: 0, borderTopWidth: k < 2 ? 4 : 0, borderBottomWidth: k >= 2 ? 4 : 0, borderLeftWidth: k % 2 ? 0 : 4, borderRightWidth: k % 2 ? 4 : 0, borderRadius: 18 } as React.CSSProperties} />)}
                  <Icon name="scan-face" className="size-20 text-white/80" strokeWidth={1.3} />
                </motion.div>
              </div>
              <Btn className="w-full" onClick={next}>{t("Turn on Face ID", "تفعيل بصمة الوجه")}</Btn>
              <button type="button" onClick={next} className="mt-2 h-11 w-full text-[15px] text-white/60">{t("Not now", "ليس الآن")}</button>
            </Panel>
          )}
          {stage === "done" && (
            <div className="flex flex-1 flex-col items-center px-6 pb-[34px] text-center" style={{ paddingTop: "calc(var(--status-h) + 120px)" }}>
              <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 240, damping: 16 }}>
                <AmlakTile size={88} className="rounded-[22px] shadow-[0_24px_60px_-16px_rgb(223_196_43/0.75)]" />
              </motion.div>
              <h1 className="mt-7 text-[30px] font-bold tracking-[-0.025em]">{t(`Welcome, ${me.name.split(" ")[0]}`, `أهلاً ${me.name.split(" ")[0]}`)}</h1>
              <p className="mt-2 text-[16px] text-white/65">{overseas ? t("Your passport and selfie are verified.", "تم التحقق من جوازك وصورتك.") : t("Signed in with UAE Pass.", "تم الدخول عبر الهوية الرقمية.")}</p>
              <Btn className="mt-auto w-full" onClick={() => { signIn(me.id); go("c.home"); }}>{t("Start", "ابدأ")}</Btn>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function Panel({ step, total, title, children }: { step: number; total: number; title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col px-6 pb-[34px]" style={{ paddingTop: "calc(var(--status-h) + 16px)" }}>
      <Steps at={step - 1} total={total - 1} className="[&_span]:bg-white/10" />
      <h1 className="mt-7 text-[28px] font-bold leading-tight tracking-[-0.025em]">{title}</h1>
      <div className="mt-6 flex flex-1 flex-col">{children}</div>
    </div>
  );
}

/** The UAE Pass app asking to approve a sign-in from Amlak. */
function UaePassScreen({ onApprove }: { onApprove: () => void }) {
  const t = useT();
  const [pressing, setPressing] = React.useState(false);
  return (
    <div className="flex flex-1 flex-col bg-white px-6 pb-[34px] text-[#111]" style={{ paddingTop: "calc(var(--status-h) + 24px)" }}>
      <div className="flex items-center gap-2.5">
        <img src={`${import.meta.env.BASE_URL}logos/x-uaepass.png`} alt="" className="size-9 object-contain" />
        <span className="text-[19px] font-bold tracking-[-0.01em]">UAE PASS</span>
      </div>
      <div className="mt-10 rounded-[20px] border border-[#eee] p-5 shadow-[0_10px_30px_-18px_rgb(0_0_0/0.35)]">
        <div className="flex items-center gap-3">
          <AmlakTile size={44} className="rounded-[11px]" />
          <div>
            <div className="text-[17px] font-semibold">Amlak</div>
            <div className="text-[14px] text-[#666]">{t("wants you to sign in", "يطلب تسجيل الدخول")}</div>
          </div>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3 text-[13px]">
          <div><div className="text-[#888]">{t("Request", "الطلب")}</div><div className="mt-0.5 font-semibold">{t("Sign in", "تسجيل الدخول")}</div></div>
          <div><div className="text-[#888]">{t("Time", "الوقت")}</div><div className="mt-0.5 font-semibold tabular">09:41</div></div>
        </div>
      </div>
      <div className="mt-auto flex flex-col items-center">
        <button type="button" onPointerDown={() => setPressing(true)} onPointerUp={() => { setPressing(false); onApprove(); }} onClick={() => !pressing && onApprove()} className={cn("relative grid size-[84px] place-items-center rounded-full bg-[#00804d] text-white shadow-[0_18px_40px_-14px_#00804d] transition-transform", pressing && "scale-95")}>
          <span className="absolute inset-0 animate-ping rounded-full bg-[#00804d]/25" />
          <Icon name="fingerprint" className="relative size-10" />
        </button>
        <div className="mt-3 text-[15px] font-semibold">{t("Touch to approve", "المس للموافقة")}</div>
        <button type="button" className="mt-4 h-10 text-[15px] text-[#888]">{t("Decline", "رفض")}</button>
      </div>
    </div>
  );
}

function PassportScan({ step, total, onDone }: { step: number; total: number; onDone: () => void }) {
  const t = useT();
  const [read, setRead] = React.useState(false);
  React.useEffect(() => { const id = setTimeout(() => setRead(true), 2600); return () => clearTimeout(id); }, []);
  return (
    <Panel step={step} total={total} title={t("Scan your passport photo page", "امسح صفحة الصورة في جوازك")}>
      <div className="relative aspect-[1.42] overflow-hidden rounded-[18px] bg-[linear-gradient(135deg,#1b2d3d,#0f1a24)] p-4 ring-1 ring-white/10">
        <div className="flex gap-3">
          <div className="h-[92px] w-[70px] rounded-[6px] bg-white/15" />
          <div className="flex-1 space-y-2 pt-1">{[80, 60, 70, 45].map((w, i) => <motion.div key={i} initial={{ opacity: 0.2 }} animate={{ opacity: read ? 1 : 0.2 }} transition={{ delay: i * 0.15 }} className="h-2.5 rounded bg-white/30" style={{ width: `${w}%` }} />)}</div>
        </div>
        <div className="absolute inset-x-4 bottom-4 font-mono text-[10px] leading-4 tracking-[0.12em] text-white/50">P&lt;GBRWHITFIELD&lt;&lt;JAMES&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;<br />5348271904GBR8204117M3103129&lt;&lt;&lt;&lt;&lt;04</div>
        {!read && <span className="absolute inset-x-0 h-0.5 bg-[#1fa463] shadow-[0_0_16px_4px_rgb(31_164_99/0.6)] [animation:scan_2.2s_ease-in-out_infinite]" />}
        {read && <span className="absolute inset-0 grid place-items-center bg-black/30"><Icon name="circle-check" className="size-14 text-[#7be3ad]" /></span>}
      </div>
      <div className="mt-4 text-[15px] text-white/65">{read ? t("Read from the chip: James Whitfield, British, expires 2031", "تمت القراءة: جيمس ويتفيلد، بريطاني، ينتهي ٢٠٣١") : t("Hold the page inside the frame", "ضع الصفحة داخل الإطار")}</div>
      <Btn className="mt-auto w-full" disabled={!read} onClick={onDone}>{t("Continue", "متابعة")}</Btn>
    </Panel>
  );
}

function Selfie({ step, total, onDone }: { step: number; total: number; onDone: () => void }) {
  const t = useT();
  const me = usePersona();
  const [p, setP] = React.useState(0);
  React.useEffect(() => { const id = setInterval(() => setP((v) => Math.min(1, v + 0.05)), 90); return () => clearInterval(id); }, []);
  const c = 2 * Math.PI * 118;
  return (
    <Panel step={step} total={total} title={t("Take a selfie", "التقط صورة ذاتية")}>
      <div className="relative mx-auto grid size-[250px] place-items-center">
        <svg width="250" height="250" className="absolute inset-0 -rotate-90"><circle cx="125" cy="125" r="118" fill="none" stroke="rgb(255 255 255 / 0.1)" strokeWidth="5" /><circle cx="125" cy="125" r="118" fill="none" stroke="#1fa463" strokeWidth="5" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - p)} style={{ transition: "stroke-dashoffset 90ms linear" }} /></svg>
        <div className="size-[226px] overflow-hidden rounded-full"><Avatar person={me} size={226} className="!rounded-full grayscale-[30%]" /></div>
      </div>
      <div className="mt-5 text-center text-[16px] text-white/70">{p < 1 ? t("Move slowly closer", "اقترب ببطء") : t("Face matched to your passport", "تمت مطابقة الوجه مع الجواز")}</div>
      <Btn className="mt-auto w-full" disabled={p < 1} onClick={onDone}>{t("Continue", "متابعة")}</Btn>
    </Panel>
  );
}
