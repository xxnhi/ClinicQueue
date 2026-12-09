/**
 * Quy tắc nghiệp vụ thuần (không phụ thuộc DB) — dễ unit test.
 * BR-01..BR-05 của Clinic Queue Waiting App (MVP).
 */

export const AVG_EXAM_MINUTES = 5; // BR-02: thời gian khám trung bình, một bác sĩ
export const RESPONSE_WINDOW_MS = 5 * 60_000; // BR-04: 5 phút chờ bệnh nhân có mặt
/** Số thứ tự lớn nhất trong một ngày. Dùng chung cho cấp số, API và ô nhập số. */
export const MAX_TICKET_NUMBER = 9999;

export type Status = "WAITING" | "CALLED" | "SERVING" | "DONE" | "SKIPPED" | "CANCELLED";

/** Lượt còn hiệu lực — được tính vào N (số người phía trước). */
export const ACTIVE: readonly Status[] = ["WAITING", "CALLED", "SERVING"];

/** Các bước chuyển trạng thái hợp lệ. */
export const TRANSITIONS: Record<Status, readonly Status[]> = {
  WAITING: ["CALLED", "CANCELLED"],
  CALLED: ["SERVING", "SKIPPED"],
  SERVING: ["DONE"],
  DONE: [],
  SKIPPED: [],
  CANCELLED: [],
};

export function canTransition(from: Status, to: Status): boolean {
  return TRANSITIONS[from].includes(to);
}

/** BR-02: T = N × 5 */
export function estimateWaitMinutes(ahead: number): number {
  return Math.max(0, ahead) * AVG_EXAM_MINUTES;
}

export interface TicketLike {
  number: number;
  status: Status;
}

/** N: số lượt còn hiệu lực có số thứ tự nhỏ hơn. */
export function countAhead(tickets: readonly TicketLike[], number: number): number {
  return tickets.filter((t) => t.number < number && ACTIVE.includes(t.status)).length;
}

/** US-14: số nhỏ nhất đang chờ, chỉ khi không có ai đang được gọi/khám và hàng đợi không tạm dừng. */
export type CallNextResult =
  | { ok: true; number: number }
  | { ok: false; reason: "PAUSED" | "BUSY" | "EMPTY" };

export function pickNext(tickets: readonly TicketLike[], paused: boolean): CallNextResult {
  if (paused) return { ok: false, reason: "PAUSED" };
  if (tickets.some((t) => t.status === "CALLED" || t.status === "SERVING")) {
    return { ok: false, reason: "BUSY" };
  }
  const next = tickets
    .filter((t) => t.status === "WAITING")
    .reduce<number | null>((min, t) => (min === null || t.number < min ? t.number : min), null);
  return next === null ? { ok: false, reason: "EMPTY" } : { ok: true, number: next };
}

/** US-16 AC-03/04: chỉ được bỏ qua khi đã hết 5 phút. */
export function canSkip(status: Status, deadlineAt: Date | null, now: Date): boolean {
  return status === "CALLED" && deadlineAt !== null && now.getTime() >= deadlineAt.getTime();
}

/** Trạng thái hiển thị cho bệnh nhân. */
export type PatientView =
  | "WAIT"
  | "SOON"
  | "TURN"
  | "CALLED"
  | "SERVING"
  | "DONE"
  | "SKIPPED"
  | "CANCELLED"
  | "EXPIRED";

/**
 * @param isPastDay lượt thuộc một ngày đã qua (vd. mở lại mã QR cũ). Lượt chưa xong của ngày cũ
 *                  không còn hiệu lực, nên hiện "Hết hạn" thay vì số người phía trước.
 */
export function patientView(status: Status, ahead: number, isPastDay = false): PatientView {
  if (isPastDay && ACTIVE.includes(status)) return "EXPIRED";
  if (status !== "WAITING") return status;
  if (ahead === 0) return "TURN";
  return ahead <= 2 ? "SOON" : "WAIT";
}

/** Ngày hoạt động (YYYY-MM-DD) theo múi giờ phòng khám. */
export function serviceDateOf(now: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}
