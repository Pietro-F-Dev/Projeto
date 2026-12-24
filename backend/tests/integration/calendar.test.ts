import { beforeEach, expect, test } from "vitest";
import { DEMO_COMPANY_ID } from "../../src/domain/demo";
import type { Actor } from "../../src/domain/permissions";
import { createCalendarLink, exportCalendar, getCalendarFeed, hasCalendarLink, revokeCalendarLink } from "../../src/server/calendar";
import { decideContract } from "../../src/server/contracts";
import { prisma } from "../../src/server/db";
import { removeMember } from "../../src/server/team";
import { addContract, createCompanyWith, joinCompany, resetDb } from "./helpers";

beforeEach(resetDb);
const now = new Date("2027-06-10T15:00:00Z");
const site = "https://exemplo.test";

test("o link mostra só as datas limite da própria empresa, sem valores", async () => {
  const { actor } = await createCompanyWith("ADMIN");
  const { actor: other } = await createCompanyWith("ADMIN");
  const rent = await addContract(actor);
  await addContract(actor, { title: "Antigo", startsOn: "2026-01-01", endsOn: "2026-12-31" });
  const ending = await addContract(actor, { title: "Telefone" });
  await decideContract(actor, ending.id, { action: "ENCERRAR", version: 1, reason: "Sem uso" }, now);
  await addContract(other, { title: "Segredo alheio" });

  const { token } = await createCalendarLink(actor);
  const feed = (await getCalendarFeed(token, site, now))!.replaceAll("\r\n ", "");
  expect(feed).toContain("SUMMARY:Decidir: Aluguel da loja");
  expect(feed).toContain("DTSTART;VALUE=DATE:20271101");
  expect(feed).toContain(`${site}/contratos/${rent.id}`);
  for (const hidden of ["Antigo", "Telefone", "Segredo alheio", "3.200", "3200"]) expect(feed).not.toContain(hidden);
  expect(await exportCalendar(actor, site, now)).toContain("BEGIN:VEVENT");
});

test("o banco não guarda o código, e um link novo cancela o anterior", async () => {
  const { actor } = await createCompanyWith("LEITOR");
  expect(await hasCalendarLink(actor)).toBe(false);
  const first = await createCalendarLink(actor);
  const second = await createCalendarLink(actor);
  expect(JSON.stringify(await prisma.membership.findMany())).not.toContain(second.token);
  expect(await getCalendarFeed(first.token, site, now)).toBeNull();
  expect(await getCalendarFeed(second.token, site, now)).not.toBeNull();
  expect(await hasCalendarLink(actor)).toBe(true);
  await revokeCalendarLink(actor);
  expect(await getCalendarFeed(second.token, site, now)).toBeNull();
  expect(await getCalendarFeed("", site, now)).toBeNull();
});

test("quem sai da equipe perde o link na hora", async () => {
  const { actor: admin } = await createCompanyWith("ADMIN");
  const user = await joinCompany(admin, "GESTOR");
  const { token } = await createCalendarLink({ ...admin, userId: user.id, role: "GESTOR" });
  await removeMember(admin, user.id);
  expect(await getCalendarFeed(token, site, now)).toBeNull();
});

test("na demonstração, o link pessoal fica desativado", async () => {
  const actor: Actor = { userId: "demo-admin", companyId: DEMO_COMPANY_ID, role: "ADMIN" };
  await expect(createCalendarLink(actor)).rejects.toMatchObject({ code: "FORBIDDEN" });
});
