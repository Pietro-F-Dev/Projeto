import { expect, test } from "vitest";
import { can, type Permission, type Role } from "../../src/domain/permissions";

const allowed: Record<Permission, Role[]> = {
  "company.manage": ["ADMIN"],
  "team.manage": ["ADMIN"],
  "contract.manage": ["ADMIN", "GESTOR"],
  "contract.viewAmount": ["ADMIN", "GESTOR"],
};

for (const [permission, roles] of Object.entries(allowed))
  for (const role of ["ADMIN", "GESTOR", "LEITOR"] as Role[])
    test(`${role} / ${permission}`, () =>
      expect(can(role, permission as Permission)).toBe(roles.includes(role)));
