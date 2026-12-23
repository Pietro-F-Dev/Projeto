import { expect, test } from "vitest";
import { can, type Permission, type Role } from "../../src/domain/permissions";

const allowed: Record<Permission, Role[]> = {
  "company.manage": ["DONO"],
  "team.manage": ["DONO"],
  "order.create": ["DONO", "ATENDENTE"],
  "customer.viewContact": ["DONO", "ATENDENTE"],
  "order.diagnose": ["DONO", "ATENDENTE", "TECNICO"],
  "quote.manage": ["DONO", "ATENDENTE"],
  "money.view": ["DONO", "ATENDENTE"],
  "order.work": ["DONO", "ATENDENTE", "TECNICO"],
  "order.sendToReturn": ["DONO", "ATENDENTE", "TECNICO"],
  "quote.recordAnswer": ["DONO", "ATENDENTE"],
  "order.handOver": ["DONO", "ATENDENTE"],
};

for (const [permission, roles] of Object.entries(allowed))
  for (const role of ["DONO", "ATENDENTE", "TECNICO"] as Role[])
    test(`${role} / ${permission}`, () =>
      expect(can(role, permission as Permission)).toBe(roles.includes(role)));
