"use client";

import { formatPlainDate } from "@vigente/backend/domain/dates";
import type { ReminderRow } from "@vigente/backend/server/reminders";
import { Check, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { deleteReminderAction, setReminderDoneAction } from "@/app/(app)/contratos/reminder-actions";
import { FormError } from "@/components/field";
import { Button } from "@/components/ui/button";
import { days } from "@/lib/deadline";
import { useServerForm } from "@/lib/use-server-form";
import { cn } from "@/lib/utils";

type Props = {
  reminders: ReminderRow[];
  label: string;
  /** Mostra de qual contrato é cada lembrete. */
  showContract?: boolean;
  canDelete?: boolean;
};

export function ReminderList({ reminders, label, showContract, canDelete }: Props) {
  return (
    <ul aria-label={label} className="grid grid-cols-1 divide-y">
      {reminders.map((reminder) => (
        <Item key={reminder.id} reminder={reminder} showContract={showContract} canDelete={canDelete} />
      ))}
    </ul>
  );
}

function when({ daysLeft, date }: ReminderRow): string {
  if (daysLeft === 0) return "Hoje";
  if (daysLeft === 1) return "Amanhã";
  if (daysLeft < 0) return `Atrasado há ${days(-daysLeft)}`;
  return daysLeft <= 7 ? `Em ${days(daysLeft)}` : formatPlainDate(date);
}

function Item({ reminder, showContract, canDelete }: { reminder: ReminderRow } & Pick<Props, "showContract" | "canDelete">) {
  const { id, text, date, done, daysLeft, assigneeName, contractId, contractTitle, canComplete } = reminder;
  const complete = useServerForm(setReminderDoneAction.bind(null, id, !done), () =>
    done ? "Lembrete reaberto." : "Lembrete concluído.",
  );
  const remove = useServerForm(deleteReminderAction.bind(null, id), () => "Lembrete excluído.");
  const [confirming, setConfirming] = useState(false);
  const circle = cn(
    "grid size-7 place-items-center rounded-full border-2 transition-colors",
    done ? "border-primary bg-primary text-primary-foreground" : "border-input bg-card text-transparent",
  );

  return (
    <li className="grid grid-cols-1 gap-2 py-3 first:pt-0 last:pb-0">
      <div className="flex items-start gap-2">
        {canComplete ? (
          <form {...complete.formProps} className="-my-1 -ml-2">
            <button
              type="submit"
              disabled={complete.disabled}
              aria-label={`${done ? "Reabrir" : "Concluir"}: ${text}`}
              className="group/check grid size-11 place-items-center rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring disabled:opacity-60"
            >
              <span aria-hidden="true" className={cn(circle, !done && "group-hover/check:border-primary group-hover/check:text-primary")}>
                <Check className="size-4" strokeWidth={3} />
              </span>
            </button>
          </form>
        ) : (
          <span className="grid size-9 shrink-0 place-items-center">
            <span aria-hidden="true" className={circle}>{done && <Check className="size-4" strokeWidth={3} />}</span>
          </span>
        )}
        <div className="grid min-w-0 flex-1 gap-0.5 pt-1">
          <p className={cn("font-medium wrap-anywhere", done && "text-muted-foreground line-through")}>{text}</p>
          <p className="text-sm text-muted-foreground wrap-anywhere">
            {done ? (
              `Concluído, era para ${formatPlainDate(date)}`
            ) : (
              <span className={cn("font-medium", daysLeft < 0 ? "text-destructive" : daysLeft <= 1 && "text-foreground")}>{when(reminder)}</span>
            )}
            {showContract ? (
              <>
                {", "}
                <Link href={`/contratos/${contractId}`} className="underline underline-offset-4">{contractTitle}</Link>
              </>
            ) : (
              `, ${assigneeName ?? "toda a equipe"}`
            )}
          </p>
        </div>
        {canDelete && !confirming && (
          <Button type="button" variant="ghost" aria-label={`Excluir: ${text}`} className="-my-1 size-11 text-muted-foreground" onClick={() => setConfirming(true)}>
            <Trash2 aria-hidden="true" className="size-4.5" />
          </Button>
        )}
      </div>
      {confirming && (
        <form {...remove.formProps} className="flex flex-wrap items-center gap-2 pl-9">
          <Button type="submit" variant="destructive" autoFocus className="h-11 px-4 text-base" disabled={remove.disabled}>
            Confirmar exclusão
          </Button>
          <Button type="button" variant="outline" className="h-11 px-4 text-base" onClick={() => setConfirming(false)}>
            Cancelar
          </Button>
        </form>
      )}
      <FormError message={complete.state.error ?? remove.state.error} />
    </li>
  );
}
