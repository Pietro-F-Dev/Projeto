import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  { settings: { next: { rootDir: "frontend/" }, react: { version: "19" } } },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    "**/.next/**",
    "out/**",
    "build/**",
    "**/next-env.d.ts",
    "backend/src/generated/**",
    ".superpowers/**",
    "**/.local-db*/**",
    "**/test-results/**",
    "**/playwright-report/**",
  ]),
]);

export default eslintConfig;
