import { importTemplate } from "@vigente/backend/server/import";

export function GET() {
  return new Response(importTemplate(), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": 'attachment; filename="modelo-de-contratos.csv"',
      "cache-control": "no-store",
    },
  });
}
