import { exportCalendar } from "@vigente/backend/server/calendar";
import { requireActor } from "@/lib/session";
import { siteUrl } from "@/lib/site";

export async function GET(request: Request) {
  const actor = await requireActor();
  return new Response(await exportCalendar(actor, siteUrl(request)), {
    headers: {
      "content-type": "text/calendar; charset=utf-8",
      "content-disposition": 'attachment; filename="vigente.ics"',
      "cache-control": "private, no-store",
    },
  });
}
