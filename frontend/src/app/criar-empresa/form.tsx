"use client";

import { Field, FormError } from "@/components/field";
import { Button } from "@/components/ui/button";
import { useServerForm } from "@/lib/use-server-form";
import { createCompanyAction } from "./actions";

export function CreateCompanyForm() {
  const { state, pending, disabled, formProps } = useServerForm(createCompanyAction);
  return (
    <form {...formProps} className="grid gap-5">
      <Field name="name" label="Nome da assistência" autoComplete="organization" maxLength={80} required />
      <FormError message={state.error} />
      <Button type="submit" className="h-11 text-base" disabled={disabled}>
        {pending ? "Criando empresa…" : "Criar empresa"}
      </Button>
    </form>
  );
}
