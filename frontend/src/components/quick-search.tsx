"use client";

import { situationLabels } from "@vigente/backend/domain/labels";
import { searchable } from "@vigente/backend/domain/text";
import { ArrowRight, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { quickSearchAction } from "@/app/(app)/quick-search-action";
import { cn } from "@/lib/utils";
import { CategoryIcon } from "./category-icon";
import { situationColors } from "./situation-badge";

type Found = Awaited<ReturnType<typeof quickSearchAction>>;
type Page = { href: string; label: string };

/** Vai direto a um contrato ou página, de qualquer tela. Também abre com Ctrl+K. */
export function QuickSearch({ pages }: { pages: Page[] }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<{ query: string; contracts: Found; failed?: boolean }>({ query: "", contracts: [] });
  const [active, setActive] = useState(0);

  const wanted = query.trim();
  const ready = found.query === wanted;

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== "k") return;
      event.preventDefault();
      if (!dialog.current?.open) dialog.current?.showModal();
      setOpen(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!wanted) return;
    // Espera a pessoa parar de digitar, e ignora respostas que chegam atrasadas.
    let current = true;
    const timer = setTimeout(async () => {
      try {
        const contracts = await quickSearchAction(wanted);
        if (current) setFound({ query: wanted, contracts });
      } catch {
        if (current) setFound({ query: wanted, contracts: [], failed: true });
      }
    }, 180);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [wanted]);

  const shownPages = pages.filter((page) => searchable(page.label).includes(searchable(wanted)));
  const contracts = wanted && ready ? found.contracts : [];
  const options = [
    ...contracts.map((contract) => ({ key: contract.id, href: `/contratos/${contract.id}`, contract })),
    ...shownPages.map((page) => ({ key: page.href, href: page.href, page })),
  ];
  const selected = Math.min(active, options.length - 1);

  function go(href: string) {
    dialog.current?.close();
    router.push(href);
  }

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      if (options.length) setActive((selected + step + options.length) % options.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      // Antes da resposta, Enter abriria uma página no lugar do contrato procurado.
      if (options[selected] && (ready || contracts.length === 0 && shownPages.length > 0)) go(options[selected].href);
    }
  }

  return (
    <>
      <button
        type="button"
        aria-label="Busca rápida"
        onClick={() => {
          dialog.current?.showModal();
          setOpen(true);
        }}
        className="flex h-11 items-center gap-2.5 rounded-lg px-3 text-white/85 outline-none hover:bg-white/10 hover:text-white focus-visible:ring-3 focus-visible:ring-highlight sm:bg-white/10 sm:pr-2 sm:hover:bg-white/15"
      >
        <Search aria-hidden="true" className="size-5 sm:size-4" />
        <span className="max-sm:hidden">Busca rápida</span>
        <kbd className="rounded bg-white/15 px-1.5 py-0.5 font-sans text-xs max-sm:hidden">Ctrl K</kbd>
      </button>
      <dialog
        ref={dialog}
        aria-label="Busca rápida"
        onClose={() => {
          setOpen(false);
          setQuery("");
          setActive(0);
        }}
        onClick={(event) => event.target === event.currentTarget && dialog.current?.close()}
        className="quick-search mx-auto mt-[12vh] w-[min(36rem,calc(100vw-2rem))] overflow-hidden rounded-xl bg-popover text-popover-foreground shadow-2xl backdrop:bg-pine/60"
      >
        {open && (
          <div className="grid grid-cols-1">
            <div className="flex items-center gap-3 border-b px-4">
              <Search aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
              <input
                autoFocus
                role="combobox"
                aria-label="Contrato, fornecedor ou página"
                aria-expanded="true"
                aria-controls="busca-rapida"
                aria-activedescendant={options[selected] ? `busca-rapida-${selected}` : undefined}
                placeholder="Contrato, fornecedor ou página"
                maxLength={100}
                value={query}
                onChange={(event) => {
                  setQuery(event.currentTarget.value);
                  setActive(0);
                }}
                onKeyDown={onKeyDown}
                className="h-14 min-w-0 flex-1 bg-transparent text-lg outline-none placeholder:text-muted-foreground"
              />
            </div>
            <ul id="busca-rapida" role="listbox" aria-label="Resultados" className="max-h-[50vh] overflow-y-auto p-2 empty:hidden">
              {options.map((option, i) => (
                <li
                  key={option.key}
                  id={`busca-rapida-${i}`}
                  role="option"
                  aria-selected={i === selected}
                  onPointerMove={() => setActive(i)}
                  onClick={() => go(option.href)}
                  className="flex min-h-12 cursor-pointer items-center gap-3 rounded-lg px-3 py-2 aria-selected:bg-mint"
                >
                  {"contract" in option ? (
                    <>
                      <CategoryIcon category={option.contract.category} className="size-5 text-primary" />
                      <span className="grid min-w-0 flex-1">
                        <span className="truncate font-medium">{option.contract.title}</span>
                        <span className="truncate text-sm text-muted-foreground">{option.contract.supplier}</span>
                      </span>
                      <span className="flex items-center gap-2 text-sm whitespace-nowrap">
                        <span aria-hidden="true" className={cn("size-2.5 rounded-full", situationColors[option.contract.situation])} />
                        {situationLabels[option.contract.situation]}
                      </span>
                    </>
                  ) : (
                    <>
                      <ArrowRight aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
                      {option.page.label}
                    </>
                  )}
                </li>
              ))}
            </ul>
            <p role="status" className="px-5 py-4 text-muted-foreground empty:hidden">
              {!wanted ? "" : !ready ? "Procurando…" : found.failed ? "A busca falhou. Tente de novo." : options.length === 0 ? "Nada encontrado." : ""}
            </p>
          </div>
        )}
      </dialog>
    </>
  );
}
