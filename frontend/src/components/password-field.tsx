"use client";

import { useState } from "react";
import { Field } from "@/components/field";

type Props = Omit<React.ComponentProps<typeof Field>, "type" | "name" | "label"> & { name?: string; label?: string };

export function PasswordField({ name = "password", label = "Senha", ...props }: Props) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <Field {...props} name={name} label={label} type={visible ? "text" : "password"} className="h-12 bg-card pr-24 pl-3.5 text-base" />
      <button
        type="button"
        onClick={() => setVisible(!visible)}
        className="absolute -top-3 right-0 rounded-md px-1 py-3 text-sm leading-none font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring"
      >
        {visible ? "Ocultar" : "Mostrar"}
        <span className="sr-only"> senha</span>
      </button>
    </div>
  );
}
