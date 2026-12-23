import type { Metadata } from "next";
import Link from "next/link";
import { SignUpForm } from "@/components/auth-forms";
import { NarrowPage } from "@/components/narrow-page";

export const metadata: Metadata = { title: "Criar conta" };

export default function SignUpPage() {
  return (
    <NarrowPage title="Crie sua conta" intro="Depois você cadastra a assistência e convida a equipe.">
      <SignUpForm />
      <p className="text-sm">
        Já tem conta?{" "}
        <Link href="/entrar" className="font-medium text-primary underline">
          Entrar
        </Link>
      </p>
    </NarrowPage>
  );
}
