"use client";

import { useActionState } from "react";
import { Field, FormError } from "@/components/field";
import { Button } from "@/components/ui/button";
import { createCompanyAction } from "./actions";

export function CreateCompanyForm() {
  const [state, action, pending] = useActionState(createCompanyAction, {});
  return (
    <form action={action} className="grid gap-5">
      <Field name="name" label="Nome da assistência" autoComplete="organization" maxLength={80} required />
      <FormError message={state.error} />
      <Button type="submit" className="h-11 text-base" disabled={pending}>
        {pending ? "Criando empresa…" : "Criar empresa"}
      </Button>
    </form>
  );
}
