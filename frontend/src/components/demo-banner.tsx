import { roleLabels } from "@vigente/backend/domain/labels";
import type { Role } from "@vigente/backend/domain/permissions";
import Link from "next/link";
import { cn } from "@/lib/utils";

const roles: Role[] = ["ADMIN", "GESTOR", "LEITOR"];

export function DemoBanner({ role }: { role: Role }) {
  return (
    <aside aria-label="Demonstração" className="bg-lemon text-accent-foreground print:hidden">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-2 text-sm">
        <p className="max-w-prose max-sm:text-xs">
          <span className="max-sm:hidden">Você está na demonstração. </span>
          Outros visitantes veem o que for escrito aqui, e tudo é restaurado todo dia. Não use dados reais.
        </p>
        <div className="flex items-center gap-x-4 max-sm:w-full max-sm:justify-between">
          <form
            action="/demonstracao/entrar"
            method="post"
            className="flex items-center gap-1"
            aria-label="Ver como"
          >
            <span className="mr-1 max-sm:hidden">Ver como</span>
            {roles.map((option) => (
              <button
                key={option}
                type="submit"
                name="papel"
                value={option}
                aria-pressed={option === role}
                className={cn(
                  "h-11 rounded-md px-3 font-medium outline-none hover:bg-card focus-visible:ring-3 focus-visible:ring-ring",
                  option === role && "bg-card",
                )}
              >
                {roleLabels[option]}
              </button>
            ))}
          </form>
          <Link href="/" className="py-3 font-medium underline">
            <span className="max-sm:sr-only">Voltar ao </span>
            <span className="max-sm:capitalize">início</span>
          </Link>
        </div>
      </div>
    </aside>
  );
}
