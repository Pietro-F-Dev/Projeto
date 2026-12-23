"use client";

import { startTransition, useActionState } from "react";
import type { ActionState } from "./action-state";

/**
 * Formulário ligado a uma ação de servidor, sem perder o que foi digitado.
 *
 * O React limpa os campos depois de `action`, até quando há erro. Enviar pelo
 * `onSubmit` evita isso. O `action` fica para quem envia antes de a página
 * terminar de carregar.
 */
export function useServerForm<State extends ActionState>(
  serverAction: (state: Awaited<State>, form: FormData) => Promise<State>,
) {
  const [state, action, pending] = useActionState(async (previous: Awaited<State>, form: FormData) => {
    try {
      return await serverAction(previous, form);
    } catch (error) {
      // Sem internet, o fetch falha com TypeError. O resto segue para o Next.
      if (error instanceof TypeError)
        return { error: "Sem conexão. Verifique sua internet e tente de novo." } as State;
      throw error;
    }
  }, {} as Awaited<State>);

  const formProps = {
    action,
    onSubmit(event: React.SyntheticEvent<HTMLFormElement>) {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      startTransition(() => action(form));
    },
  };
  return { state, pending, formProps };
}
