"use client";

import Link from "next/link";
import { useLang } from "@/lib/i18n";
import { useTheme } from "@/lib/theme";
import { MoonIcon, SunIcon } from "@/components/Decor";

function isOpen(d: Date) {
  const day = d.getDay();
  const m = d.getHours() * 60 + d.getMinutes();
  const am = m >= 450 && m < 690;
  const pm = m >= 810 && m < 1020;
  return day !== 0 && (day === 6 ? am : am || pm);
}

export function Header({ paused, offline }: { paused?: boolean; offline?: boolean }) {
  const { lang, setLang, t } = useLang();
  const { theme, setTheme } = useTheme();
  const open = isOpen(new Date());
  const c = open ? "var(--ok)" : "var(--now)";
  return (
    <header className="top">
      <div className="wrap">
        <div className="bar">
          <Link href="/" className="logo">
            <b>AN BÌNH</b>
            <span>{t.clinicSub}</span>
          </Link>
          <div className="tools">
            <button
              type="button"
              role="switch"
              className="theme"
              aria-checked={theme === "light"}
              aria-label={t.themeLabel}
              title={t.themeLabel}
              onClick={() => setTheme(theme === "light" ? "dark" : "light")}
            >
              <span className="knob" />
              <MoonIcon className="moon" />
              <SunIcon className="sun" />
            </button>
            <div className="lang" role="group" aria-label="Ngôn ngữ / Language">
              {(["vi", "en"] as const).map((l) => (
                <button key={l} type="button" aria-pressed={lang === l} onClick={() => setLang(l)}>
                  {l.toUpperCase()}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="open">
          <span>
            <i style={{ background: c, color: c }} />
            {open ? t.open : t.closed}
          </span>
          {paused && <span className="paused">{t.paused}</span>}
          {offline && <span className="offline">{t.errNetwork}</span>}
        </div>
      </div>
    </header>
  );
}
