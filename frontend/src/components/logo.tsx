import { cn } from "@/lib/utils";

/**
 * Folhinha de calendário com o V de Vigente, que também é um sinal de "feito".
 * O mesmo desenho está em `app/icon.svg`; ao mudar um, mude o outro.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={cn("size-7 shrink-0", className)}>
      <path
        className="fill-highlight"
        d="M7 0h1.5v3.5a1.5 1.5 0 0 0 3 0V0h9v3.5a1.5 1.5 0 0 0 3 0V0H25a7 7 0 0 1 7 7v18a7 7 0 0 1-7 7H7a7 7 0 0 1-7-7V7a7 7 0 0 1 7-7Z"
      />
      <path className="fill-none stroke-pine" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" d="M8 13.5 14.5 25l10-15" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="inline-flex items-center gap-2.5 text-xl font-semibold tracking-tight">
      <LogoMark />
      Vigente
    </span>
  );
}
