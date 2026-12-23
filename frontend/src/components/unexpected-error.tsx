"use client";

import { Button } from "@/components/ui/button";

export function UnexpectedError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div className="mx-auto grid w-full max-w-sm justify-items-start gap-4 px-5 py-12">
      <h1 className="text-2xl font-semibold">Algo deu errado</h1>
      <p>Verifique sua internet e tente de novo. Se continuar, volte em alguns minutos.</p>
      <Button className="h-11 px-5 text-base" onClick={() => retry()}>
        Tentar de novo
      </Button>
    </div>
  );
}
