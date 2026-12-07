import "server-only";
import { serviceDateOf } from "@/domain/queue";

export const CLINIC_TZ = process.env.CLINIC_TZ ?? "Asia/Ho_Chi_Minh";

export function today(now = new Date()): string {
  return serviceDateOf(now, CLINIC_TZ);
}
