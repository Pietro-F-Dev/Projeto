import { ThemeToggle } from "@/components/theme-toggle";
import { todayInSaoPaulo } from "@vigente/backend/domain/dates";
import type { Metadata } from "next";
import Link from "next/link";
import { DemoButton } from "@/components/demo-button";
import { DeadlineCalculator } from "@/components/home/deadline-calculator";
import { ReportPreview } from "@/components/home/report-preview";
import { Logo } from "@/components/logo";
import { Steps } from "@/components/home/steps";
import { YearBoard } from "@/components/home/year-board";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: { absolute: "Vigente: contratos e vencimentos para pequenas empresas" },
  description: "Saiba até quando dá para renovar, renegociar ou encerrar cada contrato da sua empresa.",
};

/** A calculadora parte do dia de hoje, então a página é refeita a cada hora. */
export const revalidate = 3600;

const wrap = "mx-auto w-full max-w-6xl px-5";
const big = "h-12 px-6 text-base";
const solid = cn(buttonVariants(), big);
const outline = cn(buttonVariants({ variant: "outline" }), big);

const plans = [
  {
    name: "Grátis",
    price: "0",
    audience: "Para sair da planilha.",
    items: ["2 pessoas", "15 contratos ativos", "Painel e prazos na agenda", "Histórico de decisões"],
  },
  {
    name: "Pro",
    price: "49",
    audience: "Para quem já tem um time.",
    items: ["10 pessoas", "150 contratos ativos", "Tudo do Grátis", "Relatórios e economia obtida"],
  },
  {
    name: "Empresa",
    price: "129",
    audience: "Para quem tem muitas áreas.",
    items: ["Pessoas sem limite", "Contratos sem limite", "Tudo do Pro"],
  },
];

const roles = [
  { role: "ADMIN", name: "Administrador", text: "Vê contratos, valores, relatórios e equipe. Convida pessoas por link." },
  { role: "GESTOR", name: "Gestor", text: "Cadastra contratos, acompanha prazos e registra cada decisão." },
  { role: "LEITOR", name: "Leitor", text: "Consulta prazos e histórico. Valores e documentos não aparecem." },
] as const;

const questions = [
  {
    question: "O que é a data limite?",
    answer:
      "É o último dia para avisar o fornecedor que você quer sair ou mudar algo. Se o contrato termina em 31/12 e pede 60 dias de aviso, ela é 01/11.",
  },
  {
    question: "O sistema me avisa por e-mail?",
    answer: "Ainda não. Hoje os prazos aparecem no painel e na agenda do sistema, e também no Google Agenda, no Outlook ou no iPhone.",
  },
  {
    question: "Preciso cadastrar tudo à mão?",
    answer: "Não. Você importa uma planilha com os contratos e confere cada linha antes de gravar.",
  },
  {
    question: "Posso levar meus dados embora?",
    answer: "Sim. Em Relatórios, o botão Baixar planilha traz todos os contratos em um arquivo que abre no Excel.",
  },
  {
    question: "A demonstração precisa de cadastro?",
    answer: "Não. Ela abre um café fictício com 25 contratos, e tudo volta ao começo todo dia.",
  },
];

const heading = "text-3xl font-semibold tracking-tight text-balance sm:text-4xl";
const onPine = "focus-visible:ring-highlight";

