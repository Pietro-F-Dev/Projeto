import { DEMO_COMPANY_ID } from "@vigente/backend/domain/demo";
import { DemoBanner } from "@/components/demo-banner";
import { LogoMark } from "@/components/logo";
import { MainNav } from "@/components/main-nav";
import { QuickSearch } from "@/components/quick-search";
import { SignOutButton } from "@/components/sign-out-button";
import { ThemeToggle } from "@/components/theme-toggle";
import { Toaster } from "@/components/toaster";
import { can } from "@vigente/backend/domain/permissions";
import { requireActor } from "@/lib/session";
import { getCompany } from "@vigente/backend/server/companies";

// O layout só desenha o menu. Cada página e ação confere o acesso por conta própria.
export default async function AppLayout({ children }: LayoutProps<"/">) {
  const actor = await requireActor();
  const company = await getCompany(actor);
  const links = [
    { href: "/painel", label: "Painel" },
    { href: "/contratos", label: "Contratos" },
    { href: "/agenda", label: "Agenda" },
    { href: "/relatorios", label: "Relatórios" },
    ...(can(actor.role, "team.manage") ? [{ href: "/equipe", label: "Equipe" }] : []),
    ...(can(actor.role, "company.manage") ? [{ href: "/empresa", label: "Empresa" }] : []),
  ];
  const pages = [
    ...links,
    { href: "/agenda/conectar", label: "Google Agenda e Outlook" },
    ...(can(actor.role, "contract.manage")
      ? [{ href: "/contratos/novo", label: "Novo contrato" }, { href: "/contratos/importar", label: "Importar planilha" }]
      : []),
  ];
  return (
    <>
      {actor.companyId === DEMO_COMPANY_ID && <DemoBanner role={actor.role} />}
      <header className="bg-pine text-white print:hidden">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-2">
          <p className="flex min-w-0 flex-1 items-center gap-2.5 font-semibold">
            <LogoMark className="size-6" />
            <span className="truncate">{company.name}</span>
          </p>
          <div className="flex items-center gap-1">
            <QuickSearch pages={pages} />
            <ThemeToggle />
            <SignOutButton />
          </div>
          <div className="w-full sm:order-1">
            <MainNav links={links} />
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">{children}</main>
      <Toaster />
    </>
  );
}
