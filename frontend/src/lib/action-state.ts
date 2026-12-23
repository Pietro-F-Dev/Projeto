import { AppError } from "@vigente/backend/domain/errors";

export type ActionState = {
  error?: string;
  success?: string;
  /** Muda a cada gravação; serve para limpar um campo depois de salvar. */
  savedAt?: number;
};

/** Transforma erros esperados em mensagem na tela. Os demais seguem para o Next. */
export async function toActionState(run: () => Promise<ActionState | void>): Promise<ActionState> {
  try {
    return (await run()) ?? {};
  } catch (error) {
    if (error instanceof AppError) return { error: error.message };
    throw error;
  }
}
