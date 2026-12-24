"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/** Link secreto recém-criado. Só aparece depois de um clique, então o navegador já existe aqui. */
export function CopyLink({ label, path }: { label: string; path: string }) {
  const id = useId();
  const [message, setMessage] = useState("");
  const link = `${window.location.origin}${path}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setMessage("Link copiado.");
    } catch {
      setMessage("Não foi possível copiar. Selecione o link e copie manualmente.");
    }
  }

  return (
    <div className="grid grid-cols-1 gap-2 rounded-md bg-accent p-4 text-accent-foreground">
      <Label htmlFor={id}>{label}</Label>
      <div className="flex flex-wrap gap-2">
        <Input
          id={id}
          readOnly
          value={link}
          onFocus={(event) => event.currentTarget.select()}
          className="h-11 min-w-0 flex-1 basis-56 bg-card text-base"
        />
        <Button type="button" variant="outline" className="h-11 px-4 text-base" onClick={copy}>
          Copiar link
        </Button>
      </div>
      <p className="text-sm">Guarde este link agora. Ele não será mostrado de novo.</p>
      <p role="status" className="text-sm font-medium empty:hidden">
        {message}
      </p>
    </div>
  );
}
