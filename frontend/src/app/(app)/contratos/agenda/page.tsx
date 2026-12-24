import { DEMO_COMPANY_ID } from "@vigente/backend/domain/demo";
import { hasCalendarLink } from "@vigente/backend/server/calendar";
import type { Metadata } from "next";
import { Panel } from "@/components/panel";
import { buttonVariants } from "@/components/ui/button";
import { requireActor } from "@/lib/session";
import { cn } from "@/lib/utils";
import { CalendarLinkForm } from "./link-form";

export const metadata: Metadata = { title: "Prazos na agenda" };

const apps = [
  { name: "Google Agenda", steps: "No computador, em Outras agendas, clique em + e escolha De URL. Cole o link." },
  { name: "Outlook", steps: "Em Adicionar calendário, escolha Assinar da Web. Cole o link." },
  { name: "iPhone", steps: "No app Calendário, em Calendários, escolha Adicionar Assinatura. Cole o link." },
];

export default async function CalendarPage() {
  const actor = await requireActor();
  const active = await hasCalendarLink(actor);
  return (
    <div className="grid grid-cols-1 gap-6">
      <div className="grid max-w-[65ch] gap-2">
        <h1 className="text-2xl font-semibold">Prazos na agenda</h1>
        <p className="text-muted-foreground">
          Veja o último dia para decidir cada contrato junto dos seus compromissos.
        </p>
      </div>
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[1.6fr_1fr]">
        <Panel>
          <section className="grid grid-cols-1 gap-5">
            <div className="grid gap-1">
              <h2 className="text-lg font-semibold">Link que se atualiza sozinho</h2>
              <p className="text-muted-foreground">
                Contratos novos, renovados ou encerrados mudam na sua agenda. O aplicativo decide quando buscar as
                mudanças, e isso pode levar um dia.
              </p>
            </div>
            {actor.companyId === DEMO_COMPANY_ID ? (
              <p className="rounded-md bg-accent p-4 text-accent-foreground">
                O link é pessoal e fica desativado na demonstração. Para testar, baixe o arquivo.
              </p>
            ) : (
              <CalendarLinkForm active={active} />
            )}
            <dl className="grid gap-3 border-t pt-5">
              {apps.map(({ name, steps }) => (
                <div key={name}>
                  <dt className="font-medium">{name}</dt>
                  <dd className="text-muted-foreground">{steps}</dd>
                </div>
              ))}
            </dl>
            <p className="text-sm text-muted-foreground">
              Quem tiver o link vê nomes de contratos, fornecedores e datas, mas não valores. Ele para de funcionar se
              você sair da equipe.
            </p>
          </section>
        </Panel>
        <Panel tone="sky">
          <section className="grid justify-items-start gap-4">
            <div className="grid gap-1">
              <h2 className="text-lg font-semibold">Arquivo para importar</h2>
              <p>Leva os prazos de hoje para qualquer agenda. Mudanças futuras não entram.</p>
            </div>
            <a href="/contratos/agenda/baixar" download className={cn(buttonVariants({ variant: "outline" }), "h-11 px-5 text-base")}>
              Baixar arquivo
            </a>
          </section>
        </Panel>
      </div>
    </div>
  );
}
