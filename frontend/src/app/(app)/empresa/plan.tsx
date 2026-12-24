"use client";

import { limitTexts, planIds, plans, type Plan, type Usage } from "@vigente/backend/domain/plans";
import { useState, useTransition } from "react";
import { FormError } from "@/components/field";
import { Button } from "@/components/ui/button";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { changePlanAction } from "./actions";

export function PlanSection({ plan, usage, locked }: { plan: Plan; usage: Usage; locked: boolean }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  const choose = (next: Plan) =>
    startTransition(async () => {
      const result = await changePlanAction(next).catch(() => ({ error: "Não foi possível trocar agora. Tente de novo." }));
      setError(result.error);
      if (!result.error) toast(`Plano ${plans[next].name} em uso.`);
    });
  return (
    <section className="grid grid-cols-1 gap-5">
      <div className="grid gap-1">
        <h2 className="text-lg font-semibold">Plano e uso</h2>
        <p className="text-muted-foreground">As assinaturas ainda não abriram: a troca é livre e nada é cobrado.</p>
      </div>
      <div className="grid gap-x-8 gap-y-5 rounded-xl bg-card p-5 sm:grid-cols-2 sm:p-6">
        <Meter label="Pessoas e convites abertos" used={usage.people} limit={plans[plan].people} />
        <Meter label="Contratos ativos" used={usage.contracts} limit={plans[plan].contracts} />
      </div>
      <ul aria-label="Planos" className="grid gap-3 md:grid-cols-3">
        {planIds.map((id) => {
          const current = id === plan;
          return (
            <li key={id} className={cn("grid content-between gap-4 rounded-xl border-2 bg-card p-5", current ? "border-primary" : "border-transparent")}>
              <div className="grid gap-1">
                <h3 className="flex flex-wrap items-baseline justify-between gap-x-3 font-semibold">
                  {plans[id].name}
                  <span className="text-sm font-normal text-muted-foreground">R$ {plans[id].price} por mês</span>
                </h3>
                {limitTexts(id).map((text) => <p key={text} className="text-sm">{text}</p>)}
              </div>
              {current ? (
                <p className="flex h-11 items-center font-medium text-primary">Plano atual</p>
              ) : (
                <Button type="button" variant="outline" className="h-11 px-4 text-base" disabled={pending || locked} onClick={() => choose(id)}>
                  Usar o {plans[id].name}
                </Button>
              )}
            </li>
          );
        })}
      </ul>
      <FormError message={error} />
    </section>
  );
}

function Meter({ label, used, limit }: { label: string; used: number; limit: number | null }) {
  const share = limit === null ? 0 : Math.min(100, (used / limit) * 100);
  return (
    <div className="grid content-start gap-2">
      <p className="flex flex-wrap items-baseline justify-between gap-x-4">
        <span>{label}</span>
        <span className="font-semibold tabular-nums">{limit === null ? `${used}, sem limite` : `${used} de ${limit}`}</span>
      </p>
      {limit !== null && (
        <span aria-hidden="true" className="h-2.5 overflow-hidden rounded-full bg-foreground/12">
          <span className={cn("block h-full rounded-full transition-[width] duration-500", share >= 100 ? "bg-warning" : "bg-primary")} style={{ width: `${share}%` }} />
        </span>
      )}
    </div>
  );
}
