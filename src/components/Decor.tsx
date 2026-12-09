export function Lines() {
  return (
    <div className="lines" aria-hidden="true">
      <i style={{ left: "18%" }} />
      <i style={{ left: "50%" }} />
      <i style={{ left: "79%" }} />
    </div>
  );
}

export function Rings() {
  return (
    <svg className="rings" viewBox="0 0 600 200" aria-hidden="true" fill="none">
      <ellipse className="r1" cx="300" cy="80" rx="150" ry="36" />
      <ellipse className="r2" cx="300" cy="96" rx="230" ry="58" />
      <ellipse className="r3" cx="300" cy="112" rx="290" ry="80" />
      <ellipse cx="300" cy="84" rx="120" ry="20" fill="#000" fillOpacity=".35" stroke="none" />
    </svg>
  );
}

export function QrArt() {
  return (
    <svg className="qr-art" viewBox="0 0 64 64" aria-hidden="true">
      <path
        fill="currentColor"
        d="M4 4h22v22H4zM10 10v10h10V10zM38 4h22v22H38zm6 6v10h10V10zM4 38h22v22H4zm6 6v10h10V44zM38 38h8v8h-8zm14 0h8v8h-8zM45 46h7v7h-7zm-7 7h7v7h-7zm14 0h8v7h-8z"
      />
    </svg>
  );
}

const ICONS = {
  WAIT: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  SOON: <><path d="M12 3 22 20H2z" /><path d="M12 10v4M12 17h.01" /></>,
  TURN: <><path d="M5 21V4h10l4 4v13M3 21h18" /><path d="M13 13h.01" /></>,
  CALLED: <><path d="M5 21V4h10l4 4v13M3 21h18" /><path d="M13 13h.01" /></>,
  SERVING: <path d="M12 21s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.5-7 10-7 10z" />,
  DONE: <><circle cx="12" cy="12" r="9" /><path d="m8 12 3 3 5-6" /></>,
  SKIPPED: <><circle cx="12" cy="12" r="9" /><path d="m9 9 6 6M15 9l-6 6" /></>,
  CANCELLED: <><circle cx="12" cy="12" r="9" /><path d="M6 18 18 6" /></>,
  EXPIRED: <><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 10h16M8 3v4M16 3v4M10 13l4 4M14 13l-4 4" /></>,
} as const;

export function StatusIcon({ view }: { view: keyof typeof ICONS }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICONS[view]}
    </svg>
  );
}

export function SunIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  );
}

export function MoonIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
    </svg>
  );
}

export function SpeakerIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 9v6h4l5 4V5L8 9z" />
      <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" />
    </svg>
  );
}
