"use client";

import { Field, FormError } from "@/components/field";
import { PasswordField } from "@/components/password-field";
import { Button } from "@/components/ui/button";
import { useServerForm } from "@/lib/use-server-form";
import { deleteCompanyAction, updateCompanyAction } from "./actions";

export function CompanyForm({ name, phone }: { name: string; phone: string }) {
  const { state, pending, disabled, formProps } = useServerForm(updateCompanyAction);
  return (
    <form {...formProps} className="grid max-w-xl gap-5 rounded-xl bg-card p-5 sm:p-6">
      <Field name="name" label="Nome da empresa" defaultValue={name} maxLength={80} required />
      <Field name="phone" label="Telefone (opcional)" type="tel" defaultValue={phone} maxLength={30} />
      <FormError message={state.error} />
      <p role="status" className="text-sm empty:hidden">
        {state.success}
      </p>
      <Button type="submit" className="h-11 justify-self-start px-5 text-base" disabled={disabled}>
        {pending ? "Salvando…" : "Salvar"}
      </Button>
    </form>
  );
}

export function DeleteCompanyForm({ name }: { name: string }) {
  const { state, pending, disabled, formProps } = useServerForm(deleteCompanyAction);
  return (
    <form {...formProps} className="grid max-w-xl gap-5 rounded-xl bg-card p-5 sm:p-6">
      <Field name="confirmName" label={`Para confirmar, digite ${name}`} autoComplete="off" required />
      <PasswordField name="companyPassword" label="Sua senha" autoComplete="current-password" required />
      <label className="flex min-h-11 items-center gap-3">
        <input type="checkbox" name="withAccount" value="1" className="size-5 shrink-0 accent-primary" />
        Excluir também a minha conta
      </label>
      <FormError message={state.error} />
      <Button type="submit" variant="destructive" className="h-11 justify-self-start px-5 text-base" disabled={disabled}>
        {pending ? "Excluindo…" : "Excluir a empresa para sempre"}
      </Button>
    </form>
  );
}
