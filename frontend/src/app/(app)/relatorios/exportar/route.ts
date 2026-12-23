import { exportContracts } from "@vigente/backend/server/reports";
import { requireActor } from "@/lib/session";

export async function GET() {
  const actor = await requireActor();
  return new Response(await exportContracts(actor), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": 'attachment; filename="contratos.csv"',
      "cache-control": "private, no-store",
    },
  });
}
