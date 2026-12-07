"use client";

import { useLang } from "@/lib/i18n";
import { p3 } from "@/lib/live";
import type { PublicSnapshot } from "@/server/queue-service";

export function ClinicNow({ snap }: { snap: PublicSnapshot | null }) {
  const { t } = useLang();
  return (
    <section className="wrap">
      <h2>{t.nowTitle}</h2>
      <div className="glassrow">
        <div className="glass">
          <span>{t.calling}</span>
          <b>{snap?.currentNumber ? p3(snap.currentNumber) : "—"}</b>
        </div>
        <div className="glass">
          <span>{t.waiting}</span>
          <b>{snap ? `${snap.waitingCount} ${t.people}` : "—"}</b>
        </div>
        <div className="glass">
          <span>{t.newWait}</span>
          <b>{snap ? `~${snap.newTicketWaitMinutes} ${t.min}` : "—"}</b>
        </div>
      </div>
    </section>
  );
}

export function ClinicInfo() {
  const { t } = useLang();
  return (
    <>
      <section className="wrap">
        <div className="info">
          <div><h3>{t.hoursT}</h3><p>{t.hours}</p></div>
          <div><h3>{t.bestT}</h3><p>{t.best}</p></div>
          <div className="em"><h3>{t.emerT}</h3><p>{t.emer}</p></div>
        </div>
      </section>
      <footer className="foot"><div className="wrap note">{t.foot}</div></footer>
    </>
  );
}
