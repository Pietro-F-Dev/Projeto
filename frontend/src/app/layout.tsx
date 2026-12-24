import type { Metadata } from "next";
import { Archivo } from "next/font/google";
import { themeScript } from "@/lib/theme";
import "./globals.css";

const body = Archivo({ variable: "--font-body", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Vigente", template: "%s · Vigente" },
  description: "Contratos e vencimentos sem surpresa para pequenas empresas.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${body.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
