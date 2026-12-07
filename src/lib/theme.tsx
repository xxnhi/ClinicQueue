"use client";

import { useServerInsertedHTML } from "next/navigation";
import { createContext, useContext, useLayoutEffect, useRef, useSyncExternalStore, type ReactNode } from "react";

export type Theme = "dark" | "light";

const KEY = "pk-theme";

// Runs while the HTML is parsed, before first paint: saved choice, else the OS setting, else dark.
const BOOT = `(function(){try{var t=localStorage.getItem("${KEY}");if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: light)").matches?"light":"dark";document.documentElement.setAttribute("data-theme",t)}catch(e){}})()`;

const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
const read = (): Theme => (document.documentElement.dataset.theme === "light" ? "light" : "dark");

function apply(t: Theme) {
  document.documentElement.dataset.theme = t;
  listeners.forEach((fn) => fn());
}

const ThemeCtx = createContext<{ theme: Theme; setTheme: (t: Theme) => void }>({
  theme: "dark",
  setTheme: () => {},
});

export function ThemeProvider({ children }: { children: ReactNode }) {
  const inserted = useRef(false);
  useServerInsertedHTML(() => {
    if (inserted.current) return null;
    inserted.current = true;
    return <script dangerouslySetInnerHTML={{ __html: BOOT }} />;
  });

  // React's dev remount clears the attribute the boot script set; put it back before paint.
  useLayoutEffect(() => {
    let t: Theme | null = null;
    try {
      const saved = localStorage.getItem(KEY);
      if (saved === "light" || saved === "dark") t = saved;
    } catch {}
    apply(t ?? (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark"));
  }, []);

  const theme = useSyncExternalStore(subscribe, read, () => "dark" as Theme);
  const setTheme = (t: Theme) => {
    apply(t);
    try {
      localStorage.setItem(KEY, t);
    } catch {}
  };
  return <ThemeCtx.Provider value={{ theme, setTheme }}>{children}</ThemeCtx.Provider>;
}

export const useTheme = () => useContext(ThemeCtx);
