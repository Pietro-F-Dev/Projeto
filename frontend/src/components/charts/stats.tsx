import { cn } from "@/lib/utils";

const tones = {
  pine: "bg-pine text-white",
  mint: "bg-mint",
  lemon: "bg-lemon text-accent-foreground",
  blush: "bg-blush",
};

type Item = { label: string; value: string; note?: string; tone: keyof typeof tones };

/** Números de resumo. A cor de cada quadro repete o significado usado no resto do sistema. */
export function Stats({ items }: { items: Item[] }) {
  return (
    <dl className="grid grid-cols-2 gap-3 sm:gap-4 lg:auto-cols-fr lg:grid-flow-col lg:grid-cols-none">
      {items.map(({ label, value, note, tone }) => (
        <div key={label} className={cn("grid content-start gap-1 rounded-xl p-4 sm:p-5", tones[tone])}>
          <dt className="text-sm opacity-85">{label}</dt>
          <dd className="text-2xl font-semibold tracking-tight sm:text-3xl">{value}</dd>
          {note && <dd className="text-sm opacity-85">{note}</dd>}
        </div>
      ))}
    </dl>
  );
}
