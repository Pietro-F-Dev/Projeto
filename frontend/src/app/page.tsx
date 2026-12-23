import type { Metadata } from "next";
import Link from "next/link";
import { DemoButton } from "@/components/demo-button";
import { HeroBench } from "@/components/home/hero-bench";
import { ServiceExamples } from "@/components/home/service-examples";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import "./home.css";

export const metadata: Metadata = {
  title: { absolute: "Bancada: ordens de serviço para assistências técnicas" },
  description: "Entrada, diagnóstico, conserto e entrega de celulares e eletrônicos, com histórico de cada passo.",
};

const wrap = "mx-auto w-full max-w-6xl px-5";
const big = "h-12 rounded-md px-6 text-base font-semibold";
const amber = cn(
  buttonVariants(),
  big,
  "bg-accent text-accent-foreground hover:bg-accent/85 focus-visible:ring-accent/60",
);
const onMat = cn(
  buttonVariants({ variant: "outline" }),
  big,
  "border-white/45 bg-transparent text-white hover:bg-white/10 hover:text-white",
);

const roles = [
  {
    role: "DONO",
    name: "Dono",
    text: "Vê tudo: ordens, equipe e dados da empresa. Convida pessoas por link e define o papel de cada uma.",
    action: "Entrar como dono",
  },
  {
    role: "ATENDENTE",
    name: "Atendente",
    text: "Abre a ordem no balcão, encontra o cliente pelo telefone e registra a entrega.",
    action: "Entrar como atendente",
  },
  {
    role: "TECNICO",
    name: "Técnico",
    text: "Escreve o diagnóstico e avança o conserto. O telefone do cliente não aparece para ele.",
    action: "Entrar como técnico",
  },
] as const;

