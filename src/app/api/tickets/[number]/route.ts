import { z } from "zod";
import { getTicketView } from "@/server/queue-service";

export const dynamic = "force-dynamic";

const Num = z.coerce.number().int().min(1).max(999);

export async function GET(_req: Request, ctx: { params: Promise<{ number: string }> }) {
  const parsed = Num.safeParse((await ctx.params).number);
  if (!parsed.success) return Response.json({ error: "INVALID_NUMBER" }, { status: 400 });
  const view = await getTicketView(parsed.data);
  if (!view) return Response.json({ error: "NOT_FOUND" }, { status: 404 });
  return Response.json(view);
}
