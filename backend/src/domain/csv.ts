/** Planilha que o Excel em português abre direto: ponto e vírgula e marca de UTF-8. */
export function toCsv(rows: string[][]): string {
  const cell = (value: string) => {
    // Um texto como "=..." viraria fórmula ao abrir. O apóstrofo o mantém como texto.
    const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
    return /[;"\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
  };
  return `\uFEFF${rows.map((row) => `${row.map(cell).join(";")}\r\n`).join("")}`;
}
