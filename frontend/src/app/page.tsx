import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function HomePage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-8 px-5 py-16">
      <p className="font-heading text-lg font-bold text-primary">Bancada</p>
      <div className="grid gap-4">
        <h1 className="text-4xl font-bold text-balance sm:text-5xl">
          Cada conserto no lugar certo, da entrada à entrega.
        </h1>
        <p className="max-w-prose text-lg text-muted-foreground">
          Ordens de serviço para assistências técnicas de celulares e eletrônicos.
        </p>
      </div>
      <div className="flex flex-wrap gap-3">
        <Link href="/cadastrar" className={cn(buttonVariants(), "h-11 px-5 text-base")}>
          Criar conta
        </Link>
        <Link
          href="/entrar"
          className={cn(buttonVariants({ variant: "outline" }), "h-11 px-5 text-base")}
        >
          Entrar
        </Link>
      </div>
    </main>
  );
}
