"use client";

import { Button } from "@/components/ui/button";

export function PrintButton() {
  return (
    <Button type="button" variant="outline" className="h-11 px-4 text-base" onClick={() => window.print()}>
      Imprimir
    </Button>
  );
}
