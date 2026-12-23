import type { Role } from "@bancada/backend/domain/permissions";

type Props = { role?: Role; className?: string; children?: React.ReactNode };

/** Formulário simples de propósito: funciona até antes de o JavaScript carregar. */
export function DemoButton({ role = "DONO", className, children = "Entrar com a conta demo" }: Props) {
  return (
    <form action="/demonstracao/entrar" method="post">
      <button type="submit" name="papel" value={role} className={className}>
        {children}
      </button>
    </form>
  );
}
