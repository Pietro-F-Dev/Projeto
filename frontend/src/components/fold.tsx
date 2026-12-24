import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = { title: string; hint?: string; open?: boolean; className?: string; children: React.ReactNode };

/** Parte de consulta: fica fechada até alguém querer ver. Funciona sem JavaScript. */
export function Fold({ title, hint, open, className, children }: Props) {
  return (
    <details open={open} className={cn("group/fold border-t-2 border-input/60", className)}>
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 rounded-md py-3 outline-none hover:text-primary focus-visible:ring-3 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
        <span className="flex min-w-0 flex-wrap items-baseline gap-x-3">
          <h2 className="text-lg font-semibold">{title}</h2>
          {hint && <span className="text-sm text-muted-foreground">{hint}</span>}
        </span>
        <ChevronDown aria-hidden="true" className="size-5 shrink-0 text-muted-foreground transition-transform group-open/fold:rotate-180 motion-reduce:transition-none" />
      </summary>
      <div className="grid grid-cols-1 gap-6 pt-2 pb-4">{children}</div>
    </details>
  );
}
