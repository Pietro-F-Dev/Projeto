import { ViewTransition } from "react";

/** O mesmo elemento em duas páginas: ao navegar, ele desliza de um lugar ao outro. O nome é único por página. */
export function Morph({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <ViewTransition name={name} share="morph" default="none">
      {children}
    </ViewTransition>
  );
}
