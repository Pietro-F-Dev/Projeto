import { existsSync } from "node:fs";
import type { NextConfig } from "next";

// Os dois lados usam o mesmo .env, na pasta principal.
if (existsSync("../.env")) process.loadEnvFile("../.env");

const nextConfig: NextConfig = {
  // O backend é TypeScript puro; o Next compila junto com as telas.
  transpilePackages: ["@bancada/backend"],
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
