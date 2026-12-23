export type Role = "DONO" | "ATENDENTE" | "TECNICO";

/** Quem está agindo. Sempre montado a partir da sessão, nunca do navegador. */
export type Actor = { userId: string; companyId: string; role: Role };

const everyone: readonly Role[] = ["DONO", "ATENDENTE", "TECNICO"];
const office: readonly Role[] = ["DONO", "ATENDENTE"];
const owner: readonly Role[] = ["DONO"];

const rolesByPermission = {
  "company.manage": owner,
  "team.manage": owner,
  "order.create": office,
  "customer.viewContact": office,
  "order.diagnose": everyone,
  "quote.manage": office,
  "money.view": office,
  "order.work": everyone,
  "order.sendToReturn": everyone,
  "quote.recordAnswer": office,
  "order.handOver": office,
} satisfies Record<string, readonly Role[]>;

export type Permission = keyof typeof rolesByPermission;

export function can(role: Role, permission: Permission): boolean {
  return rolesByPermission[permission].includes(role);
}
