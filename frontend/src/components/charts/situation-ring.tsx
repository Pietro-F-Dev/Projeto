"use client";

import type { Situation } from "@vigente/backend/domain/contract";
import { situationLabels } from "@vigente/backend/domain/labels";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { onPineColors } from "@/components/situation-badge";
import { contracts } from "@/lib/format";
import { cn } from "@/lib/utils";

const strokes: Record<Situation, string> = {
  DECIDIR: "stroke-highlight",
  PRAZO_PERDIDO: "stroke-tomato",
  VENCIDO: "stroke-expired",
  EM_DIA: "stroke-leaf",
  ENCERRANDO: "stroke-white/60",
  ENCERRADO: "stroke-white/60",
};

const meanings: Record<Situation, string> = {
  DECIDIR: "A data limite chega em até 30 dias",
  PRAZO_PERDIDO: "Vigente, mas o prazo de aviso passou",
  VENCIDO: "O período acabou sem decisão",
  EM_DIA: "Nada a fazer agora",
  ENCERRANDO: "Não será renovado",
  ENCERRADO: "Já terminou",
};

/** Menor fatia, em % da volta, para um contrato entre centenas ainda aparecer. */
const MIN_SLICE = 2.5;
const GAP = 1.2;

function slices(rows: Props["rows"]) {
  const sizes = rows.map(({ count }) => count);
  const total = sizes.reduce((sum, size) => sum + size, 0);
  const raised = sizes.map((size) => Math.max(MIN_SLICE, (size / total) * 100));
  const scale = 100 / raised.reduce((sum, size) => sum + size, 0);
  let start = 0;
  return raised.map((size) => {
    const slice = { start, size: size * scale };
    start += slice.size;
    return slice;
  });
}

type Props = { active: number; rows: { situation: Situation; count: number }[] };

/** Anel com a divisão por situação, para fundo escuro. Os encerrados ficam de fora: não há o que fazer com eles. */
export function SituationRing({ active, rows }: Props) {
  const shown = rows.filter(({ situation, count }) => count > 0 && situation !== "ENCERRADO");
  const total = shown.reduce((sum, { count }) => sum + count, 0);
  const parts = slices(shown);
  const gap = shown.length > 1 ? GAP : 0;
  const router = useRouter();
  const [pointed, setPointed] = useState<Situation | null>(null);
  const focus = shown.find(({ situation }) => situation === pointed);
  const point = (situation: Situation) => ({ onPointerEnter: () => setPointed(situation), onPointerLeave: () => setPointed(null) });
  return (
    <section className="grid grid-cols-1 gap-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 className="text-lg font-semibold">Situação dos contratos</h2>
        <p className="text-sm text-muted-foreground">{active === 1 ? "1 vigente hoje" : `${active} vigentes hoje`}</p>
      </div>
      {total > 0 && (
        <div className="grid grid-cols-[auto_1fr] items-center gap-5 sm:gap-8 lg:gap-10">
          <div aria-hidden="true" className="relative size-34 sm:size-44">
            <svg viewBox="0 0 120 120" className="ring-in size-full -rotate-90">
              {shown.map(({ situation }, i) => (
                <circle
                  key={situation}
                  cx="60"
                  cy="60"
                  r="51"
                  fill="none"
                  strokeWidth="14"
                  pathLength="100"
                  strokeDasharray={`${parts[i].size - gap} ${100 - parts[i].size + gap}`}
                  strokeDashoffset={-parts[i].start}
                  {...point(situation)}
                  // Atalho para o mouse. A lista ao lado tem os mesmos links para teclado e leitor de tela.
                  onClick={() => router.push(`/contratos?situacao=${situation}`)}
                  className={cn("cursor-pointer transition-[stroke-width,opacity] duration-200", strokes[situation], pointed === situation && "[stroke-width:18]", focus && pointed !== situation && "opacity-35")}
                />
              ))}
            </svg>
            <p data-testid="centro-do-anel" className="pointer-events-none absolute inset-0 grid content-center justify-items-center">
              <span key={pointed} className="number-in text-4xl leading-none font-semibold tracking-tight tabular-nums sm:text-5xl">{focus?.count ?? total}</span>
              <span className="mt-1 max-w-24 text-center text-xs text-muted-foreground sm:text-sm">{focus ? situationLabels[focus.situation] : contracts(total).replace(/^\d+ /, "")}</span>
            </p>
          </div>
          <ul aria-label="Contratos por situação" className="grid min-w-0 lg:auto-cols-fr lg:grid-flow-col">
            {shown.map(({ situation, count }) => (
              <li key={situation} className="border-white/15 not-first:border-t lg:not-first:border-t-0 lg:not-first:border-l">
                <Link
                  href={`/contratos?situacao=${situation}`}
                  {...point(situation)}
                  onFocus={() => setPointed(situation)}
                  onBlur={() => setPointed(null)}
                  className={cn("flex h-full items-center justify-between gap-3 rounded-md px-2 py-2 transition-colors outline-none hover:bg-white/10 focus-visible:ring-3 focus-visible:ring-highlight lg:flex-col-reverse lg:items-start lg:justify-end lg:gap-1.5 lg:px-5 lg:py-3", pointed === situation && "bg-white/10")}
                >
                  <span className="grid min-w-0 gap-1">
                    <span className="flex items-center gap-2 max-lg:text-sm lg:font-medium">
                      <span aria-hidden="true" className={cn("size-2.5 shrink-0 rounded-full", onPineColors[situation])} />
                      {situationLabels[situation]}
                    </span>
                    <span className="text-sm text-muted-foreground max-lg:hidden">{meanings[situation]}</span>
                  </span>
                  <span className="text-xl leading-none font-semibold tracking-tight tabular-nums lg:text-4xl">{count}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
