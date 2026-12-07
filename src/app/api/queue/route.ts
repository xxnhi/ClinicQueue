import { getPublicSnapshot } from "@/server/queue-service";

export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json(await getPublicSnapshot());
}
