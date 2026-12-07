/**
 * Dữ liệu mẫu cho hôm nay: 040–041 đã khám, 042 bị bỏ qua, 043 đang khám, 044–048 đang chờ.
 * Chạy: pnpm prisma db seed
 */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, type TicketStatus } from "../src/generated/prisma/client";

const tz = process.env.CLINIC_TZ ?? "Asia/Ho_Chi_Minh";
const day = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });

const min = (m: number) => new Date(Date.now() - m * 60_000);
const rows: [number, TicketStatus, number][] = [
  [40, "DONE", 70], [41, "DONE", 65], [42, "SKIPPED", 60], [43, "SERVING", 55],
  [44, "WAITING", 50], [45, "WAITING", 44], [46, "WAITING", 38], [47, "WAITING", 32], [48, "WAITING", 26],
];

await prisma.ticketEvent.deleteMany({ where: { serviceDate: day } });
await prisma.ticket.deleteMany({ where: { serviceDate: day } });
await prisma.queueDay.deleteMany({ where: { serviceDate: day } });
for (const [number, status, ago] of rows) {
  const t = await prisma.ticket.create({ data: { serviceDate: day, number, status, issuedAt: min(ago) } });
  await prisma.ticketEvent.create({ data: { serviceDate: day, type: "ISSUED", ticketId: t.id, number, at: min(ago) } });
}
console.log(`Đã tạo dữ liệu mẫu cho ngày ${day}`);
await prisma.$disconnect();
