import { cn } from "@/lib/utils";

const tones = { light: "bg-card", mint: "bg-mint", sky: "bg-sky", lemon: "bg-lemon" };

/** Quadro sobre o fundo menta. A cor acompanha a do gráfico que está dentro. */
export function Panel({ tone = "light", children }: { tone?: keyof typeof tones; children: React.ReactNode }) {
  return <div className={cn("min-w-0 rounded-xl p-5 sm:p-6", tones[tone])}>{children}</div>;
}
