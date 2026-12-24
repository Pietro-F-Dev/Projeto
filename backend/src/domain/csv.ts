/** Planilha que o Excel em português abre direto: ponto e vírgula e marca de UTF-8. */
export function toCsv(rows: string[][]): string {
  const cell = (value: string) => {
    // Um texto como "=..." viraria fórmula ao abrir. O apóstrofo o mantém como texto.
    const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
    return /[;"\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
  };
  return `\uFEFF${rows.map((row) => `${row.map(cell).join(";")}\r\n`).join("")}`;
}

/** O Excel costuma salvar CSV em Windows-1252, não em UTF-8. */
export function decodeCsv(bytes: Uint8Array): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}

export type CsvRow = { /** Linha do arquivo, a partir de 1. */ line: number; cells: string[] };

function separatorOf(text: string): string {
  const header = text.trimStart().split(/\r\n?|\n/, 1)[0];
  return [";", "\t", ","].find((option) => header.includes(option)) ?? ";";
}

/** Lê uma planilha em CSV, com aspas e quebras de linha dentro das células. Ignora linhas vazias. */
export function parseCsv(input: string): CsvRow[] {
  const text = input.replace(/^\uFEFF/, "");
  const separator = separatorOf(text);
  const rows: CsvRow[] = [];
  let cells: string[] = [];
  let cell = "";
  let quoted = false;
  let line = 1;
  let startedAt = 1;
  // toCsv põe um apóstrofo antes do que viraria fórmula. Aqui ele sai.
  const endCell = () => {
    cells.push(cell.replace(/^'(?=[=+\-@\t\r])/, ""));
    cell = "";
  };
  const endRow = () => {
    endCell();
    if (cells.some((value) => value.trim())) rows.push({ line: startedAt, cells });
    cells = [];
  };
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const breaks = char === "\n" || (char === "\r" && text[i + 1] !== "\n");
    if (breaks) line++;
    if (quoted) {
      if (char !== '"') cell += char;
      else if (text[i + 1] === '"') cell += text[++i];
      else quoted = false;
    } else if (char === '"' && cell === "") quoted = true;
    else if (char === separator) endCell();
    else if (breaks) {
      endRow();
      startedAt = line;
    } else if (char !== "\r") cell += char;
  }
  endRow();
  return rows;
}
