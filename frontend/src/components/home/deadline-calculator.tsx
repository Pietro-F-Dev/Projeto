"use client";

import { decideBy } from "@vigente/backend/domain/contract";
import { addDays, addMonths, daysBetween, formatPlainDate, parsePlainDate, todayInSaoPaulo, type PlainDate } from "@vigente/backend/domain/dates";
import { formatMoney, parseMoney } from "@vigente/backend/domain/money";
import { useState, useSyncExternalStore } from "react";
import { Field } from "@/components/field";
import { days } from "@/lib/deadline";
import { cn } from "@/lib/utils";

const examples = [
  { name: "Aluguel", months: 7, notice: "90", amount: "3.200,00" },
  { name: "Internet", months: 3, notice: "30", amount: "249,90" },
  { name: "Seguro", months: 5, notice: "45", amount: "450,00" },
  { name: "Sistema", months: 2, notice: "60", amount: "319,00" },
];

const noChanges = () => () => {};

export function DeadlineCalculator({ today: builtOn }: { today: PlainDate }) {
  // A página pode ter sido guardada ontem: no navegador, vale o dia de verdade.
  const today = useSyncExternalStore(noChanges, () => todayInSaoPaulo(), () => builtOn);
  const fill = (example: (typeof examples)[number]) => ({
    endsOn: addDays(addMonths(`${today.slice(0, 7)}-01`, example.months), -1),
    notice: example.notice,
    amount: example.amount,
  });
  const [chosen, setChosen] = useState<string | null>(examples[0].name);
  const [values, setValues] = useState(fill(examples[0]));

  const end = parsePlainDate(values.endsOn);
  const notice = /^\d{1,3}$/.test(values.notice) ? Number(values.notice) : null;
  const cents = parseMoney(values.amount);
  const limit = end && end >= today && notice !== null && notice <= 365 ? decideBy(end, notice) : null;
  const left = limit ? daysBetween(today, limit) : 0;
  const total = end ? Math.max(1, daysBetween(today, end)) : 1;
  const green = Math.min(100, Math.max(0, (left / total) * 100));

  function change(event: React.ChangeEvent<HTMLInputElement>) {
    const { name, value } = event.currentTarget;
    setChosen(null);
    setValues({ ...values, [name]: value });
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_1.4fr] lg:gap-14">
      <div className="grid content-start gap-5">
        <div role="group" aria-label="Exemplos" className="flex flex-wrap gap-2">
          {examples.map((example) => (
            <button
              key={example.name}
              type="button"
              aria-pressed={chosen === example.name}
              onClick={() => {
                setChosen(example.name);
                setValues(fill(example));
              }}
              className={cn(
                "h-11 rounded-md border border-input bg-card px-4 font-medium outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring",
                chosen === example.name && "border-primary bg-primary text-primary-foreground hover:bg-primary",
              )}
            >
              {example.name}
            </button>
          ))}
        </div>
        <Field name="endsOn" label="O contrato termina em" type="date" value={values.endsOn} onChange={change} />
        <Field name="notice" label="Dias de aviso que ele exige" inputMode="numeric" maxLength={3} value={values.notice} onChange={change} />
        <Field name="amount" label="Valor por mês, em reais" inputMode="decimal" maxLength={14} value={values.amount} onChange={change} />
      </div>

      <div className="grid content-center gap-6 border-t pt-8 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-14">
        {limit && end ? (
          <>
            <div role="status">
              <p className="text-muted-foreground">{left < 0 ? "O prazo para avisar passou em" : "Decida até"}</p>
              <p className="text-5xl font-semibold tracking-tight sm:text-6xl">
                {formatPlainDate(limit)}
              </p>
              <p className="mt-2">
                {left > 0 ? `Faltam ${days(left)}` : left === 0 ? "É hoje" : `Foi há ${days(-left)}`}
                {left > 0 && notice ? `, não ${days(daysBetween(today, end))}` : ""}.
              </p>
            </div>
            <div aria-hidden="true">
              <div className="relative h-3 bg-warning">
                <span
                  className="absolute inset-y-0 left-0 bg-primary transition-[width] duration-500 motion-reduce:transition-none"
                  style={{ width: `${green}%` }}
                />
              </div>
              <div className="mt-2 flex justify-between text-sm text-muted-foreground">
                <span>Hoje</span>
                <span>Fim, {formatPlainDate(end)}</span>
              </div>
            </div>
            {cents !== null && cents > 0 && (
              <p className="max-w-[52ch] text-muted-foreground">
                Perder essa data em um contrato que renova por 12 meses compromete mais{" "}
                <strong className="font-semibold text-foreground">{formatMoney(cents * 12)}</strong>.
              </p>
            )}
          </>
        ) : (
          <p role="status" className="text-lg">
            Preencha uma data de fim a partir de hoje e de 0 a 365 dias de aviso.
          </p>
        )}
      </div>
    </div>
  );
}
