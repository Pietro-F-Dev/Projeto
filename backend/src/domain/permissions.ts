export type Role = "ADMIN" | "GESTOR" | "LEITOR";

/** Quem está agindo. Sempre montado a partir da sessão, nunca do navegador. */
export type Actor = { userId: string; companyId: string; role: Role };

const admin: readonly Role[] = ["ADMIN"];
const managers: readonly Role[] = ["ADMIN", "GESTOR"];

const rolesByPermission = {
  "company.manage": admin,
  "team.manage": admin,
  /** Cadastrar, editar, anotar e decidir. */
  "contract.manage": managers,
  /** Valores e link do documento, que também mostra os valores. */
  "contract.viewAmount": managers,
} satisfies Record<string, readonly Role[]>;

export type Permission = keyof typeof rolesByPermission;

export function can(role: Role, permission: Permission): boolean {
  return rolesByPermission[permission].includes(role);
}
