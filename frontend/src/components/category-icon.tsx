import type { Category } from "@vigente/backend/domain/contract";
import { Building2, FileText, MonitorCog, Printer, ShieldCheck, Wifi, Wrench, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const icons: Record<Category, LucideIcon> = {
  IMOVEL: Building2,
  INTERNET_TELEFONE: Wifi,
  SISTEMAS: MonitorCog,
  SEGUROS: ShieldCheck,
  SERVICOS: Wrench,
  EQUIPAMENTOS: Printer,
  OUTROS: FileText,
};

export function CategoryIcon({ category, className }: { category: Category; className?: string }) {
  const Icon = icons[category];
  return <Icon aria-hidden="true" className={cn("size-4 shrink-0", className)} />;
}
