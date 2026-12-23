"use client";

import { useState, useTransition } from "react";
import { FormError } from "@/components/field";
import { Button } from "@/components/ui/button";
import type { ActionState } from "@/lib/action-state";

export function ConfirmButton({
  action,
  question,
  label,
  description,
}: {
  action: () => Promise<ActionState>;
  question: string;
  label: string;
  description: string;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  return (
    <div className="grid justify-items-end gap-1">
      <Button
        variant="destructive"
        className="h-10 px-3"
        aria-label={description}
        disabled={pending}
        onClick={() => {
          if (!window.confirm(question)) return;
          startTransition(async () => setError((await action()).error));
        }}
      >
        {label}
      </Button>
      <FormError message={error} />
    </div>
  );
}
