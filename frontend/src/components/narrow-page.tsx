import Link from "next/link";
import { Logo } from "@/components/logo";

type Props = { title: string; intro?: string; children?: React.ReactNode };

/** Login, cadastro, convite e outras telas de uma tarefa só. A folhinha aparece onde há espaço. */
export function NarrowPage({ title, intro, children }: Props) {
  return (
    <div className="grid flex-1 grid-cols-1 lg:grid-cols-2">
      <main className="flex flex-col px-5 py-6 sm:px-10">
        <Link href="/" className="w-fit py-2">
          <Logo />
        </Link>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-7 py-10">
          <div className="grid gap-2">
            <h1 className="text-3xl font-semibold tracking-tight text-balance wrap-anywhere sm:text-4xl">{title}</h1>
            {intro && <p className="text-muted-foreground">{intro}</p>}
          </div>
          {children}
        </div>
      </main>
      <div aria-hidden="true" className="grid place-items-center bg-pine p-10 text-white max-lg:hidden">
        <div className="grid justify-items-center gap-8">
          <div className="relative">
            <Leaf day={18} />
            <Leaf day={17} className="leaf-tear absolute inset-0 opacity-0" />
          </div>
          <p className="text-center text-lg text-white/80">
            Aluguel da loja
            <br />
            <span className="text-white">Último dia para avisar</span>
          </p>
        </div>
      </div>
    </div>
  );
}

function Leaf({ day, className = "" }: { day: number; className?: string }) {
  return (
    <div className={`w-64 overflow-hidden rounded-2xl text-center text-pine ${className}`}>
      <p className="bg-highlight py-3 text-xl font-semibold">agosto</p>
      <p className="bg-card pt-5 pb-8 text-card-foreground text-[9rem] leading-none font-semibold tracking-tighter tabular-nums">{day}</p>
    </div>
  );
}
