"use client";

import { useState } from "react";
import { FormError } from "@/components/field";
import { OrderList } from "@/components/order-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useServerForm } from "@/lib/use-server-form";
import { searchOrdersAction } from "./actions";

type Props = { hint: string; children: React.ReactNode };

/** Mostra a lista normal (children) até alguém buscar. */
export function OrderSearch(props: Props) {
  const [round, setRound] = useState(0);
  return <Search key={round} {...props} onClear={() => setRound(round + 1)} />;
}

function Search({ hint, children, onClear }: Props & { onClear: () => void }) {
  const { state, disabled, formProps } = useServerForm(searchOrdersAction);
  const { result } = state;
  return (
    <div className="grid grid-cols-1 gap-6">
      {/* O texto vai no corpo do envio: pode ter nome ou telefone, que não devem ficar no endereço. */}
      <form {...formProps} role="search" className="grid gap-1.5">
        <Label htmlFor="query">Buscar ordem</Label>
        <div className="flex flex-wrap gap-3">
          <Input
            id="query"
            name="query"
            type="search"
            autoComplete="off"
            maxLength={100}
            aria-describedby="query-dica"
            className="h-11 min-w-0 flex-1 basis-52 bg-card text-base"
          />
          <Button type="submit" className="h-11 px-5 text-base" disabled={disabled}>
            Buscar
          </Button>
        </div>
        <p id="query-dica" className="text-sm text-muted-foreground">
          {hint}
        </p>
        <FormError message={state.error} />
      </form>
      {result ? (
        <section className="grid grid-cols-1 gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p role="status">
              {result.total === 0 && "Nenhuma ordem encontrada"}
              {result.total === 1 && "1 ordem encontrada"}
              {result.total > 1 && `${result.total} ordens encontradas`}
              {result.pages > 1 && ". Mostrando as mais recentes; detalhe a busca para ver outras."}
            </p>
            <Button type="button" variant="outline" className="h-11 px-4" onClick={onClear}>
              Limpar busca
            </Button>
          </div>
          <OrderList orders={result.orders} />
        </section>
      ) : (
        children
      )}
    </div>
  );
}
