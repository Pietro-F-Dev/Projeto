import type { Metadata } from "next";
import Link from "next/link";
import { SignInForm } from "@/components/auth-forms";
import { NarrowPage } from "@/components/narrow-page";

export const metadata: Metadata = { title: "Entrar" };

export default function SignInPage() {
  return (
    <NarrowPage title="Entre na sua conta">
      <SignInForm />
      <p className="text-sm">
        Ainda não tem conta?{" "}
        <Link href="/cadastrar" className="font-medium text-primary underline">
          Criar conta
        </Link>
      </p>
    </NarrowPage>
  );
}
