import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import {
  ACTIVE,
  MAX_TICKET_NUMBER,
  RESPONSE_WINDOW_MS,
  canSkip,
  countAhead,
  estimateWaitMinutes,
  patientView,
  pickNext,
  type Status,
} from "@/domain/queue";
import { prisma } from "./db";
import { today } from "./clock";
import { notifyQueueChanged } from "./events";

type Tx = Prisma.TransactionClient;

export type ActionError =
  | "PAUSED"
  | "BUSY"
  | "EMPTY"
  | "NOT_FOUND"
  | "INVALID_STATE"
  | "TOO_EARLY"
  | "ALREADY_REISSUED"
  | "FULL";

export type ActionResult = { ok: true; number?: number } | { ok: false; error: ActionError };

/**
 * Mọi thao tác ghi chạy trong một transaction có advisory lock theo ngày hoạt động,
 * nên hai lễ tân bấm cùng lúc sẽ được xử lý lần lượt (TC-09: không chuyển trạng thái hai lần).
 */
async function withQueueLock(fn: (tx: Tx, day: string, now: Date) => Promise<ActionResult>) {
  const day = today();
  const result = await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${"clinic-queue:" + day}))`;
    return fn(tx, day, new Date());
  });
  if (result.ok) notifyQueueChanged();
  return result;
}

async function isPaused(tx: Tx | typeof prisma, day: string) {
  const row = await tx.queueDay.findUnique({ where: { serviceDate: day } });
  return row?.paused ?? false;
}

const current = (tx: Tx, day: string) =>
  tx.ticket.findFirst({ where: { serviceDate: day, status: { in: ["CALLED", "SERVING"] } } });

// ===== Thao tác lễ tân =====

export function issueTicket(): Promise<ActionResult> {
  return withQueueLock(async (tx, day) => {
    const t = await createTicket(tx, day);
    if (!t) return { ok: false, error: "FULL" };
    await tx.ticketEvent.create({
      data: { serviceDate: day, type: "ISSUED", ticketId: t.id, number: t.number },
    });
    return { ok: true, number: t.number };
  });
}

async function createTicket(tx: Tx, day: string, reissuedFromId?: string) {
  const last = await tx.ticket.aggregate({ where: { serviceDate: day }, _max: { number: true } });
  const number = (last._max.number ?? 0) + 1; // số mới luôn ở cuối hàng
  if (number > MAX_TICKET_NUMBER) return null;
  return tx.ticket.create({ data: { serviceDate: day, number, reissuedFromId } });
}

export function callNext(): Promise<ActionResult> {
  return withQueueLock(async (tx, day, now) => {
    const tickets = await tx.ticket.findMany({
      where: { serviceDate: day, status: { in: [...ACTIVE] } },
      select: { number: true, status: true },
    });
    const pick = pickNext(tickets, await isPaused(tx, day));
    if (!pick.ok) return { ok: false, error: pick.reason };
    const t = await tx.ticket.update({
      where: { serviceDate_number: { serviceDate: day, number: pick.number } },
      data: {
        status: "CALLED",
        calledAt: now,
        deadlineAt: new Date(now.getTime() + RESPONSE_WINDOW_MS),
      },
    });
    await tx.ticketEvent.create({
      data: { serviceDate: day, type: "CALLED", ticketId: t.id, number: t.number, at: now },
    });
    return { ok: true, number: t.number };
  });
}

/**
 * Lễ tân phải gửi kèm số đang thấy trên màn hình. Nếu số đó không còn là lượt hiện tại
 * (vd. màn hình cũ, người khác đã bỏ qua và gọi số tiếp), thao tác bị từ chối.
 */
export function markPresent(number: number): Promise<ActionResult> {
  return withQueueLock(async (tx, day, now) => {
    const t = await current(tx, day);
    if (!t) return { ok: false, error: "NOT_FOUND" };
    if (t.number !== number || t.status !== "CALLED") return { ok: false, error: "INVALID_STATE" };
    await tx.ticket.update({ where: { id: t.id }, data: { status: "SERVING", servedAt: now } });
    await tx.ticketEvent.create({
      data: { serviceDate: day, type: "PRESENT", ticketId: t.id, number: t.number, at: now },
    });
    return { ok: true, number: t.number };
  });
}

export function finishCurrent(number: number): Promise<ActionResult> {
  return withQueueLock(async (tx, day, now) => {
    const t = await current(tx, day);
    if (!t) return { ok: false, error: "NOT_FOUND" };
    if (t.number !== number || t.status !== "SERVING") return { ok: false, error: "INVALID_STATE" };
    await tx.ticket.update({ where: { id: t.id }, data: { status: "DONE", finishedAt: now } });
    await tx.ticketEvent.create({
      data: { serviceDate: day, type: "FINISHED", ticketId: t.id, number: t.number, at: now },
    });
    return { ok: true, number: t.number };
  });
}

/** US-16: chỉ bỏ qua sau khi hết 5 phút và chỉ khi lễ tân xác nhận. Hệ thống không tự bỏ qua. */
export function skipCurrent(number: number): Promise<ActionResult> {
  return withQueueLock(async (tx, day, now) => {
    const t = await tx.ticket.findUnique({
      where: { serviceDate_number: { serviceDate: day, number } },
    });
    if (!t) return { ok: false, error: "NOT_FOUND" };
    if (t.status !== "CALLED") return { ok: false, error: "INVALID_STATE" };
    if (!canSkip(t.status, t.deadlineAt, now)) return { ok: false, error: "TOO_EARLY" };
    await tx.ticket.update({ where: { id: t.id }, data: { status: "SKIPPED" } });
    await tx.ticketEvent.create({
      data: { serviceDate: day, type: "SKIPPED", ticketId: t.id, number: t.number, at: now },
    });
    return { ok: true, number: t.number };
  });
}

export function cancelTicket(number: number): Promise<ActionResult> {
  return withQueueLock(async (tx, day, now) => {
    const t = await tx.ticket.findUnique({
      where: { serviceDate_number: { serviceDate: day, number } },
    });
    if (!t) return { ok: false, error: "NOT_FOUND" };
    if (t.status !== "WAITING") return { ok: false, error: "INVALID_STATE" };
    await tx.ticket.update({ where: { id: t.id }, data: { status: "CANCELLED" } });
    await tx.ticketEvent.create({
      data: { serviceDate: day, type: "CANCELLED", ticketId: t.id, number: t.number, at: now },
    });
    return { ok: true, number: t.number };
  });
}

/** BR-05 / US-17: lượt cũ giữ trạng thái Bị bỏ qua, cấp số mới ở cuối hàng. */
export function reissueSkipped(number: number): Promise<ActionResult> {
  return withQueueLock(async (tx, day, now) => {
    const old = await tx.ticket.findUnique({
      where: { serviceDate_number: { serviceDate: day, number } },
      include: { reissuedTo: true },
    });
    if (!old) return { ok: false, error: "NOT_FOUND" };
    if (old.status !== "SKIPPED") return { ok: false, error: "INVALID_STATE" };
    if (old.reissuedTo) return { ok: false, error: "ALREADY_REISSUED" };
    const t = await createTicket(tx, day, old.id);
    if (!t) return { ok: false, error: "FULL" };
    await tx.ticketEvent.create({
      data: {
        serviceDate: day,
        type: "REISSUED",
        ticketId: t.id,
        number: t.number,
        relatedNumber: old.number,
        at: now,
      },
    });
    return { ok: true, number: t.number };
  });
}

export function setPaused(paused: boolean): Promise<ActionResult> {
  return withQueueLock(async (tx, day, now) => {
    if ((await isPaused(tx, day)) === paused) return { ok: true };
    await tx.queueDay.upsert({
      where: { serviceDate: day },
      create: { serviceDate: day, paused },
      update: { paused },
    });
    await tx.ticketEvent.create({
      data: { serviceDate: day, type: paused ? "PAUSED" : "RESUMED", at: now },
    });
    return { ok: true };
  });
}

// ===== Đọc dữ liệu =====

/** Thông tin công khai: chỉ số thứ tự và số lượng, không có dữ liệu cá nhân. */
export async function getPublicSnapshot() {
  const day = today();
  const tickets = await prisma.ticket.findMany({
    where: { serviceDate: day },
    select: { number: true, status: true },
  });
  const cur = tickets.find((t) => t.status === "CALLED" || t.status === "SERVING");
  const active = tickets.filter((t) => ACTIVE.includes(t.status as Status)).length;
  return {
    serviceDate: day,
    paused: await isPaused(prisma, day),
    currentNumber: cur?.number ?? null,
    waitingCount: tickets.filter((t) => t.status === "WAITING").length,
    lastNumber: tickets.reduce((m, t) => Math.max(m, t.number), 0),
    newTicketWaitMinutes: estimateWaitMinutes(active),
    serverNow: new Date().toISOString(),
  };
}

/**
 * @param date ngày hoạt động của phiếu (YYYY-MM-DD, có trong link QR). Bỏ trống = hôm nay.
 * Số thứ tự bắt đầu lại mỗi ngày, nên phải tra theo cả ngày lẫn số.
 */
export async function getTicketView(number: number, date?: string) {
  const todayStr = today();
  const day = date ?? todayStr;
  const isPastDay = day < todayStr;
  const tickets = await prisma.ticket.findMany({
    where: { serviceDate: day },
    select: { number: true, status: true, deadlineAt: true },
  });
  const t = tickets.find((x) => x.number === number);
  if (!t) return null;
  const ahead =
    t.status === "WAITING" && !isPastDay
      ? countAhead(tickets as { number: number; status: Status }[], number)
      : 0;
  return {
    number: t.number,
    serviceDate: day,
    status: t.status,
    view: patientView(t.status as Status, ahead, isPastDay),
    paused: !isPastDay && (await isPaused(prisma, day)),
    ahead,
    waitMinutes: estimateWaitMinutes(ahead),
    deadlineAt: t.status === "CALLED" ? (t.deadlineAt?.toISOString() ?? null) : null,
    serverNow: new Date().toISOString(),
  };
}

export async function getStaffSnapshot() {
  const day = today();
  const [tickets, events, paused] = await Promise.all([
    prisma.ticket.findMany({
      where: { serviceDate: day },
      orderBy: { number: "asc" },
      include: { reissuedTo: { select: { number: true } }, reissuedFrom: { select: { number: true } } },
    }),
    prisma.ticketEvent.findMany({ where: { serviceDate: day }, orderBy: { at: "desc" }, take: 20 }),
    isPaused(prisma, day),
  ]);
  return {
    serviceDate: day,
    paused,
    serverNow: new Date().toISOString(),
    tickets: tickets.map((t) => ({
      number: t.number,
      status: t.status,
      issuedAt: t.issuedAt.toISOString(),
      deadlineAt: t.deadlineAt?.toISOString() ?? null,
      reissuedTo: t.reissuedTo?.number ?? null,
      reissuedFrom: t.reissuedFrom?.number ?? null,
    })),
    events: events.map((e) => ({
      type: e.type,
      number: e.number,
      relatedNumber: e.relatedNumber,
      at: e.at.toISOString(),
    })),
  };
}

export type PublicSnapshot = Awaited<ReturnType<typeof getPublicSnapshot>>;
export type TicketView = NonNullable<Awaited<ReturnType<typeof getTicketView>>>;
export type StaffSnapshot = Awaited<ReturnType<typeof getStaffSnapshot>>;
