"use client";

import { Field, FormError } from "@/components/field";
import { PasswordField } from "@/components/password-field";
import { Button } from "@/components/ui/button";
import { useServerForm } from "@/lib/use-server-form";
import { changePasswordAction, deleteAccountAction, renameAction } from "./actions";

const button = "h-11 justify-self-start px-5 text-base";

export function NameForm({ name }: { name: string }) {
  const { state, pending, disabled, formProps } = useServerForm(renameAction, () => "Nome alterado.");
  return (
    <form {...formProps} className="grid gap-5">
      <Field name="name" label="Seu nome" autoComplete="name" defaultValue={name} maxLength={80} required />
      <FormError message={state.error} />
      <Button type="submit" className={button} disabled={disabled}>
        {pending ? "Salvando…" : "Salvar nome"}
      </Button>
    </form>
  );
}

export function PasswordForm() {
  const { state, pending, disabled, formProps } = useServerForm(changePasswordAction, () => "Senha alterada.");
  return (
    // A chave limpa os campos depois de gravar. Um erro mantém o que foi digitado.
    <form key={state.savedAt} {...formProps} className="grid gap-5">
      <PasswordField name="current" label="Senha atual" autoComplete="current-password" required />
      <PasswordField
        name="next"
        label="Senha nova"
        autoComplete="new-password"
        minLength={10}
        maxLength={128}
        hint="Use pelo menos 10 caracteres. As contas abertas em outros aparelhos são desconectadas."
        required
      />
      <FormError message={state.error} />
      <Button type="submit" className={button} disabled={disabled}>
        {pending ? "Alterando…" : "Alterar senha"}
      </Button>
    </form>
  );
}

export function DeleteAccountForm() {
  const { state, pending, disabled, formProps } = useServerForm(deleteAccountAction);
  return (
    <form {...formProps} className="grid gap-5">
      <PasswordField name="accountPassword" label="Sua senha" autoComplete="current-password" required />
      <FormError message={state.error} />
      <Button type="submit" variant="destructive" className={button} disabled={disabled}>
        {pending ? "Excluindo…" : "Excluir minha conta para sempre"}
      </Button>
    </form>
  );
}
