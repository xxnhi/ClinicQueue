"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import type { PatientView } from "@/domain/queue";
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
};

export function PatientScreen({ number }: { number?: number }) {
  const { t } = useLang();
  const snap = useLiveJson<PublicSnapshot>("/api/queue");
  const ticket = useLiveJson<TicketView>(number ? `/api/tickets/${number}` : null);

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
            <TicketPanel number={number} data={ticket.data} status={ticket.status} />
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
    if (!/^\d{1,3}$/.test(v) || Number(v) === 0) return setErr(t.errEmpty);
    try {
      const res = await fetch(`/api/tickets/${Number(v)}`, { cache: "no-store" });
      if (!res.ok) return setErr(t.errNotFound);
      router.push(`/so/${Number(v)}`);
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
            maxLength={3}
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
  data,
  status,
}: {
  number: number;
  data: TicketView | null;
  status: number | null;
}) {
  const { t, lang } = useLang();
  const router = useRouter();
  const now = useServerNow(data?.serverNow);
  const [speakNote, setSpeakNote] = useState("");

  const notFound = status === 404 || status === 400;
  const view = data?.view;
  const color = view ? COLOR[view] : "var(--line)";
  const left = data?.deadlineAt ? new Date(data.deadlineAt).getTime() - now : 0;
  const leftText = left > 0 ? mmss(left) : t.calledLate;
  const back = data ? hm(new Date(now + Math.max(0, data.waitMinutes - 10) * 60_000)) : "";
  const [w, a] = view && data ? t.head[view](data.ahead, data.waitMinutes) : [t.loading, ""];
  const lead =
    view && data
      ? t.lead[view](data.ahead, data.waitMinutes, view === "CALLED" ? leftText : back)
      : notFound
        ? t.errNotFound
        : "";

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
          <div className={`num${view && ["DONE", "SKIPPED", "CANCELLED"].includes(view) ? " dim" : ""}`}>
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
          <span className="w">{notFound ? "—" : w}</span>
          <span className="a" style={view && view !== "WAIT" ? { color } : undefined}>
            {a}
          </span>
        </h1>
        <div className="lead">
          <p>{lead}</p>
        </div>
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
