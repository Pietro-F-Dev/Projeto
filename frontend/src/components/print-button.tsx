"use client";

import { Printer } from "lucide-react";
import { onPineButton } from "./page-header";

export function PrintButton() {
  return (
    <button type="button" className={onPineButton} onClick={() => window.print()}>
      <Printer aria-hidden="true" />
      Imprimir
    </button>
  );
}
