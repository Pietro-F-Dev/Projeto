"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Field, FormError } from "@/components/field";
import { PasswordField } from "@/components/password-field";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

const input = "h-12 bg-card px-3.5 text-base";
const submit = "mt-1 h-12 bg-pine text-base text-white hover:bg-pine/90 dark:bg-primary dark:text-primary-foreground dark:hover:bg-primary/85";

type Result = { error: { status: number } | null };
type Messages = { refused: string; unavailable: string };

// `method="post"` nos formulários: se a pessoa enviar antes de o JavaScript carregar,
// o padrão do navegador (GET) colocaria a senha no endereço.
//
// Estas telas falam com /api/auth pelo navegador, e não por ações de servidor:
// só esse caminho passa pelo limite de tentativas.
function useAuthForm(send: (form: FormData) => Promise<Result>, messages: Messages, redirectTo: string) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError(null);
    const result = await send(form).catch(() => ({ error: { status: 0 } }));
    if (!result.error) {
      router.push(redirectTo);
      router.refresh();
      return;
    }
    setPending(false);
    if (result.error.status === 429) setError("Muitas tentativas. Aguarde um minuto.");
    else if (result.error.status === 0) setError("Sem conexão. Verifique sua internet e tente de novo.");
    // 400, 401 e 422 são recusas do que foi digitado. O resto é problema nosso.
    else if ([400, 401, 422].includes(result.error.status)) setError(messages.refused);
    else setError(messages.unavailable);
  }

  return { onSubmit, error, pending };
}

export function SignUpForm({ redirectTo = "/painel" }: { redirectTo?: string }) {
  const { onSubmit, error, pending } = useAuthForm(
    (form) =>
      authClient.signUp.email({
        name: String(form.get("name")).trim(),
        email: String(form.get("email")),
        password: String(form.get("password")),
      }),
    {
      refused: "Não foi possível criar a conta. Se você já tem cadastro, entre.",
      unavailable: "Não foi possível criar a conta agora. Tente de novo em instantes.",
    },
    redirectTo,
  );
  return (
    <form method="post" onSubmit={onSubmit} className="grid gap-5">
      <Field name="name" label="Seu nome" autoComplete="name" className={input} pattern=".*\S.*" maxLength={80} required />
      <Field name="email" label="E-mail" type="email" autoComplete="email" className={input} required />
      <PasswordField
        autoComplete="new-password"
        minLength={10}
        maxLength={128}
        hint="Use pelo menos 10 caracteres."
        required
      />
      <FormError message={error} />
      <Button type="submit" className={submit} disabled={pending}>
        {pending ? "Criando conta…" : "Criar conta"}
      </Button>
    </form>
  );
}

export function SignInForm({ redirectTo = "/painel" }: { redirectTo?: string }) {
  const { onSubmit, error, pending } = useAuthForm(
    (form) =>
      authClient.signIn.email({
        email: String(form.get("email")),
        password: String(form.get("password")),
      }),
    {
      refused: "E-mail ou senha incorretos.",
      unavailable: "Não foi possível entrar agora. Tente de novo em instantes.",
    },
    redirectTo,
  );
  return (
    <form method="post" onSubmit={onSubmit} className="grid gap-5">
      <Field name="email" label="E-mail" type="email" autoComplete="email" className={input} required />
      <PasswordField autoComplete="current-password" required />
      <FormError message={error} />
      <Button type="submit" className={submit} disabled={pending}>
        {pending ? "Entrando…" : "Entrar"}
      </Button>
    </form>
  );
}
