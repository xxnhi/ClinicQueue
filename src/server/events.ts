import "server-only";
import { EventEmitter } from "node:events";

/**
 * Báo cho các kết nối SSE biết hàng đợi vừa thay đổi.
 * Chạy trong một tiến trình Node. Khi chạy nhiều máy chủ, thay bằng Postgres LISTEN/NOTIFY hoặc Redis.
 */
const g = globalThis as unknown as { queueBus?: EventEmitter };
export const queueBus = g.queueBus ?? new EventEmitter();
queueBus.setMaxListeners(0);
g.queueBus = queueBus;

export function notifyQueueChanged() {
  queueBus.emit("changed");
}
