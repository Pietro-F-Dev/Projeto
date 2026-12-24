import type { FirstStep } from "@vigente/backend/server/first-steps";
import { Check } from "lucide-react";
import Link from "next/link";
import { hideFirstStepsAction } from "@/app/(app)/painel/actions";
import { cn } from "@/lib/utils";

const texts: Record<FirstStep["id"], { href: string; title: string; why: string }> = {
  contract: { href: "/contratos/novo", title: "Cadastrar um contrato", why: "A data limite aparece na hora." },
  team: { href: "/equipe", title: "Convidar alguém", why: "Mais gente de olho nos prazos." },
  calendar: { href: "/agenda/conectar", title: "Ligar à sua agenda", why: "Os prazos vão para o Google ou o Outlook." },
};

/** Some sozinho quando tudo estiver feito, ou quando a pessoa dispensar. */
export function FirstSteps({ steps }: { steps: FirstStep[] }) {
  const done = steps.filter((step) => step.done).length;
  return (
    <section className="grid grid-cols-1 gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 className="text-xl font-semibold tracking-tight">
          Primeiros passos <span className="ml-1 text-base font-normal text-muted-foreground">{done} de {steps.length}</span>
        </h2>
        <form action={hideFirstStepsAction}>
          <button type="submit" className="py-1 font-medium text-primary underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring">Dispensar</button>
        </form>
      </div>
      <ol className="grid gap-3 md:auto-cols-fr md:grid-flow-col">
        {steps.map(({ id, done: finished }, i) => (
          <li key={id} className="grid">
            <Link href={texts[id].href} className="flex items-center gap-4 rounded-xl bg-card p-4 transition-colors outline-none hover:bg-mint focus-visible:ring-3 focus-visible:ring-ring">
              <span className={cn("grid size-9 shrink-0 place-items-center rounded-full font-semibold", finished ? "bg-primary text-primary-foreground" : "border-2 border-input")}>
                {finished ? <Check aria-hidden="true" className="size-5" /> : <span aria-hidden="true">{i + 1}</span>}
                <span className="sr-only">{finished ? "Feito:" : "Falta:"}</span>
              </span>
              <span className="grid">
                <span className={cn("font-semibold", finished && "font-normal text-muted-foreground line-through")}>{texts[id].title}</span>
                {!finished && <span className="text-sm text-muted-foreground">{texts[id].why}</span>}
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
