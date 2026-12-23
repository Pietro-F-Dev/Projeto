/** Texto sem acento, em minúsculas e com espaços simples, para comparar buscas. */
export function searchable(text: string): string {
  return text
    .replaceAll("\0", "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");
}
