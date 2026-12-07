import { getStaffSnapshot } from "@/server/queue-service";

export const dynamic = "force-dynamic";

// LƯU Ý: chưa có đăng nhập — phải bảo vệ các route /api/staff/* trước khi dùng thật.
export async function GET() {
  return Response.json(await getStaffSnapshot());
}
