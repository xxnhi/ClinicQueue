import { queueBus } from "@/server/events";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Server-Sent Events: báo "changed" mỗi khi hàng đợi thay đổi; client tự tải lại dữ liệu. */
export function GET(req: Request) {
  const enc = new TextEncoder();
  let cleanup = () => {};
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const send = (chunk: string) => {
        try {
          controller.enqueue(enc.encode(chunk));
        } catch {
          cleanup();
        }
      };
      const onChange = () => send("event: changed\ndata: {}\n\n");
      const ping = setInterval(() => send(": ping\n\n"), 25_000);
      queueBus.on("changed", onChange);
      cleanup = () => {
        clearInterval(ping);
        queueBus.off("changed", onChange);
      };
      req.signal.addEventListener("abort", () => {
        cleanup();
        try {
          controller.close();
        } catch {}
      });
      send("retry: 3000\n\n");
    },
    cancel() {
      cleanup();
    },
  });
  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
