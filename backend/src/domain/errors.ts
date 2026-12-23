export type AppErrorCode =
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "INVALID"
  | "CONFLICT"
  | "ALREADY_MEMBER"
  | "INVITE_UNAVAILABLE";

/** Erro esperado, com mensagem que pode ser mostrada à pessoa. */
export class AppError extends Error {
  constructor(
    readonly code: AppErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "AppError";
  }
}
