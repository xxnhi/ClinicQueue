import { notFound } from "next/navigation";
import { PatientScreen } from "@/components/PatientScreen";

/** Trang mở từ mã QR trên phiếu: /so/48 */
export default async function TicketPage({ params }: { params: Promise<{ number: string }> }) {
  const n = Number((await params).number);
  if (!Number.isInteger(n) || n < 1 || n > 999) notFound();
  return <PatientScreen number={n} />;
}
