import { expect, test } from "vitest";
import { formatPhone, normalizePhone } from "../../src/domain/phone";
import { searchable } from "../../src/domain/text";

test("guarda só os dígitos, com DDD e sem código do país", () => {
  expect(normalizePhone("(11) 98765-4321")).toBe("11987654321");
  expect(normalizePhone("+55 11 3456-7890")).toBe("1134567890");
  // 55 também é DDD (Santa Maria, RS): só é código do país quando sobra número completo.
  expect(normalizePhone("(55) 98765-4321")).toBe("55987654321");
});

test("recusa telefone incompleto", () => {
  expect(normalizePhone("98765-4321")).toBeNull();
  expect(normalizePhone("")).toBeNull();
  expect(normalizePhone("abc")).toBeNull();
});

test("mostra o telefone formatado", () => {
  expect(formatPhone("11987654321")).toBe("(11) 98765-4321");
  expect(formatPhone("1134567890")).toBe("(11) 3456-7890");
});

test("texto de busca ignora acento, maiúscula e espaço extra", () => {
  expect(searchable("  Eletrônica SÃO   João ")).toBe("eletronica sao joao");
});
