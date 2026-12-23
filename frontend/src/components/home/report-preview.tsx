"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { InView } from "./in-view";

const months = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

/** Exemplos inventados, em milhares de reais por mês. */
const companies = [
  {
    name: "Café",
    costs: [21, 21, 22, 22, 25, 31, 31, 32, 32, 33, 34, 34],
    parts: [["Imóvel", 55], ["Outros", 20], ["Seguros", 14], ["Sistemas", 11]],
  },
  {
    name: "Clínica",
    costs: [28, 28, 29, 34, 34, 35, 35, 36, 30, 30, 31, 31],
    parts: [["Equipamentos", 41], ["Imóvel", 32], ["Serviços", 17], ["Sistemas", 10]],
  },
  {
    name: "Escritório",
    costs: [16, 16, 16, 17, 17, 14, 14, 14, 15, 15, 15, 12],
    parts: [["Imóvel", 48], ["Sistemas", 27], ["Internet e telefone", 14], ["Serviços", 11]],
  },
] as const;

const colors = ["bg-leaf", "bg-highlight", "bg-chart-blue-light", "bg-white/60"];
const TOP = 40;

export function ReportPreview() {
  const [chosen, setChosen] = useState(0);
  const { name, costs, parts } = companies[chosen];
  const total = costs.reduce<number>((sum, value) => sum + value, 0);
  return (
    <InView className="grid gap-7 rounded-xl bg-pine p-5 text-white sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div role="group" aria-label="Empresa de exemplo" className="flex gap-1 rounded-lg bg-white/10 p-1">
          {companies.map((company, i) => (
            <button
              key={company.name}
              type="button"
              aria-pressed={i === chosen}
              onClick={() => setChosen(i)}
              className={cn(
                "h-11 rounded-md px-4 font-medium outline-none hover:bg-white/10 focus-visible:ring-3 focus-visible:ring-highlight",
                i === chosen && "bg-white text-pine hover:bg-white",
              )}
            >
              {company.name}
            </button>
          ))}
        </div>
        <p role="status">
          <span className="text-white/75">Custo no ano: </span>
          <strong className="text-xl font-semibold">R$ {total} mil</strong>
        </p>
      </div>

      <div aria-hidden="true" className="grid grid-cols-12 gap-1 sm:gap-3">
        {costs.map((value, i) => (
          <div key={months[i]} className="grid gap-2 text-center text-xs text-white/70">
            <div className="flex h-44 flex-col justify-end">
              <span className="pb-1 text-white max-sm:hidden">{value}</span>
              <span className="bar-grow block origin-bottom rounded-t bg-leaf transition-[height] duration-500 ease-out motion-reduce:transition-none" style={{ height: `${(value / TOP) * 85}%`, animationDelay: `${i * 0.05}s` }} />
            </div>
            <span className={cn(i % 2 !== 0 && "max-sm:invisible")}>{months[i]}</span>
          </div>
        ))}
      </div>

      <div className="grid gap-4">
        <div aria-hidden="true" className="flex h-3 gap-0.5 overflow-hidden rounded-full">
          {parts.map(([part, share], i) => (
            <span key={i} title={part} className={cn("transition-[width] duration-500 ease-out motion-reduce:transition-none", colors[i])} style={{ width: `${share}%` }} />
          ))}
        </div>
        <ul aria-label={`Custo por categoria, ${name}`} className="flex flex-wrap gap-x-7 gap-y-2 text-sm">
          {parts.map(([part, share], i) => (
            <li key={part} className="flex items-center gap-2">
              <span aria-hidden="true" className={cn("size-3 rounded-sm", colors[i])} />
              {part}, {share}%
            </li>
          ))}
        </ul>
      </div>
    </InView>
  );
}
