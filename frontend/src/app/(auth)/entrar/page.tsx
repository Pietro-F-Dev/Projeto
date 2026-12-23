import type { Metadata } from "next";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { SignInForm } from "@/components/auth-forms";
import { DemoButton } from "@/components/demo-button";
import { NarrowPage } from "@/components/narrow-page";

export const metadata: Metadata = { title: "Entrar" };

export default function SignInPage() {
  return (
    <NarrowPage title="Entre na sua conta" intro="Veja o que decidir primeiro.">
      <SignInForm />
      <p className="text-sm">
        Ainda não tem conta?{" "}
        <Link href="/cadastrar" className="font-medium text-primary underline">
          Criar conta
        </Link>
      </p>
      <div className="grid gap-3 border-t border-input/60 pt-6">
        <p className="text-sm text-muted-foreground">Só quer conhecer? Não precisa de cadastro.</p>
        <DemoButton className={cn(buttonVariants({ variant: "outline" }), "h-12 w-full text-base")} />
      </div>
    </NarrowPage>
  );
}
