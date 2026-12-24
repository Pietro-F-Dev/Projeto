import type { Category } from "@vigente/backend/domain/contract";
import { Building2, FileText, MonitorCog, Printer, ShieldCheck, Wifi, Wrench, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * A cor só reforça: ícone e nome da categoria sempre aparecem junto, porque sete cores
 * não se distinguem em todo tipo de daltonismo. Verde, amarelo e vermelho ficam para a situação.
 */
const looks: Record<Category, { icon: LucideIcon; text: string; tint: string; bar: string }> = {
  IMOVEL: { icon: Building2, text: "text-cat-imovel", tint: "bg-cat-imovel/14", bar: "bg-cat-imovel" },
  INTERNET_TELEFONE: { icon: Wifi, text: "text-cat-internet", tint: "bg-cat-internet/14", bar: "bg-cat-internet" },
  SISTEMAS: { icon: MonitorCog, text: "text-cat-sistemas", tint: "bg-cat-sistemas/14", bar: "bg-cat-sistemas" },
  SEGUROS: { icon: ShieldCheck, text: "text-cat-seguros", tint: "bg-cat-seguros/14", bar: "bg-cat-seguros" },
  SERVICOS: { icon: Wrench, text: "text-cat-servicos", tint: "bg-cat-servicos/14", bar: "bg-cat-servicos" },
  EQUIPAMENTOS: { icon: Printer, text: "text-cat-equipamentos", tint: "bg-cat-equipamentos/14", bar: "bg-cat-equipamentos" },
  OUTROS: { icon: FileText, text: "text-cat-outros", tint: "bg-cat-outros/14", bar: "bg-cat-outros" },
};

export const categoryBar = (category: Category) => looks[category].bar;

export function CategoryIcon({ category, className }: { category: Category; className?: string }) {
  const { icon: Icon, text, tint } = looks[category];
  return (
    <span aria-hidden="true" className={cn("grid size-6 shrink-0 place-items-center rounded-md", tint, text, className)}>
      <Icon className="size-[66%]" />
    </span>
  );
}
