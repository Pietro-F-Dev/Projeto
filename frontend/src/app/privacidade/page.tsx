import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";

export const metadata: Metadata = {
  title: "Privacidade",
  description: "Quais dados a Vigente guarda, para que servem e como apagar.",
};

const sections = [
  {
    title: "O que é guardado",
    items: [
      "Da sua conta: nome, e-mail e a senha embaralhada, que ninguém consegue ler.",
      "Da empresa: nome, telefone, se você informar, e quem faz parte da equipe.",
      "Dos contratos: o que você cadastrar, como fornecedor, prazos, valores, notas, propostas e lembretes.",
      "De cada entrada: endereço de internet (IP) e navegador, para manter a sessão e barrar abusos, como tentar adivinhar senhas.",
    ],
  },
  {
    title: "Para que serve",
    items: [
      "Só para o sistema funcionar: abrir sua conta, calcular prazos e mostrar os contratos à sua equipe.",
      "Não há anúncios nem ferramentas que acompanham sua navegação. Os dados não são vendidos.",
    ],
  },
  {
    title: "Quem vê",
    items: [
      "As pessoas da sua equipe, conforme o papel. Quem é leitor não vê valores nem documentos.",
      "O responsável pelo projeto tem acesso técnico ao banco de dados, para manter o sistema no ar.",
      "Duas empresas hospedam o sistema: a Vercel, o site, e a Neon, o banco de dados.",
      "Quem tiver o link pessoal da sua agenda vê prazos, fornecedores e seus lembretes, sem valores. Você pode trocar o link quando quiser.",
    ],
  },
  {
    title: "No seu navegador",
    items: [
      "Um cookie mantém você conectado. Outros dois são de apoio: um mostra o aviso de que algo foi salvo, e outro lembra que você dispensou os primeiros passos.",
      "A escolha entre tema claro e escuro fica guardada só no seu aparelho.",
    ],
  },
  {
    title: "Como levar ou apagar",
    items: [
      "Para levar: em Relatórios, Baixar planilha traz todos os contratos.",
      "Para apagar a empresa e tudo dela: na página Empresa, em Excluir a empresa.",
      "Para apagar sua conta: em Minha conta. O que você escreveu no histórico de uma empresa que continua existindo fica sem seu nome.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <>
      <header className="bg-pine text-white">
        <div className="mx-auto flex w-full max-w-3xl items-center justify-between px-5 py-5">
          <Link href="/"><Logo /></Link>
          <ThemeToggle />
        </div>
      </header>
      <main className="mx-auto grid w-full max-w-3xl flex-1 content-start gap-10 px-5 py-12 sm:py-16">
        <div className="grid gap-4">
          <h1 className="text-4xl font-semibold tracking-tight">Privacidade</h1>
          <p className="text-lg text-muted-foreground">
            A Vigente é um projeto de portfólio, sem fins comerciais. Prefira dados fictícios. Se usar dados reais, é isto
            que acontece com eles.
          </p>
        </div>
        {sections.map(({ title, items }) => (
          <section key={title} className="grid gap-3">
            <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
            <ul className="grid list-disc gap-2 pl-5 marker:text-primary">
              {items.map((item) => <li key={item}>{item}</li>)}
            </ul>
          </section>
        ))}
        <section className="grid gap-3">
          <h2 className="text-xl font-semibold tracking-tight">Demonstração</h2>
          <p>O café fictício é compartilhado: outros visitantes veem o que for escrito ali, e tudo é refeito a cada dia.</p>
        </section>
        <p className="text-sm text-muted-foreground">
          Dúvidas? Abra uma questão no{" "}
          <a href="https://github.com/Pietro-F-Dev/Vigente/issues" className="font-medium text-primary underline underline-offset-4">GitHub do projeto</a>,
          sem colocar dados pessoais, porque ela é pública. Atualizado em 24/12/2026.
        </p>
      </main>
    </>
  );
}
