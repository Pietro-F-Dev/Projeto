import type { Metadata } from "next";
import Link from "next/link";
import { DemoButton } from "@/components/demo-button";
import { NarrowPage } from "@/components/narrow-page";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Demonstração" };

const notices: Record<string, string> = {
  conta: "Você já entrou com a sua conta. Saia dela no painel para abrir a demonstração.",
  indisponivel: "A demonstração não abriu agora. Tente de novo em um minuto.",
};

export default async function DemoPage({ searchParams }: PageProps<"/demonstracao">) {
  const { aviso } = await searchParams;
  const notice = typeof aviso === "string" ? notices[aviso] : undefined;
  const button = cn(buttonVariants({ variant: "outline" }), "h-11 w-full text-base");
  return (
    <NarrowPage
      title="Demonstração"
      intro="Uma assistência fictícia, com 25 ordens. Escolha com que papel quer entrar; dá para trocar depois."
    >
      {notice && (
        <p role="alert" className="rounded-md bg-accent p-4 text-accent-foreground">
          {notice}
        </p>
      )}
      {aviso === "conta" ? (
        <Link href="/painel" className={button}>
          Ir para o meu painel
        </Link>
      ) : (
        <div className="grid gap-3">
          <DemoButton role="DONO" className={button}>Entrar como dono</DemoButton>
          <DemoButton role="ATENDENTE" className={button}>Entrar como atendente</DemoButton>
          <DemoButton role="TECNICO" className={button}>Entrar como técnico</DemoButton>
        </div>
      )}
    </NarrowPage>
  );
}
