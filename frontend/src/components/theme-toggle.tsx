"use client";

import { Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { THEME_KEY } from "@/lib/theme";

const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
const isDark = () => document.documentElement.classList.contains("dark");

function apply(dark: boolean) {
  document.documentElement.classList.toggle("dark", dark);
  try {
    localStorage.setItem(THEME_KEY, dark ? "escuro" : "claro");
  } catch {
    // Navegador sem armazenamento: vale só até fechar a página.
  }
  flushSync(() => listeners.forEach((listener) => listener()));
}

/** O tema novo se abre em círculo a partir do botão. */
export function ThemeToggle() {
  const dark = useSyncExternalStore(subscribe, isDark, () => false);

  function toggle(event: React.MouseEvent<HTMLButtonElement>) {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (still || !document.startViewTransition) return apply(!dark);
    const box = event.currentTarget.getBoundingClientRect();
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const root = document.documentElement;
    root.classList.add("theme-change");
    const transition = document.startViewTransition(() => apply(!dark));
    transition.ready
      .then(() =>
        root.animate(
          { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
          { duration: 500, easing: "ease-in-out", pseudoElement: "::view-transition-new(root)" },
        ),
      )
      .catch(() => {});
    transition.finished.finally(() => root.classList.remove("theme-change"));
  }

  const Icon = dark ? Sun : Moon;
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? "Usar tema claro" : "Usar tema escuro"}
      className="grid size-11 shrink-0 place-items-center rounded-lg text-white outline-none hover:bg-white/10 focus-visible:ring-3 focus-visible:ring-highlight"
    >
      <Icon key={String(dark)} aria-hidden="true" className="theme-icon size-5" />
    </button>
  );
}
