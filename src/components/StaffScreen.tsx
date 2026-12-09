"use client";

import Link from "next/link";
import { useState } from "react";
import type { Status } from "@/domain/queue";
import { useLang } from "@/lib/i18n";
import { hm, mmss, p3, useLiveJson, useServerNow } from "@/lib/live";
import type { StaffSnapshot } from "@/server/queue-service";
import { Header } from "./Header";
import { ticketHref } from "./PatientScreen";

const ST_COLOR: Record<Status, string> = {
  WAITING: "var(--cyan)",
  CALLED: "var(--soon)",
  SERVING: "var(--ok)",
  DONE: "var(--mute)",
  SKIPPED: "var(--now)",
  CANCELLED: "var(--mute)",
};

type Body =
  | { action: "callNext" | "issue" }
  | { action: "present" | "finish" | "skip" | "cancel" | "reissue"; number: number }
  | { action: "pause"; paused: boolean };

type Msg = { kind: "ok" | "err"; text: string } | null;

export function StaffScreen() {
  const { t } = useLang();
  const S = t.staff;
  const { data, offline, reload } = useLiveJson<StaffSnapshot>("/api/staff/queue");
  const now = useServerNow(data?.serverNow);
  const [busy, setBusy] = useState(false);
  const [confirmSkip, setConfirmSkip] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);

  async function act(body: Body) {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/staff/actions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const r = (await res.json()) as { ok: boolean; error?: keyof typeof S.errors; number?: number };
      if (!r.ok) setMsg({ kind: "err", text: S.errors[r.error ?? "BAD_REQUEST"] });
      else if (body.action === "issue" || body.action === "reissue")
        setMsg({ kind: "ok", text: S.issued(p3(r.number ?? 0)) });
      setConfirmSkip(false);
    } catch {
      setMsg({ kind: "err", text: S.errors.NETWORK });
    } finally {
      setBusy(false);
      await reload();
    }
  }

  const tickets = data?.tickets ?? [];
  const cur = tickets.find((x) => x.status === "CALLED" || x.status === "SERVING");
  const next = tickets.find((x) => x.status === "WAITING");
  const paused = data?.paused ?? false;
  const left = cur?.deadlineAt ? new Date(cur.deadlineAt).getTime() - now : 0;
  const over = cur?.status === "CALLED" && left <= 0;
  const callDisabled = busy || !data || paused || !!cur || !next;
  const callTip = paused ? t.paused : cur ? S.errors.BUSY : !next ? S.noWaiting : undefined;

  return (
    <>
      <Header paused={paused} offline={offline} />
      <main className="wrap">
        <section className="staff">
          <h1>{S.title}</h1>
          <p className="note sub">{S.sub}</p>

          <div className="cur" aria-live="polite">
            {!cur && (
              <>
                <div className="no">---</div>
                <div>
                  <div className="st">{S.noneCalled}</div>
                  <div className="note">{next ? S.nextNo(p3(next.number)) : S.noWaiting}</div>
                </div>
              </>
            )}
            {cur?.status === "SERVING" && (
              <>
                <div className="no">{p3(cur.number)}</div>
                <div>
                  <div className="st" style={{ color: "var(--ok)" }}>{S.status.SERVING}</div>
                  <div className="note">{S.servingNote}</div>
                </div>
                <div className="row">
                  <button className="pill" type="button" disabled={busy} onClick={() => act({ action: "finish", number: cur.number })}>
                    {S.finish}
                  </button>
                </div>
              </>
            )}
            {cur?.status === "CALLED" && (
              <>
                <div className="no">{p3(cur.number)}</div>
                <div>
                  <div className="st" style={{ color: "var(--soon)" }}>{S.status.CALLED}</div>
                  <div className={`timer${over ? " over" : ""}`}>{mmss(left)}</div>
                  <div className="note">{over ? S.timeUp : S.timeLeft}</div>
                </div>
                {over && (
                  <p className="alert" role="alert">
                    {S.alert(p3(cur.number))}
                  </p>
                )}
                <div className="row">
                  <button className="pill" type="button" disabled={busy} onClick={() => act({ action: "present", number: cur.number })}>
                    {S.present}
                  </button>
                  <button
                    className="pill ghost"
                    type="button"
                    disabled={busy || !over}
                    title={over ? undefined : S.skipLocked}
                    onClick={() => setConfirmSkip(true)}
                  >
                    {S.skip}
                  </button>
                </div>
                {confirmSkip && over && (
                  <div className="confirm">
                    <p>{S.confirm(p3(cur.number))}</p>
                    <button
                      className="pill small"
                      type="button"
                      autoFocus
                      disabled={busy}
                      onClick={() => act({ action: "skip", number: cur.number })}
                    >
                      {S.confirmYes}
                    </button>
                    <button className="pill ghost small" type="button" onClick={() => setConfirmSkip(false)}>
                      {S.no}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>

          <div className="row ctl">
            <button
              className="pill main"
              type="button"
              disabled={callDisabled}
              title={callTip}
              onClick={() => act({ action: "callNext" })}
            >
              {S.callNext}
            </button>
            <button className="pill ghost" type="button" disabled={busy} onClick={() => act({ action: "issue" })}>
              {S.issue}
            </button>
            <button
              className="pill ghost"
              type="button"
              disabled={busy || !data}
              onClick={() => act({ action: "pause", paused: !paused })}
            >
              {paused ? S.resume : S.pause}
            </button>
          </div>
          <p className={`msg${msg?.kind === "ok" ? " okmsg" : ""}`} role="status">
            {msg?.text ?? (data && !cur && !next ? S.noWaiting : "")}
          </p>

          <div className="cols">
            <div>
              <h2>{S.listT}</h2>
              <table className="tk">
                <thead>
                  <tr>
                    <th>{S.cNo}</th>
                    <th>{S.cSt}</th>
                    <th>{S.cAt}</th>
                    <th>{S.cAct}</th>
                  </tr>
                </thead>
                <tbody>
                  {tickets.map((x) => (
                    <tr key={x.number}>
                      <td className="n" data-l={S.cNo}>
                        <Link href={ticketHref(x.number, data?.serviceDate ?? "")} target="_blank" title={S.printLink}>
                          {p3(x.number)}
                        </Link>
                        {x.reissuedFrom && <span className="note"> {S.from(p3(x.reissuedFrom))}</span>}
                      </td>
                      <td data-l={S.cSt}>
                        <span className="tag" style={{ color: ST_COLOR[x.status] }}>
                          {S.status[x.status]}
                        </span>
                      </td>
                      <td data-l={S.cAt}>{hm(new Date(x.issuedAt))}</td>
                      <td data-l={S.cAct}>
                        {x.status === "WAITING" && (
                          <button
                            className="pill ghost small"
                            type="button"
                            disabled={busy}
                            onClick={() => act({ action: "cancel", number: x.number })}
                          >
                            {S.cancel}
                          </button>
                        )}
                        {x.status === "SKIPPED" &&
                          (x.reissuedTo ? (
                            <span className="note">{S.reissued(p3(x.reissuedTo))}</span>
                          ) : (
                            <button
                              className="pill ghost small"
                              type="button"
                              disabled={busy}
                              onClick={() => act({ action: "reissue", number: x.number })}
                            >
                              {S.reissue}
                            </button>
                          ))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div>
              <h2>{S.logT}</h2>
              <ul className="log">
                {(data?.events ?? []).map((e, i) => (
                  <li key={`${e.at}-${i}`}>
                    <time>{hm(new Date(e.at))}</time>
                    <span>{S.log[e.type](p3(e.number ?? 0), p3(e.relatedNumber ?? 0))}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
