"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export const p3 = (n: number) => String(n).padStart(3, "0");
const p2 = (n: number) => String(n).padStart(2, "0");
export const hm = (d: Date) => `${p2(d.getHours())}:${p2(d.getMinutes())}`;
export const mmss = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${p2(Math.floor(s / 60))}:${p2(s % 60)}`;
};

/**
 * Tải dữ liệu từ `url`, rồi tải lại mỗi khi máy chủ báo "changed" qua SSE.
 * Có thăm dò dự phòng mỗi 30 giây phòng khi SSE bị chặn.
 */
export function useLiveJson<T>(url: string | null) {
  const [data, setData] = useState<T | null>(null);
  const [status, setStatus] = useState<number | null>(null);
  const [offline, setOffline] = useState(false);
  const urlRef = useRef(url);
  urlRef.current = url;

  const reload = useCallback(async () => {
    const u = urlRef.current;
    if (!u) return;
    try {
      const res = await fetch(u, { cache: "no-store" });
      setStatus(res.status);
      setOffline(false);
      setData(res.ok ? ((await res.json()) as T) : null);
    } catch {
      setOffline(true);
    }
  }, []);

  useEffect(() => {
    if (!url) return;
    void reload();
    const es = new EventSource("/api/events");
    es.addEventListener("changed", () => void reload());
    es.onopen = () => void reload();
    const poll = setInterval(() => void reload(), 30_000);
    return () => {
      es.close();
      clearInterval(poll);
    };
  }, [url, reload]);

  return { data, status, offline, reload };
}

/** Đồng hồ theo giờ máy chủ: bù chênh lệch giữa máy chủ và điện thoại. */
export function useServerNow(serverNowIso: string | undefined) {
  const [offset, setOffset] = useState(0);
  const [, tick] = useState(0);
  useEffect(() => {
    if (serverNowIso) setOffset(new Date(serverNowIso).getTime() - Date.now());
  }, [serverNowIso]);
  useEffect(() => {
    const id = setInterval(() => tick((x) => x + 1), 1000);
    return () => clearInterval(id);
  }, []);
  return Date.now() + offset;
}
