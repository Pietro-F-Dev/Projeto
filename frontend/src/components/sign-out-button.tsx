"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { FormError } from "@/components/field";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

export function SignOutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function signOut() {
    setPending(true);
    setFailed(false);
    const result = await authClient.signOut().catch(() => ({ error: true }));
    setPending(false);
    // Em computador compartilhado, fingir que saiu deixaria a conta aberta.
    if (result.error) return setFailed(true);
    router.push("/entrar");
    // Descarta as páginas guardadas da conta anterior.
    router.refresh();
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <Button variant="ghost" className="h-11 px-3 hover:bg-white/10 hover:text-white dark:hover:bg-white/10" disabled={pending} onClick={signOut}>
        Sair
      </Button>
      <span className="rounded-md bg-card px-2 has-[p:empty]:hidden">
        <FormError message={failed ? "Não foi possível sair. Tente de novo." : null} />
      </span>
    </span>
  );
}
