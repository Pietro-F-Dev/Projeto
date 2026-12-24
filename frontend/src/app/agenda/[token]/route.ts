import { getCalendarFeed } from "@vigente/backend/server/calendar";
import { siteUrl } from "@/lib/site";

/** Aberto pelos aplicativos de agenda, sem login: o código do endereço é a chave. */
export async function GET(request: Request, { params }: RouteContext<"/agenda/[token]">) {
  const token = (await params.then((value) => value.token)).replace(/\.ics$/, "");
  const calendar = await getCalendarFeed(token, siteUrl(request));
  if (!calendar) return new Response("Este link não funciona mais.", { status: 404 });
  return new Response(calendar, {
    headers: {
      "content-type": "text/calendar; charset=utf-8",
      "cache-control": "private, no-store",
      "x-robots-tag": "noindex",
    },
  });
}
