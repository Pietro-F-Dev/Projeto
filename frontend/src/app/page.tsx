import { todayInSaoPaulo } from "@vigente/backend/domain/dates";
import type { Metadata } from "next";
import Link from "next/link";
import { DemoButton } from "@/components/demo-button";
import { DeadlineCalculator } from "@/components/home/deadline-calculator";
import { YearPlanner } from "@/components/home/year-planner";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: { absolute: "Vigente: contratos e vencimentos para pequenas empresas" },
  description: "Saiba até quando dá para renovar, renegociar ou encerrar cada contrato da sua empresa.",
};

/** A calculadora parte do dia de hoje, então a página é refeita a cada hora. */
export const revalidate = 3600;

const wrap = "mx-auto w-full max-w-6xl px-5";
const big = "h-12 rounded-md px-6 text-base font-semibold";
const solid = cn(buttonVariants(), big);
const outline = cn(buttonVariants({ variant: "outline" }), big, "border-input");

const roles = [
  {
    role: "ADMIN",
    name: "Administrador",
    text: "Vê tudo: contratos, valores, equipe e dados da empresa. Convida pessoas por link.",
    action: "Entrar como administrador",
  },
  {
    role: "GESTOR",
    name: "Gestor",
    text: "Cadastra contratos, acompanha os prazos e registra cada decisão com o motivo.",
    action: "Entrar como gestor",
  },
  {
    role: "LEITOR",
    name: "Leitor",
    text: "Consulta prazos e histórico. Valores e documentos não aparecem para ele.",
    action: "Entrar como leitor",
  },
] as const;

