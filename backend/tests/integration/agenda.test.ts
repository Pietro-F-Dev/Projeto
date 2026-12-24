import { beforeEach, expect, test } from "vitest";
import { getMonthAgenda } from "../../src/server/agenda";
import { decideContract } from "../../src/server/contracts";
import { addContract, createCompanyWith, resetDb } from "./helpers";

beforeEach(resetDb);
const now = new Date("2027-06-10T15:00:00Z");
const summary = ({ events }: Awaited<ReturnType<typeof getMonthAgenda>>) =>
  events.map((event) => `${event.date} ${event.kind} ${event.kind === "LEMBRETE" ? event.reminder.text : event.contract.title}`);

test("cada contrato aparece na data limite e no fim, só para a própria empresa", async () => {
  const { actor } = await createCompanyWith("LEITOR");
  const { actor: manager } = await createCompanyWith("ADMIN");
  const admin = { ...manager, companyId: actor.companyId };
  await addContract(admin); // decidir até 01/11, fim em 31/12
  await addContract(admin, { title: "Seguro", endsOn: "2027-11-30", noticeDays: 0 });
  await addContract(manager, { title: "Segredo alheio" });

  const november = await getMonthAgenda(actor, "2027-11", now);
  // Sem dias de aviso, o fim e a data limite são o mesmo dia: aparece uma vez.
  expect(summary(november)).toEqual(["2027-11-01 DECIDIR Aluguel da loja", "2027-11-30 DECIDIR Seguro"]);
  expect(summary(await getMonthAgenda(actor, "2027-12", now))).toEqual(["2027-12-31 FIM Aluguel da loja"]);
  expect(JSON.stringify(november)).not.toMatch(/amount|3200|320000/);
});

test("contrato a encerrar mostra só o fim", async () => {
  const { actor } = await createCompanyWith("ADMIN");
  const { id } = await addContract(actor);
  await decideContract(actor, id, { action: "ENCERRAR", version: 1, reason: "Mudança" }, now);
  expect(summary(await getMonthAgenda(actor, "2027-11", now))).toEqual([]);
  expect(summary(await getMonthAgenda(actor, "2027-12", now))).toEqual(["2027-12-31 FIM Aluguel da loja"]);
});

test("mês vazio indica a próxima data", async () => {
  const { actor } = await createCompanyWith("ADMIN");
  expect((await getMonthAgenda(actor, "2027-06", now)).nextDate).toBeNull();
  await addContract(actor);
  expect((await getMonthAgenda(actor, "2027-06", now)).nextDate).toBe("2027-11-01");
  expect((await getMonthAgenda(actor, "2027-11", now)).nextDate).toBe("2027-12-31");
  expect((await getMonthAgenda(actor, "2027-12", now)).nextDate).toBeNull();
});
