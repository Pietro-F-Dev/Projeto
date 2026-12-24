"use client";

import { Copy, Printer } from "lucide-react";
import { useState } from "react";
import { FormError } from "@/components/field";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { toast } from "@/lib/toast";

export function LetterEditor({ initial }: { initial: string }) {
  const [text, setText] = useState(initial);
  const [error, setError] = useState("");

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setError("");
      toast("Carta copiada.");
    } catch {
      setError("Não foi possível copiar. Selecione o texto e copie manualmente.");
    }
  }

  return (
    <>
      <div className="grid max-w-3xl grid-cols-1 gap-4 print:hidden">
        <div className="grid gap-1.5">
          <Label htmlFor="carta">Texto da carta</Label>
          <textarea
            id="carta"
            value={text}
            onChange={(event) => setText(event.currentTarget.value)}
            rows={22}
            aria-describedby="carta-dica"
            className="field-sizing-content min-h-96 w-full rounded-lg border border-input bg-card p-5 text-base leading-relaxed outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 sm:p-8"
          />
          <p id="carta-dica" className="text-sm text-muted-foreground">
            Suas mudanças valem só nesta tela: copie ou imprima antes de sair. Confira no contrato como o aviso deve ser
            enviado. Este modelo não substitui a orientação de um advogado.
          </p>
        </div>
        <FormError message={error} />
        <div className="flex flex-wrap gap-3">
          <Button type="button" className="h-11 px-5 text-base" onClick={copy}>
            <Copy aria-hidden="true" />
            Copiar texto
          </Button>
          <Button type="button" variant="outline" className="h-11 px-5 text-base" onClick={() => window.print()}>
            <Printer aria-hidden="true" />
            Imprimir
          </Button>
        </div>
      </div>
      {/* Um campo de texto corta o que não cabe ao imprimir. */}
      <p className="hidden leading-relaxed whitespace-pre-wrap text-black wrap-anywhere print:block">{text}</p>
    </>
  );
}
