import { existsSync } from "node:fs";
import type { NextConfig } from "next";

// Os dois lados usam o mesmo .env, na pasta principal.
if (existsSync("../.env")) process.loadEnvFile("../.env");

// Se um código estranho entrasse numa página, não teria de onde baixar o resto nem para onde mandar
// os dados. O 'unsafe-inline' fica porque as páginas prontas do Next trazem código embutido.
const policy = [
  // Ninguém põe o site dentro de outro para enganar cliques, nem troca o destino dos formulários.
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  // O modo de desenvolvimento precisa de mais liberdade.
  ...(process.env.NODE_ENV === "production"
    ? ["default-src 'self'", "script-src 'self' 'unsafe-inline'", "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:"]
    : []),
];

const security = [
  { key: "Content-Security-Policy", value: policy.join("; ") },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Convites e agendas têm a chave no endereço, que não pode ir para outros sites.
  { key: "Referrer-Policy", value: "same-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  headers: async () => [{ source: "/:path*", headers: security }],
  poweredByHeader: false,
  // O backend é TypeScript puro; o Next compila junto com as telas.
  transpilePackages: ["@vigente/backend"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
