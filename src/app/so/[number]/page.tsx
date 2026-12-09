import { notFound } from "next/navigation";
import { MAX_TICKET_NUMBER } from "@/domain/queue";
import { PatientScreen } from "@/components/PatientScreen";

/**
 * Trang mở từ mã QR trên phiếu: /so/48?ngay=2026-12-07
 * Số thứ tự bắt đầu lại mỗi ngày, nên link QR phải có ngày để không trỏ nhầm sang phiếu của hôm khác.
 */
export default async function TicketPage({
  params,
  searchParams,
}: {
  params: Promise<{ number: string }>;
  searchParams: Promise<{ ngay?: string | string[] }>;
}) {
  const n = Number((await params).number);
  if (!Number.isInteger(n) || n < 1 || n > MAX_TICKET_NUMBER) notFound();
  const ngay = (await searchParams).ngay;
  const date = typeof ngay === "string" && /^\d{4}-\d{2}-\d{2}$/.test(ngay) ? ngay : undefined;
  return <PatientScreen number={n} date={date} />;
}
