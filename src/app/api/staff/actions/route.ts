import { z } from "zod";
import { MAX_TICKET_NUMBER } from "@/domain/queue";
import {
  callNext,
  cancelTicket,
  finishCurrent,
  issueTicket,
  markPresent,
  reissueSkipped,
  setPaused,
  skipCurrent,
} from "@/server/queue-service";

export const dynamic = "force-dynamic";

const Num = z.number().int().min(1).max(MAX_TICKET_NUMBER);
const Action = z.discriminatedUnion("action", [
  z.object({ action: z.literal("callNext") }),
  z.object({ action: z.literal("present"), number: Num }),
  z.object({ action: z.literal("finish"), number: Num }),
  z.object({ action: z.literal("skip"), number: Num }),
  z.object({ action: z.literal("cancel"), number: Num }),
  z.object({ action: z.literal("issue") }),
  z.object({ action: z.literal("reissue"), number: Num }),
  z.object({ action: z.literal("pause"), paused: z.boolean() }),
]);

// LƯU Ý: chưa có đăng nhập — phải bảo vệ các route /api/staff/* trước khi dùng thật.
export async function POST(req: Request) {
  const parsed = Action.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ ok: false, error: "BAD_REQUEST" }, { status: 400 });
  const a = parsed.data;
  const result = await (() => {
    switch (a.action) {
      case "callNext":
        return callNext();
      case "present":
        return markPresent(a.number);
      case "finish":
        return finishCurrent(a.number);
      case "skip":
        return skipCurrent(a.number);
      case "cancel":
        return cancelTicket(a.number);
      case "issue":
        return issueTicket();
      case "reissue":
        return reissueSkipped(a.number);
      case "pause":
        return setPaused(a.paused);
    }
  })();
  return Response.json(result, { status: result.ok ? 200 : 409 });
}
