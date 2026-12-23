"use client";

import { UnexpectedError } from "@/components/unexpected-error";
import "./globals.css";

// Usado só quando o próprio layout principal falha, por isso traz html e body.
export default function GlobalError(props: { error: unknown; retry: () => void }) {
  return (
    <html lang="pt-BR">
      <body>
        <title>Algo deu errado · Bancada</title>
        <UnexpectedError {...props} />
      </body>
    </html>
  );
}
