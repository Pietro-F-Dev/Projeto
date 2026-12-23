import type { OrderCard as Order } from "@bancada/backend/server/order-search";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { StatusBadge } from "./status-badge";

function age(days: number) {
  if (days === 0) return "Aberta hoje";
  return days === 1 ? "Aberta há 1 dia" : `Aberta há ${days} dias`;
}

export function OrderCard({ order, showStatus = false }: { order: Order; showStatus?: boolean }) {
  return (
    <Link
      href={`/ordens/${order.number}`}
      className={cn(
        "grid gap-1 rounded-lg border bg-card p-4 outline-none hover:border-primary focus-visible:ring-3 focus-visible:ring-ring/50",
        order.stale && "border-accent-foreground/40 bg-accent text-accent-foreground",
      )}
    >
      <span className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-heading text-lg font-bold">nº {order.number}</span>
        {showStatus && <StatusBadge status={order.status} />}
      </span>
      <span className="font-medium wrap-anywhere">{order.deviceName}</span>
      <span className="wrap-anywhere">{order.customerName}</span>
      <span className={cn("text-sm wrap-anywhere", !order.stale && "text-muted-foreground")}>
        {age(order.ageDays)} · {order.assigneeName ?? "Sem responsável"}
      </span>
      {order.stale && <span className="text-sm font-medium">Sem resposta do cliente há 3 dias ou mais</span>}
    </Link>
  );
}

export function OrderList({ orders }: { orders: Order[] }) {
  return (
    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {orders.map((order) => (
        <li key={order.number} className="grid">
          <OrderCard order={order} showStatus />
        </li>
      ))}
    </ul>
  );
}