export default function HomePage() {
  return (
    <>
      <div className="mat overflow-hidden">
        <div className="mat-ruler" />
        <header className={cn(wrap, "flex items-center justify-between gap-4 py-4")}>
          <p className="font-heading text-2xl font-bold">Bancada</p>
          <nav aria-label="Principal" className="flex items-center gap-1 font-medium sm:gap-3">
            <a href="#servicos" className="px-3 py-2.5 hover:underline max-sm:hidden">Serviços</a>
            <a href="#planos" className="px-3 py-2.5 hover:underline">Planos</a>
            <Link href="/entrar" className="px-3 py-2.5 hover:underline">Entrar</Link>
          </nav>
        </header>
        <div className={cn(wrap, "grid grid-cols-1 items-center gap-10 pt-8 pb-16 lg:grid-cols-[1.05fr_1fr] lg:pt-10 lg:pb-20")}>
          <div className="grid justify-items-start gap-6">
            <h1 className="text-5xl leading-[1.02] font-bold text-balance sm:text-6xl xl:text-7xl">
              Cada conserto no lugar certo, da entrada à entrega.
            </h1>
            <p className="max-w-[46ch] text-lg text-white/85">
              A Bancada organiza as ordens de serviço da sua assistência técnica: o que chegou, com quem está,
              o que falta e quem fez cada coisa.
            </p>
            <div className="flex flex-wrap gap-3">
              <DemoButton className={amber} />
              <Link href="/cadastrar" className={onMat}>Criar conta</Link>
            </div>
            <p className="text-white/75">A demonstração abre com 25 ordens fictícias e não pede cadastro.</p>
          </div>
          <HeroBench />
        </div>
      </div>

      <main>
        <section id="servicos" className={cn(wrap, "grid scroll-mt-6 grid-cols-1 gap-8 py-20")}>
          <div className="grid gap-3">
            <h2 className="text-4xl font-bold text-balance">Veja um conserto por dentro</h2>
            <p className="max-w-[60ch] text-lg text-muted-foreground">
              Escolha um serviço para acompanhar a troca e ver um exemplo de orçamento. Cada assistência define
              os próprios valores.
            </p>
          </div>
          <ServiceExamples />
        </section>

        <section className="border-y bg-card">
          <div className={cn(wrap, "grid grid-cols-1 gap-10 py-20 lg:grid-cols-[1fr_1.6fr] lg:gap-16")}>
            <div className="grid content-start gap-3">
              <h2 className="text-4xl font-bold text-balance">Cada pessoa vê o que precisa</h2>
              <p className="max-w-[48ch] text-lg text-muted-foreground">
                Entre na demonstração com um dos três papéis e compare. Dá para trocar lá dentro.
              </p>
            </div>
            <ul className="divide-y border-y">
              {roles.map(({ role, name, text, action }) => (
                <li key={role} className="grid items-center gap-x-6 gap-y-3 py-6 sm:grid-cols-[7rem_1fr_auto]">
                  <h3 className="text-2xl font-bold">{name}</h3>
                  <p className="max-w-[52ch]">{text}</p>
                  <DemoButton
                    role={role}
                    className={cn(buttonVariants({ variant: "outline" }), "h-11 px-4 text-base")}
                  >
                    {action}
                  </DemoButton>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="planos" className={cn(wrap, "grid scroll-mt-6 grid-cols-1 gap-8 py-20")}>
          <div className="grid gap-3">
            <h2 className="text-4xl font-bold">Planos</h2>
            <p className="max-w-[60ch] text-lg text-muted-foreground">
              Comece sem pagar e mude quando a oficina crescer. As assinaturas ainda não abriram: por
              enquanto, toda conta usa o sistema sem custo.
            </p>
          </div>
          <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-[1fr_1.35fr]">
            <article className="grid gap-6 rounded-lg border bg-card p-7">
              <div>
                <h3 className="text-2xl font-bold">Grátis</h3>
                <p className="text-muted-foreground">Para quem trabalha sozinho ou em dupla.</p>
              </div>
              <Price value="0" />
              <Features items={["2 pessoas na equipe", "30 ordens novas por mês", "Painel, busca e histórico completos"]} />
              <Link
                href="/cadastrar"
                className={cn(buttonVariants({ variant: "outline" }), big)}
              >
                Começar no Grátis
              </Link>
            </article>
            <article className="mat grid gap-6 overflow-hidden rounded-lg p-7 md:p-9">
              <div>
                <h3 className="text-2xl font-bold">Pro</h3>
                <p className="text-white/80">Para a assistência com balcão e bancada cheios.</p>
              </div>
              <Price value="49" large />
              <Features
                items={[
                  "Equipe sem limite de pessoas",
                  "Ordens sem limite",
                  "Tudo do Grátis",
                  "Ao voltar para o Grátis, nenhum dado se perde",
                ]}
              />
              <DemoButton className={cn(amber, "w-full")}>Conhecer na demonstração</DemoButton>
            </article>
          </div>
        </section>

        <section className="border-t bg-card">
          <div className={cn(wrap, "grid grid-cols-1 gap-10 py-20 md:grid-cols-2 md:gap-16")}>
            <div className="grid content-start gap-4">
              <h2 className="text-3xl font-bold">O que já funciona</h2>
              <Features
                items={[
                  "Entrada do aparelho, com cliente reconhecido pelo telefone",
                  "Etapas, responsável, diagnóstico e notas internas",
                  "Histórico com autor e hora de cada mudança",
                  "Painel por etapa e busca, no computador e no celular",
                ]}
              />
            </div>
            <div className="grid content-start gap-4">
              <h2 className="text-3xl font-bold">O que vem a seguir</h2>
              <ul className="grid gap-3 text-muted-foreground">
                <li>Orçamento com peças e mão de obra</li>
                <li>Link para o cliente acompanhar e aprovar pelo celular</li>
                <li>Mensagem pronta para enviar no WhatsApp</li>
                <li>Fotos do aparelho na entrada</li>
              </ul>
            </div>
          </div>
        </section>
      </main>

      <footer className="mat">
        <div className="mat-ruler" />
        <div className={cn(wrap, "flex flex-wrap items-center justify-between gap-6 py-10")}>
          <div>
            <p className="font-heading text-xl font-bold">Bancada</p>
            <p className="text-white/80">Projeto de portfólio, com empresas e clientes fictícios na demonstração.</p>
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
