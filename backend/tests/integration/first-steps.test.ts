import { beforeEach, expect, test } from "vitest";
import { createCalendarLink } from "../../src/server/calendar";
import { getFirstSteps } from "../../src/server/first-steps";
import { createInvite } from "../../src/server/invites";
import { addContract, createCompanyWith, resetDb } from "./helpers";

beforeEach(resetDb);

const done = async (actor: Parameters<typeof getFirstSteps>[0]) =>
  (await getFirstSteps(actor)).filter((step) => step.done).map(({ id }) => id);

test("cada passo se conclui pelo uso", async () => {
  const { actor } = await createCompanyWith("ADMIN");
  expect(await getFirstSteps(actor)).toHaveLength(3);
  expect(await done(actor)).toEqual([]);
  await addContract(actor);
  await createInvite(actor, "LEITOR");
  await createCalendarLink(actor);
  expect(await done(actor)).toEqual(["contract", "team", "calendar"]);
});

test("cada papel só vê os passos que pode dar", async () => {
  const manager = await createCompanyWith("GESTOR");
  expect((await getFirstSteps(manager.actor)).map(({ id }) => id)).toEqual(["contract", "calendar"]);
  const reader = await createCompanyWith("LEITOR");
  expect(await getFirstSteps(reader.actor)).toEqual([]);
});
