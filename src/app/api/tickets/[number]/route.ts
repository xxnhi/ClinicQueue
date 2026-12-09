import { z } from "zod";
import { MAX_TICKET_NUMBER } from "@/domain/queue";
import { getTicketView } from "@/server/queue-service";

export const dynamic = "force-dynamic";

const Num = z.coerce.number().int().min(1).max(MAX_TICKET_NUMBER);
const Day = z.iso.date().optional();

/** GET /api/tickets/48?date=2026-12-07 — date lấy từ link QR; bỏ trống = hôm nay. */
export async function GET(req: Request, ctx: { params: Promise<{ number: string }> }) {
  const parsed = Num.safeParse((await ctx.params).number);
  const date = Day.safeParse(new URL(req.url).searchParams.get("date") ?? undefined);
  if (!parsed.success || !date.success) {
    return Response.json({ error: "INVALID_NUMBER" }, { status: 400 });
  }
  const view = await getTicketView(parsed.data, date.data);
  if (!view) return Response.json({ error: "NOT_FOUND" }, { status: 404 });
  return Response.json(view);
}
