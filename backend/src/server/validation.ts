import "server-only";
import { AppError } from "../domain/errors";

/** Texto obrigatório, sem espaços nas pontas. */
export function requiredText(value: unknown, max: number, message: string): string {
  const text = typeof value === "string" ? value.trim() : "";
  if (!text || text.length > max) throw new AppError("INVALID", message);
  return text;
}

/** Texto opcional: vazio vira null. */
export function optionalText(value: unknown, max: number, message: string): string | null {
  const text = typeof value === "string" ? value.trim() : "";
  if (text.length > max) throw new AppError("INVALID", message);
  return text || null;
}

/** Faz `%` e `_` valerem como texto comum numa busca por trecho. */
export function escapeLike(text: string): string {
  return text.replace(/[\\%_]/g, "\\$&");
}
