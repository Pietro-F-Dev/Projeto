"use client";

import { useActionState } from "react";
import { FormError } from "@/components/field";
import { Button } from "@/components/ui/button";
import { acceptInviteAction } from "./actions";

export function AcceptInviteForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(() => acceptInviteAction(token), {});
  return (
    <form action={action} className="grid gap-4">
      <FormError message={state.error} />
      <Button type="submit" className="h-11 text-base" disabled={pending}>
        {pending ? "Entrando na equipe…" : "Entrar na equipe"}
      </Button>
    </form>
  );
}
