import "server-only";
import { AppError } from "../domain/errors";

// O PostgreSQL recusa o caractere nulo.
// O navegador conta a quebra de linha como 1 caractere, mas a envia como 2.
function clean(value: unknown): string {
  return typeof value === "string" ? value.replaceAll("\0", "").replace(/\r\n?/g, "\n").trim() : "";
}

/** Texto obrigatório, sem espaços nas pontas. */
export function requiredText(value: unknown, max: number, message: string): string {
  const text = clean(value);
  if (!text || text.length > max) throw new AppError("INVALID", message);
  return text;
}

/** Texto opcional: vazio vira null. */
export function optionalText(value: unknown, max: number, message: string): string | null {
  const text = clean(value);
  if (text.length > max) throw new AppError("INVALID", message);
  return text || null;
}

/** Faz `%` e `_` valerem como texto comum numa busca por trecho. */
export function escapeLike(text: string): string {
  return text.replace(/[\\%_]/g, "\\$&");
}

/**
 * As ações recebem o que o navegador mandar, e o TypeScript não confere nada em execução.
 * Um objeto como `{ not: "" }` no lugar do código viraria um filtro que alcança tudo.
 */
export function requireId(value: unknown): string {
  if (typeof value !== "string" || !value || value.length > 100)
    throw new AppError("NOT_FOUND", "Este item não foi encontrado.");
  return value;
}
