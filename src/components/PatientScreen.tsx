"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { MAX_TICKET_NUMBER, type PatientView } from "@/domain/queue";
import { useLang } from "@/lib/i18n";
import { hm, mmss, p3, useLiveJson, useServerNow } from "@/lib/live";
import type { PublicSnapshot, TicketView } from "@/server/queue-service";
import { Header } from "./Header";
import { QrArt, Rings, SpeakerIcon, StatusIcon } from "./Decor";
import { ClinicInfo, ClinicNow } from "./ClinicSections";

const COLOR: Record<PatientView, string> = {
  WAIT: "var(--cyan)",
  SOON: "var(--soon)",
  TURN: "var(--now)",
  CALLED: "var(--now)",
  SERVING: "var(--ok)",
  DONE: "var(--mute)",
  SKIPPED: "var(--mute)",
  CANCELLED: "var(--mute)",
  EXPIRED: "var(--mute)",
};

const ENDED: readonly PatientView[] = ["DONE", "SKIPPED", "CANCELLED", "EXPIRED"];
const MAX_DIGITS = String(MAX_TICKET_NUMBER).length;

/** Link của phiếu luôn kèm ngày, vì số thứ tự bắt đầu lại mỗi ngày. Mã QR in trên phiếu dùng link này. */
export const ticketHref = (number: number, serviceDate: string) => `/so/${number}?ngay=${serviceDate}`;

export function PatientScreen({ number, date }: { number?: number; date?: string }) {
  const { t } = useLang();
  const snap = useLiveJson<PublicSnapshot>("/api/queue");
  const ticket = useLiveJson<TicketView>(
    number ? `/api/tickets/${number}${date ? `?date=${date}` : ""}` : null,
  );

  return (
    <>
      <Header paused={snap.data?.paused} offline={snap.offline} />
      <main className="wrap" style={{ overflowX: "clip" }}>
        <section className="stage" aria-live="polite">
          <div className="rail" aria-hidden="true">
            <span className="v">{t.railLbl}</span>
            <span className="n">
              <span>{snap.data?.currentNumber ? p3(snap.data.currentNumber) : "---"}</span>
              <span>/</span>
              <span>{snap.data ? p3(snap.data.lastNumber) : "---"}</span>
            </span>
            <span className="tick" />
          </div>
          {number ? (
            <TicketPanel number={number} hasDate={!!date} data={ticket.data} status={ticket.status} />
          ) : (
            <Lookup />
          )}
        </section>
      </main>
      <ClinicNow snap={snap.data} />
      <ClinicInfo />
    </>
  );
}

function Lookup() {
  const { t } = useLang();
  const router = useRouter();
  const [value, setValue] = useState("");
  const [err, setErr] = useState("");

  async function submit(e: FormEvent) {
    e.preventDefault();
    const v = value.trim();
    const n = Number(v);
    if (!/^\d+$/.test(v) || n < 1 || n > MAX_TICKET_NUMBER) return setErr(t.errEmpty);
    try {
      const res = await fetch(`/api/tickets/${n}`, { cache: "no-store" });
      if (res.status === 404 || res.status === 400) return setErr(t.errNotFound);
      if (!res.ok) return setErr(t.errServer);
      const view = (await res.json()) as TicketView;
      router.push(ticketHref(n, view.serviceDate));
    } catch {
      setErr(t.errNetwork);
    }
  }

  return (
    <>
      <div className="holo">
        <div className="card">
          <span className="lbl">{t.scan}</span>
          <QrArt />
        </div>
        <Rings />
      </div>
      <div className="copy">
        <h1>
          <span className="dot" />
          <span className="w">{t.findW}</span>
          <span className="a">{t.findA}</span>
        </h1>
        <div className="lead">
          <p>{t.findLead}</p>
        </div>
        <form className="find" onSubmit={submit} noValidate>
          <input
            value={value}
            onChange={(e) => setValue(e.target.value)}
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={MAX_DIGITS}
            autoComplete="off"
            placeholder="001"
            aria-label={t.numberLabel}
          />
          <button className="pill" type="submit">
            {t.see}
          </button>
        </form>
        <p className="err" role="alert">
          {err}
        </p>
      </div>
    </>
  );
}

