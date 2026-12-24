import type { Metadata } from "next";
import Link from "next/link";
import { SignUpForm } from "@/components/auth-forms";
import { NarrowPage } from "@/components/narrow-page";

export const metadata: Metadata = { title: "Criar conta" };

export default function SignUpPage() {
  return (
    <NarrowPage title="Crie sua conta" intro="Depois você cadastra a empresa e convida a equipe.">
      <SignUpForm />
      <p className="text-sm text-muted-foreground">
        Veja quais dados guardamos na{" "}
        <Link href="/privacidade" className="font-medium text-primary underline">página de privacidade</Link>.
      </p>
      <p className="text-sm">
        Já tem conta?{" "}
        <Link href="/entrar" className="font-medium text-primary underline">
          Entrar
        </Link>
      </p>
    </NarrowPage>
  );
}