export default function HomePage() {
  return (
    <>
      <div className="bg-pine text-white">
        <header className={cn(wrap, "flex items-center justify-between gap-4 py-5")}>
          <Logo />
          <nav aria-label="Principal" className="flex items-center gap-1 sm:gap-3">
            <a href="#como-funciona" className="px-3 py-2.5 hover:underline max-sm:hidden">Como funciona</a>
            <a href="#planos" className="px-3 py-2.5 hover:underline">Planos</a>
            <Link href="/entrar" className="px-3 py-2.5 hover:underline">Entrar</Link>
            <ThemeToggle />
          </nav>
        </header>
        <section className={cn(wrap, "grid grid-cols-1 gap-12 pt-10 pb-16 sm:pt-16 sm:pb-24")}>
          <div className="grid grid-cols-1 items-end gap-x-14 gap-y-6 lg:grid-cols-[1.4fr_1fr]">
            <h1 className="text-5xl leading-[1.04] font-semibold tracking-tight text-balance sm:text-7xl">
              Saiba até quando dá para decidir.
            </h1>
            <div className="grid justify-items-start gap-6">
              <p className="max-w-[46ch] text-lg text-white/85">
                Todo contrato tem um dia para avisar que você vai sair, e ele chega antes do vencimento. A Vigente
                calcula essa data e mostra o que decidir primeiro.
              </p>
              <div className="flex flex-wrap gap-3">
                <DemoButton className={cn(solid, onPine, "bg-highlight text-pine hover:bg-highlight/85")} />
                <Link href="/cadastrar" className={cn(outline, onPine, "border-white/40 bg-transparent text-white hover:bg-white/10 hover:text-white")}>
                  Criar conta
                </Link>
              </div>
            </div>
          </div>
          <YearBoard />
        </section>
      </div>

      <main>
        <section id="como-funciona" className={cn(wrap, "grid scroll-mt-6 grid-cols-1 gap-10 py-20 sm:py-24")}>
          <h2 className={heading}>Do papel à decisão em três passos</h2>
          <Steps />
        </section>

        <section className="bg-card">
          <div className={cn(wrap, "grid grid-cols-1 gap-10 py-20 sm:py-24")}>
            <div className="grid gap-3">
              <h2 className={heading}>Qual é a sua data limite?</h2>
              <p className="text-lg text-muted-foreground">Teste com um contrato seu. Nada do que você digitar é enviado.</p>
            </div>
            <DeadlineCalculator today={todayInSaoPaulo()} />
          </div>
        </section>

        <section className={cn(wrap, "grid grid-cols-1 items-center gap-10 py-20 sm:py-24 lg:grid-cols-[1fr_1.9fr] lg:gap-14")}>
          <div className="grid gap-4">
            <h2 className={heading}>Veja para onde vai o dinheiro</h2>
            <p className="text-lg text-muted-foreground">
              Custo por mês, por categoria e por fornecedor, e quanto a empresa economizou ao negociar. Os números do
              gráfico são exemplos: troque de empresa para comparar.
            </p>
          </div>
          <ReportPreview />
        </section>

        <section className="bg-mint">
          <div className={cn(wrap, "grid grid-cols-1 gap-10 py-20 sm:py-24")}>
            <div className="grid gap-3">
              <h2 className={heading}>Cada pessoa vê o que precisa</h2>
              <p className="text-lg">Entre na demonstração com um dos três papéis e compare.</p>
            </div>
            <ul className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {roles.map(({ role, name, text }) => (
                <li key={role} className="flex flex-col gap-3 rounded-xl bg-card p-6">
                  <h3 className="text-lg font-semibold">{name}</h3>
                  <p className="mb-auto text-muted-foreground">{text}</p>
                  <DemoButton role={role} className={cn(buttonVariants({ variant: "outline" }), "mt-3 h-11 w-full px-4 text-base")}>
                    Entrar como {name.toLowerCase()}
                  </DemoButton>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="planos" className={cn(wrap, "grid scroll-mt-6 grid-cols-1 gap-10 py-20 sm:py-24")}>
          <div className="grid gap-3">
            <h2 className={heading}>Planos</h2>
            <p className="text-lg text-muted-foreground">
              As assinaturas ainda não abriram. Por enquanto, toda conta usa tudo sem custo e sem limite.
            </p>
          </div>
          <div className="grid grid-cols-1 items-stretch gap-4 md:grid-cols-3">
            {plans.map(({ name, price, audience, items }) => {
              const main = name === "Pro";
              return (
                <article key={name} className={cn("flex flex-col gap-6 rounded-xl p-7", main ? "bg-pine text-white" : "bg-card")}>
                  <div>
                    <h3 className="text-xl font-semibold">{name}</h3>
                    <p className={main ? "text-white/80" : "text-muted-foreground"}>{audience}</p>
                  </div>
                  <p className="flex items-baseline gap-1.5">
                    <span className={cn("text-5xl font-semibold tracking-tight", main && "text-highlight")}>R$ {price}</span>
                    <span className={main ? "text-white/80" : "text-muted-foreground"}>por mês</span>
                  </p>
                  <ul className="mb-auto grid gap-2.5">
                    {items.map((item) => (
                      <li key={item} className="flex gap-3">
                        <svg viewBox="0 0 20 20" aria-hidden="true" className={cn("mt-0.5 size-5 shrink-0", main ? "text-highlight" : "text-primary")}>
                          <path d="m4 10.5 4 4 8-9" fill="none" stroke="currentColor" strokeWidth="2.5" />
                        </svg>
                        {item}
                      </li>
                    ))}
                  </ul>
                  {name === "Grátis" ? (
                    <Link href="/cadastrar" className={outline}>Começar no Grátis</Link>
                  ) : (
                    <DemoButton className={cn(main ? cn(solid, onPine, "bg-highlight text-pine hover:bg-highlight/85") : outline, "w-full")}>
                      Conhecer na demonstração
                    </DemoButton>
                  )}
                </article>
              );
            })}
          </div>
        </section>

        <section className="bg-card">
          <div className={cn(wrap, "grid grid-cols-1 gap-10 py-20 sm:py-24 lg:grid-cols-[1fr_1.9fr] lg:gap-14")}>
            <h2 className={heading}>Perguntas comuns</h2>
            <div className="divide-y border-y">
              {questions.map(({ question, answer }) => (
                <details key={question} className="group">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-lg font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
                    {question}
                    <svg viewBox="0 0 20 20" aria-hidden="true" className="size-5 shrink-0 text-primary transition-transform group-open:rotate-45">
                      <path d="M10 3v14M3 10h14" stroke="currentColor" strokeWidth="2" />
                    </svg>
                  </summary>
                  <p className="max-w-[62ch] pb-5 text-muted-foreground">{answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-pine text-white">
        <div className={cn(wrap, "flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-10")}>
          <div className="grid gap-2">
            <Logo />
            <p className="text-white/80">Projeto de portfólio. A empresa da demonstração é fictícia.</p>
          </div>
          <div className="flex flex-wrap gap-x-6">
            <Link href="/privacidade" className="py-2.5 underline underline-offset-4">Privacidade</Link>
            <a href="https://github.com/Pietro-F-Dev/Vigente" className="py-2.5 underline underline-offset-4">
              Ver o código no GitHub
            </a>
          </div>
        </div>
      </footer>
    </>
  );
}