function TicketPanel({
  number,
  hasDate,
  data,
  status,
}: {
  number: number;
  hasDate: boolean;
  data: TicketView | null;
  status: number | null;
}) {
  const { t, lang } = useLang();
  const router = useRouter();
  const now = useServerNow(data?.serverNow);
  const [speakNote, setSpeakNote] = useState("");

  // Link cũ không có ngày (/so/48): ghim ngày của phiếu vào địa chỉ, để lưu hay mở lại hôm sau vẫn đúng phiếu.
  useEffect(() => {
    if (!hasDate && data?.serviceDate) router.replace(ticketHref(number, data.serviceDate));
  }, [hasDate, data?.serviceDate, number, router]);

  const notFound = status === 404 || status === 400;
  const serverError = status !== null && status >= 500;
  const view = data?.view;
  const color = view ? COLOR[view] : "var(--line)";
  const left = data?.deadlineAt ? new Date(data.deadlineAt).getTime() - now : 0;
  // Hết hạn 5 phút: không hiện đồng hồ nữa, câu chữ chuyển sang "hãy đến quầy ngay"
  const leftText = left > 0 ? mmss(left) : "";
  // Giờ dự kiến đến lượt = bây giờ + T (BR-02). Không trừ thêm khoảng đệm nào ngoài quy tắc.
  const expectedAt = data ? hm(new Date(now + data.waitMinutes * 60_000)) : "";
  const [w, a] = view && data ? t.head[view](data.ahead, data.waitMinutes) : [t.loading, ""];
  const lead =
    view && data
      ? t.lead[view](data.ahead, data.waitMinutes, view === "CALLED" ? leftText : expectedAt)
      : notFound
        ? t.errNotFound
        : serverError
          ? t.errServer
          : "";
  const showPaused = !!data?.paused && (view === "WAIT" || view === "SOON" || view === "TURN");

  function speak() {
    setSpeakNote("");
    try {
      const synth = window.speechSynthesis;
      const voices = synth.getVoices();
      const voice = voices.find((v) => v.lang.toLowerCase().startsWith(lang));
      const u = new SpeechSynthesisUtterance(t.sayNo(p3(number)) + lead);
      u.lang = lang === "vi" ? "vi-VN" : "en-US";
      u.rate = 0.9;
      if (voice) u.voice = voice;
      else if (voices.length) setSpeakNote(t.noVoice);
      synth.cancel();
      synth.speak(u);
    } catch {
      setSpeakNote(t.voiceOff);
    }
  }

  return (
    <>
      <div className="holo">
        <div className="card">
          <span className="lbl">{t.yourNo}</span>
          <div className={`num${view && ENDED.includes(view) ? " dim" : ""}`}>
            {p3(number)}
          </div>
          {view && (
            <span className="badge" style={{ ["--sc" as string]: color }}>
              <StatusIcon view={view} />
              {t.badge[view]}
            </span>
          )}
        </div>
        <Rings />
      </div>
      <div className="copy">
        <h1>
          <span className="dot" />
          <span className="w">{notFound || serverError ? "—" : w}</span>
          <span className="a" style={view && view !== "WAIT" ? { color } : undefined}>
            {a}
          </span>
        </h1>
        <div className="lead">
          <p>{lead}</p>
        </div>
        {showPaused && (
          <p className="paused-note" role="status">
            {t.pausedNote}
          </p>
        )}
        {(view === "WAIT" || view === "SOON") && <p className="est">{t.est}</p>}
        <div className="acts">
          {view && (
            <button className="pill" type="button" onClick={speak}>
              <SpeakerIcon />
              {t.listen}
            </button>
          )}
          <button className="pill ghost" type="button" onClick={() => router.push("/")}>
            {t.other}
          </button>
        </div>
        {speakNote && <p className="speak-note">{speakNote}</p>}
      </div>
    </>
  );
}
