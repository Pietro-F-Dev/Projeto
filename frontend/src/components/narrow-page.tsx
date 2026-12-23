import Link from "next/link";

/** Página estreita usada em login, convite e criação de empresa. */
export function NarrowPage({
  title,
  intro,
  children,
}: {
  title: string;
  intro?: string;
  children?: React.ReactNode;
}) {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 px-5 py-12">
      <Link href="/" className="font-heading text-lg font-bold text-primary">
        Bancada
      </Link>
      <div className="grid gap-2">
        <h1 className="text-3xl font-bold wrap-anywhere">{title}</h1>
        {intro && <p className="text-muted-foreground">{intro}</p>}
      </div>
      {children}
    </main>
  );
}
