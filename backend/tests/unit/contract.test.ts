import { expect, test } from "vitest";
import {
  availableDecisions,
  decideBy,
  getSituation,
  monthlyCents,
  type ContractDecision,
} from "../../src/domain/contract";
import { formatMoney, parseMoney } from "../../src/domain/money";

test("data limite é o fim menos o aviso", () => {
  expect(decideBy("2026-12-31", 60)).toBe("2026-11-01");
  expect(decideBy("2026-12-31", 0)).toBe("2026-12-31");
});

const at = (today: string, decision: ContractDecision = "NENHUMA", noticeDays = 60) =>
  getSituation({ decision, endsOn: "2026-12-31", decideBy: decideBy("2026-12-31", noticeDays) }, today);

test("a situação muda sozinha com o passar dos dias", () => {
  expect(at("2026-10-01")).toBe("EM_DIA");
  expect(at("2026-10-02")).toBe("DECIDIR"); // 30 dias antes da data limite
  expect(at("2026-11-01")).toBe("DECIDIR"); // o próprio dia limite ainda vale
  expect(at("2026-11-02")).toBe("PRAZO_PERDIDO");
  expect(at("2026-12-31")).toBe("PRAZO_PERDIDO");
  expect(at("2027-01-01")).toBe("VENCIDO");
  expect(at("2026-12-31", "NENHUMA", 0)).toBe("DECIDIR"); // sem aviso, dá para decidir até o fim
});

test("renegociar não esconde o prazo, e encerrar tira da lista", () => {
  expect(at("2026-11-02", "RENEGOCIAR")).toBe("PRAZO_PERDIDO");
  expect(at("2026-11-02", "ENCERRAR")).toBe("ENCERRANDO");
  expect(at("2026-12-31", "ENCERRAR")).toBe("ENCERRANDO");
  expect(at("2027-01-01", "ENCERRAR")).toBe("ENCERRADO");
});

test("decisões possíveis em cada momento", () => {
  expect(availableDecisions("DECIDIR", "NENHUMA")).toEqual(["RENOVAR", "RENEGOCIAR", "ENCERRAR"]);
  expect(availableDecisions("VENCIDO", "RENEGOCIAR")).toEqual(["RENOVAR", "ENCERRAR"]);
  expect(availableDecisions("EM_DIA", "NENHUMA", true)).toEqual(["RENOVAR", "RENEGOCIAR", "ENCERRAR", "DESFAZER_RENOVACAO"]);
  expect(availableDecisions("ENCERRANDO", "ENCERRAR")).toEqual(["REABRIR"]);
  expect(availableDecisions("ENCERRADO", "ENCERRAR")).toEqual(["REABRIR"]);
});

test("lê valores como se escreve no Brasil", () => {
  const cases: [string, number | null][] = [
    ["1250", 125000], ["1.250,50", 125050], ["R$ 1.250,5", 125050], ["1.250", 125000], ["1250.50", 125050],
    ["0,99", 99], ["1.234.567,89", 123456789],
    ["", null], ["abc", null], ["-5", null], ["1,234", null], ["12.34.5", null], ["1,2,3", null], ["10.000.000,00", null],
  ];
  for (const [text, cents] of cases) expect(parseMoney(text), text).toBe(cents);
  expect(formatMoney(125050).replace(/\s/g, " ")).toBe("R$ 1.250,50");
});

test("valor anual vira doze avos", () => {
  expect(monthlyCents(120000, "ANUAL")).toBe(10000);
  expect(monthlyCents(120000, "MENSAL")).toBe(120000);
});
