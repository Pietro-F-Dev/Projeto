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

const wrap = "mx-auto w-full max-w-5xl px-5";
const big = "h-12 px-6 text-base";
const solid = cn(buttonVariants(), big);
const outline = cn(buttonVariants({ variant: "outline" }), big);

const plans = [
  {
    name: "Grátis",
    price: "0",
    audience: "Para sair da planilha.",
    items: ["2 pessoas", "15 contratos ativos", "Painel e datas limite", "Histórico de decisões"],
  },
  {
    name: "Pro",
    price: "49",
    audience: "Para quem já tem um time.",
    items: ["10 pessoas", "150 contratos ativos", "Tudo do Grátis", "Relatórios por ano e planilha"],
  },
  {
    name: "Empresa",
    price: "129",
    audience: "Para quem tem muitas áreas.",
    items: ["Pessoas sem limite", "Contratos sem limite", "Tudo do Pro"],
  },
];

export default function HomePage() {
  return (
    <>
      <header className={cn(wrap, "flex items-center justify-between gap-4 py-5")}>
        <p className="text-lg font-semibold">Vigente</p>
        <nav aria-label="Principal" className="flex items-center gap-1 sm:gap-3">
          <a href="#planos" className="px-3 py-2.5 hover:underline">Planos</a>
          <Link href="/entrar" className="px-3 py-2.5 hover:underline">Entrar</Link>
        </nav>
      </header>

      <main className={cn(wrap, "grid grid-cols-1 gap-28 pt-16 pb-28 sm:gap-36 sm:pt-24")}>
        <section className="grid grid-cols-1 gap-16">
          <div className="grid justify-items-start gap-6">
            <h1 className="max-w-[14ch] text-4xl leading-[1.08] font-semibold tracking-tight text-balance sm:text-6xl">
              Saiba até quando dá para decidir.
            </h1>
            <p className="max-w-[52ch] text-lg text-muted-foreground">
              Todo contrato tem um dia para avisar que você vai sair, e ele chega antes do vencimento. A Vigente
              calcula essa data e mostra o que decidir primeiro.
            </p>
            <div className="flex flex-wrap gap-3">
              <DemoButton className={solid} />
              <Link href="/cadastrar" className={outline}>Criar conta</Link>
            </div>
          </div>
          <YearPlanner />
        </section>

        <section className="grid grid-cols-1 gap-10">
          <div className="grid gap-2">
            <h2 className="text-3xl font-semibold tracking-tight">Qual é a sua data limite?</h2>
            <p className="text-muted-foreground">Teste com um contrato seu. Nada do que você digitar é enviado.</p>
          </div>
          <DeadlineCalculator today={todayInSaoPaulo()} />
        </section>

        <section id="planos" className="grid scroll-mt-10 grid-cols-1 gap-10">
          <div className="grid gap-2">
            <h2 className="text-3xl font-semibold tracking-tight">Planos</h2>
            <p className="text-muted-foreground">
              As assinaturas ainda não abriram. Por enquanto, toda conta usa tudo sem custo e sem limite.
            </p>
          </div>
          <div className="grid grid-cols-1 border-t md:grid-cols-3 md:divide-x">
            {plans.map(({ name, price, audience, items }) => (
              <article
                key={name}
                className="grid content-start gap-6 py-8 max-md:border-b md:px-8 md:first:pl-0 md:last:pr-0"
              >
                <div>
                  <h3 className="text-lg font-semibold">{name}</h3>
                  <p className="text-sm text-muted-foreground">{audience}</p>
                </div>
                <p className="flex items-baseline gap-1.5">
                  <span className="text-4xl font-semibold tracking-tight">R$ {price}</span>
                  <span className="text-muted-foreground">por mês</span>
                </p>
                <ul className="grid gap-2">
                  {items.map((item) => <li key={item}>{item}</li>)}
                </ul>
              </article>
            ))}
          </div>
          <Link href="/cadastrar" className={cn(solid, "justify-self-start")}>Começar no Grátis</Link>
        </section>
      </main>

      <footer className="border-t">
        <div className={cn(wrap, "flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-8 text-sm text-muted-foreground")}>
          <p>Vigente é um projeto de portfólio. A empresa da demonstração é fictícia.</p>
          <a href="https://github.com/Pietro-F-Dev/Projeto" className="py-2 underline underline-offset-4">
            Ver o código no GitHub
          </a>
        </div>
      </footer>
    </>
  );
}
