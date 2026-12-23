"use client";

import { useActionState } from "react";
import { Field, FormError } from "@/components/field";
import { Button } from "@/components/ui/button";
import { updateCompanyAction } from "./actions";

export function CompanyForm({ name, phone }: { name: string; phone: string }) {
  const [state, action, pending] = useActionState(updateCompanyAction, {});
  return (
    <form action={action} className="grid max-w-md gap-5">
      <Field name="name" label="Nome da assistência" defaultValue={name} maxLength={80} required />
      <Field name="phone" label="Telefone (opcional)" type="tel" defaultValue={phone} maxLength={30} />
      <FormError message={state.error} />
      <p role="status" className="text-sm empty:hidden">
        {state.success}
      </p>
      <Button type="submit" className="h-11 justify-self-start px-5 text-base" disabled={pending}>
        {pending ? "Salvando…" : "Salvar"}
      </Button>
    </form>
  );
}
