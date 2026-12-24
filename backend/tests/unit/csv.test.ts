import { expect, test } from "vitest";
import { decodeCsv, parseCsv, toCsv } from "../../src/domain/csv";

test("lê o que o próprio sistema exporta", () => {
  const rows = [["Nome", "Obs"], ['Aluguel; "loja"', "duas\r\nlinhas"], ["=SOMA(A1)", "-5"], ["'aspas", ""]];
  expect(parseCsv(toCsv(rows)).map((row) => row.cells)).toEqual(rows);
});

test("aceita ponto e vírgula, vírgula e tabulação, e guarda o número da linha", () => {
  expect(parseCsv("Nome,Fim\n\nA,1\n")).toEqual([{ line: 1, cells: ["Nome", "Fim"] }, { line: 3, cells: ["A", "1"] }]);
  expect(parseCsv("Nome\tFim\nA\t1")[1].cells).toEqual(["A", "1"]);
  // A vírgula do valor não pode ser confundida com separador.
  expect(parseCsv("Nome;Valor\nA;1.250,50")[1].cells).toEqual(["A", "1.250,50"]);
  expect(parseCsv('a;"x\ny"\nb;c')[1]).toEqual({ line: 3, cells: ["b", "c"] });
});

test("entende o arquivo do Excel antigo e o UTF-8", () => {
  expect(decodeCsv(new Uint8Array([0x46, 0xe9, 0x72]))).toBe("Fér");
  expect(decodeCsv(new TextEncoder().encode("Fér"))).toBe("Fér");
});