export default function HomePage() {
  return (
    <>
      <header className={cn(wrap, "flex items-center justify-between gap-4 py-4")}>
        <p className="font-heading text-2xl font-extrabold [font-stretch:115%]">Vigente</p>
        <nav aria-label="Principal" className="flex items-center gap-1 font-medium sm:gap-3">
          <a href="#calculadora" className="px-3 py-2.5 hover:underline max-sm:hidden">Calculadora</a>
          <a href="#planos" className="px-3 py-2.5 hover:underline">Planos</a>
          <Link href="/entrar" className="px-3 py-2.5 hover:underline">Entrar</Link>
        </nav>
      </header>

      <main>
        <section className={cn(wrap, "grid grid-cols-1 gap-10 pt-8 pb-20 lg:pt-12")}>
          <div className="grid grid-cols-1 items-end gap-x-14 gap-y-6 lg:grid-cols-[1.5fr_1fr]">
            <h1 className="text-5xl leading-none font-extrabold text-balance sm:text-6xl xl:text-7xl">
              Saiba até quando dá para decidir.
            </h1>
            <div className="grid justify-items-start gap-5">
              <p className="max-w-[46ch] text-lg">
                Todo contrato tem um dia para avisar que você vai sair, e ele chega antes do vencimento. A Vigente
                calcula essa data e mostra o que decidir primeiro.
              </p>
              <div className="flex flex-wrap gap-3">
                <DemoButton className={solid} />
                <Link href="/cadastrar" className={outline}>Criar conta</Link>
              </div>
            </div>
          </div>
          <YearPlanner />
        </section>

        <section id="calculadora" className="scroll-mt-6 border-y bg-card">
          <div className={cn(wrap, "grid grid-cols-1 gap-10 py-20")}>
            <div className="grid gap-3">
              <h2 className="text-4xl font-bold text-balance">Qual é a sua data limite?</h2>
              <p className="max-w-[60ch] text-lg text-muted-foreground">
                Escolha um exemplo ou use os números de um contrato seu. Nada do que você digitar aqui é enviado.
              </p>
            </div>
            <DeadlineCalculator today={todayInSaoPaulo()} />
          </div>
        </section>

        <section className={cn(wrap, "grid grid-cols-1 gap-10 py-20 lg:grid-cols-[1fr_1.6fr] lg:gap-16")}>
          <div className="grid content-start gap-3">
            <h2 className="text-4xl font-bold text-balance">Cada pessoa vê o que precisa</h2>
            <p className="max-w-[48ch] text-lg text-muted-foreground">
              A demonstração é um café fictício com 25 contratos e não pede cadastro. Entre com um dos três papéis
              e compare.
            </p>
          </div>
          <ul className="divide-y border-y">
            {roles.map(({ role, name, text, action }) => (
              <li key={role} className="grid items-center gap-x-6 gap-y-3 py-6 sm:grid-cols-[10rem_1fr] xl:grid-cols-[10rem_1fr_auto]">
                <h3 className="text-xl font-bold">{name}</h3>
                <p className="max-w-[52ch]">{text}</p>
                <DemoButton
                  role={role}
                  className={cn(buttonVariants({ variant: "outline" }), "h-11 border-input px-4 text-base sm:max-xl:col-start-2")}
                >
                  {action}
                </DemoButton>
              </li>
            ))}
          </ul>
        </section>

        <section id="planos" className="scroll-mt-6 border-t bg-card">
          <div className={cn(wrap, "grid grid-cols-1 gap-8 py-20")}>
            <div className="grid gap-3">
              <h2 className="text-4xl font-bold">Planos</h2>
              <p className="max-w-[60ch] text-lg text-muted-foreground">
                As assinaturas ainda não abriram. Por enquanto, toda conta usa o sistema sem custo e sem limite.
              </p>
            </div>
            <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-[1fr_1.35fr]">
              <article className="grid gap-6 rounded-md border border-input p-7">
                <div>
                  <h3 className="text-2xl font-bold">Grátis</h3>
                  <p className="text-muted-foreground">Para sair da planilha.</p>
                </div>
                <Price value="0" />
                <Features items={["2 pessoas na equipe", "15 contratos ativos", "Painel, decisões e histórico completos"]} />
                <Link href="/cadastrar" className={outline}>Começar no Grátis</Link>
              </article>
              <article className="grid gap-6 rounded-md bg-accent p-7 text-accent-foreground md:p-9">
                <div>
                  <h3 className="text-2xl font-bold">Pro</h3>
                  <p>Para quem tem muitos fornecedores e mais gente decidindo.</p>
                </div>
                <Price value="49" large />
                <Features
                  items={[
                    "Equipe sem limite de pessoas",
                    "Contratos sem limite",
                    "Tudo do Grátis",
                    "Ao voltar para o Grátis, nenhum dado se perde",
                  ]}
                />
                <DemoButton className={cn(solid, "w-full")}>Conhecer na demonstração</DemoButton>
              </article>
            </div>
          </div>
        </section>

        <section className="border-t">
          <div className={cn(wrap, "grid grid-cols-1 gap-10 py-20 md:grid-cols-2 md:gap-16")}>
            <div className="grid content-start gap-4">
              <h2 className="text-3xl font-bold">O que já funciona</h2>
              <Features
                items={[
                  "Data limite calculada pelo fim e pelos dias de aviso",
                  "Renovar, renegociar ou encerrar, com motivo e autor",
                  "Linha do tempo de 12 meses e valor comprometido por mês",
                  "Períodos anteriores guardados a cada renovação",
                ]}
              />
            </div>
            <div className="grid content-start gap-4">
              <h2 className="text-3xl font-bold">O que vem a seguir</h2>
              <ul className="grid gap-3 text-muted-foreground">
                <li>Aviso por e-mail antes de cada data limite</li>
                <li>Envio do arquivo do contrato</li>
                <li>Assinatura do plano Pro</li>
              </ul>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-primary text-primary-foreground">
        <div className={cn(wrap, "flex flex-wrap items-center justify-between gap-6 py-10")}>
          <div>
            <p className="font-heading text-xl font-bold">Vigente</p>
            <p>Projeto de portfólio. A empresa e os fornecedores da demonstração são fictícios.</p>
          </div>
          <a href="https://github.com/Pietro-F-Dev/Projeto" className="py-2.5 font-medium underline">
            Ver o código no GitHub
          </a>
        </div>
      </footer>
    </>
  );
}

function Price({ value, large = false }: { value: string; large?: boolean }) {
  return (
    <p className="flex items-baseline gap-2">
      <span className="text-xl font-semibold">R$</span>
      <span className={cn("font-heading leading-none font-bold tabular-nums", large ? "text-8xl" : "text-6xl")}>
        {value}
      </span>
      <span>por mês</span>
    </p>
  );
}

function Features({ items }: { items: string[] }) {
  return (
    <ul className="grid gap-3">
      {items.map((item) => (
        <li key={item} className="flex gap-3">
          <svg viewBox="0 0 20 20" aria-hidden="true" className="mt-0.5 size-5 shrink-0">
            <path d="m4 10.5 4 4 8-9" fill="none" stroke="currentColor" strokeWidth="2.5" />
          </svg>
          {item}
        </li>
      ))}
    </ul>
  );
}
