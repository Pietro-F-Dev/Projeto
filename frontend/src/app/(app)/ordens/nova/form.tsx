"use client";

import { formatPhone } from "@bancada/backend/domain/phone";
import { useEffect, useRef, useState } from "react";
import { Field, FormError } from "@/components/field";
import { TextAreaField } from "@/components/text-area-field";
import { Button } from "@/components/ui/button";
import type { ActionState } from "@/lib/action-state";
import { useServerForm } from "@/lib/use-server-form";
import { createOrderAction, findCustomersAction } from "../actions";

type Customer = { id: string; name: string; phone: string };
type Warranty = {
  number: number;
  customer: Customer;
  device: { type: string; brand: string; model: string; serial: string | null };
};

const newRequestId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, "0")).join("");

export function NewOrderForm({ warranty }: { warranty?: Warranty }) {
  // Um código por formulário aberto: enviar duas vezes não cria duas ordens.
  const [requestId] = useState(newRequestId);
  const { state, pending, disabled, formProps } = useServerForm((previous: ActionState, form) => {
    form.set("requestId", requestId);
    return createOrderAction(previous, form);
  });

  return (
    <form {...formProps} className="grid grid-cols-1 gap-8">
      {warranty && (
        <p className="rounded-md bg-accent p-4 text-accent-foreground">
          Esta ordem ficará ligada à ordem nº {warranty.number}.
          <input type="hidden" name="warrantyOfNumber" value={warranty.number} />
        </p>
      )}
      <Section title="Cliente">
        <CustomerFields initial={warranty?.customer} />
      </Section>

      <Section title="Aparelho">
        <Field
          name="type"
          label="Tipo de aparelho"
          list="tipos"
          autoComplete="off"
          maxLength={60}
          defaultValue={warranty?.device.type}
          required
        />
        <datalist id="tipos">
          {["Celular", "Notebook", "Tablet", "Computador", "TV", "Videogame"].map((type) => (
            <option key={type} value={type} />
          ))}
        </datalist>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field name="brand" label="Marca" maxLength={60} defaultValue={warranty?.device.brand} required />
          <Field name="model" label="Modelo" maxLength={60} defaultValue={warranty?.device.model} required />
        </div>
        <Field
          name="serial"
          label="Número de série (opcional)"
          autoComplete="off"
          maxLength={60}
          defaultValue={warranty?.device.serial ?? undefined}
        />
        <p className="rounded-md bg-accent p-4 text-sm text-accent-foreground">
          Não anote a senha do aparelho. Peça ao cliente para removê-la ou digitá-la no balcão.
        </p>
      </Section>

      <Section title="Defeito">
        <TextAreaField name="issue" label="Defeito relatado" maxLength={2000} required />
        <Field name="accessories" label="Acessórios entregues (opcional)" maxLength={500} />
      </Section>

      <div className="grid gap-3">
        <FormError message={state.error} />
        <Button type="submit" className="h-11 px-5 text-base sm:justify-self-start" disabled={disabled}>
          {pending ? "Abrindo ordem…" : "Abrir ordem"}
        </Button>
      </div>
    </form>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="grid grid-cols-1 gap-5 rounded-lg border bg-card p-5">
      <h2 className="text-xl font-bold">{title}</h2>
      {children}
    </section>
  );
}

function CustomerFields({ initial }: { initial?: Customer }) {
  const [selected, setSelected] = useState(initial);
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<Customer[]>([]);
  const latest = useRef("");

  useEffect(() => {
    latest.current = query;
    const timer = setTimeout(async () => {
      // A sugestão é só uma ajuda: se falhar, a pessoa continua digitando.
      const customers = query ? await findCustomersAction(query).catch(() => []) : [];
      if (latest.current === query) setFound(customers);
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  if (selected)
    return (
      <div className="flex flex-wrap items-center justify-between gap-3">
        <input type="hidden" name="customerId" value={selected.id} />
        <p className="min-w-0 wrap-anywhere">
          <span className="font-medium">{selected.name}</span>
          <br />
          {formatPhone(selected.phone)}
        </p>
        <Button
          type="button"
          variant="outline"
          className="h-11 px-4"
          onClick={() => {
            setSelected(undefined);
            setQuery("");
          }}
        >
          Trocar cliente
        </Button>
      </div>
    );

  return (
    <>
      <Field
        name="phone"
        label="Telefone"
        type="tel"
        autoComplete="off"
        maxLength={30}
        hint="Com DDD. Se o cliente já tiver cadastro, ele aparece abaixo."
        onChange={(event) => setQuery(event.currentTarget.value)}
        required
      />
      {found.length > 0 && (
        <ul aria-label="Clientes encontrados" className="divide-y rounded-md border">
          {found.map((customer) => (
            <li key={customer.id} className="flex items-center justify-between gap-3 p-3">
              <span className="min-w-0 wrap-anywhere">
                {customer.name} · {formatPhone(customer.phone)}
              </span>
              <Button
                type="button"
                variant="outline"
                className="h-10 px-3"
                aria-label={`Usar ${customer.name}`}
                onClick={() => setSelected(customer)}
              >
                Usar
              </Button>
            </li>
          ))}
        </ul>
      )}
      <Field
        name="customerName"
        label="Nome do cliente"
        autoComplete="off"
        maxLength={80}
        onChange={(event) => setQuery(event.currentTarget.value)}
        required
      />
      <Field name="email" label="E-mail (opcional)" type="email" autoComplete="off" maxLength={200} />
    </>
  );
}
