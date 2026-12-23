import type { Metadata } from "next";
import Link from "next/link";
import { NarrowPage } from "@/components/narrow-page";

export const metadata: Metadata = { title: "Página não encontrada" };

export default function NotFound() {
  return (
    <NarrowPage title="Página não encontrada" intro="O endereço pode estar errado ou a página mudou de lugar.">
      <Link href="/" className="font-medium text-primary underline">
        Ir para o início
      </Link>
    </NarrowPage>
  );
}
