"use client";

import { unstable_rethrow } from "next/navigation";
import { startTransition, useActionState, useSyncExternalStore } from "react";
import { toast } from "./toast";
import type { ActionState } from "./action-state";

const noChanges = () => () => {};

/**
 * Formulário ligado a uma ação de servidor, sem perder o que foi digitado.
 *
 * O React limpa os campos depois de `action`, até quando há erro. Enviar pelo
 * `onSubmit` evita isso. Os botões usam `disabled`, que também vale até a página
 * terminar de carregar: antes disso, o envio pularia o `onSubmit` e as confirmações.
 */
export function useServerForm<State extends ActionState>(
  serverAction: (state: Awaited<State>, form: FormData) => Promise<State>,
  /** Aviso a mostrar depois de gravar. */
  done?: (form: FormData) => string,
) {
  const loaded = useSyncExternalStore(noChanges, () => true, () => false);
  const [state, action, pending] = useActionState(async (previous: Awaited<State>, form: FormData) => {
    // Sem isto, um erro pareceria uma gravação nova e limparia o campo.
    const kept = { savedAt: previous.savedAt };
    try {
      const next = await serverAction(previous, form);
      if (done && !next.error) toast(done(form));
      return { ...kept, ...next };
    } catch (error) {
      unstable_rethrow(error); // redirecionamentos do Next
      const message =
        error instanceof TypeError
          ? "Sem conexão. Verifique sua internet e tente de novo."
          : "Não foi possível concluir. O que você digitou continua aqui: tente de novo.";
      return { ...kept, error: message } as State;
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
  return { state, pending, disabled: pending || !loaded, formProps };
}
