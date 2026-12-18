import { requireAdmin } from "@/lib/auth";
import { denied, ready } from "@/lib/http";
import { subscribeTrackerHits } from "@/features/trackers/events";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  await ready();
  const auth = await requireAdmin();
  if (!auth.user) {
    return denied(auth);
  }

  const encoder = new TextEncoder();
  let unsubscribe = () => {};
  let keepAlive: ReturnType<typeof setInterval> | undefined;

  const close = () => {
    if (keepAlive) {
      clearInterval(keepAlive);
      keepAlive = undefined;
    }
    unsubscribe();
    unsubscribe = () => {};
  };

  const stream = new ReadableStream({
    start(controller) {
      const send = (chunk: string) => {
        controller.enqueue(encoder.encode(chunk));
      };
      send("retry: 2000\n\n");
      unsubscribe = subscribeTrackerHits((hit) => {
        send(`data: ${JSON.stringify(hit)}\n\n`);
      });
      keepAlive = setInterval(() => {
        send(": ping\n\n");
      }, 15000);
      request.signal.addEventListener("abort", () => {
        close();
        try {
          controller.close();
        } catch {
          // The client already went away.
        }
      });
    },
    cancel() {
      close();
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
