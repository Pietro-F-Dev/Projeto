"use client";

import { Building2, CalendarDays, ChartColumn, FileText, LayoutDashboard, Users, type LucideIcon } from "lucide-react";
import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const icons: Record<string, LucideIcon> = {
  "/painel": LayoutDashboard,
  "/contratos": FileText,
  "/agenda": CalendarDays,
  "/relatorios": ChartColumn,
  "/equipe": Users,
  "/empresa": Building2,
};

/** No computador, uma linha no topo. No celular, uma barra presa embaixo, ao alcance do polegar. */
export function MainNav({ links }: { links: { href: string; label: string }[] }) {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Principal"
      className="flex sm:gap-x-1 max-sm:fixed max-sm:inset-x-0 max-sm:bottom-0 max-sm:z-40 max-sm:border-t max-sm:border-white/15 max-sm:bg-pine max-sm:px-1 max-sm:pb-[env(safe-area-inset-bottom)]"
    >
      {links.map(({ href, label }) => {
        const current = pathname === href || pathname.startsWith(`${href}/`);
        const Icon = icons[href];
        return (
          <Link
            key={href}
            href={href}
            aria-current={current ? "page" : undefined}
            className="group rounded-md whitespace-nowrap text-white/75 outline-none hover:text-white focus-visible:ring-3 focus-visible:ring-highlight focus-visible:ring-inset aria-[current=page]:font-semibold aria-[current=page]:text-white max-sm:grid max-sm:h-16 max-sm:min-w-0 max-sm:flex-1 max-sm:content-center max-sm:justify-items-center max-sm:gap-1 max-sm:text-[0.6875rem] sm:px-3 sm:py-2.5 sm:first:pl-0"
          >
            {Icon && <Icon aria-hidden="true" className="size-5.5 group-aria-[current=page]:text-highlight sm:hidden" />}
            <span className="relative">
              {label}
              <Mark current={current} />
            </span>
          </Link>
        );
      })}
    </nav>
  );
}

/** Traço que cresce ao apontar e pulsa enquanto a página carrega. */
function Mark({ current }: { current: boolean }) {
  const { pending } = useLinkStatus();
  return (
    <span
      aria-hidden="true"
      className={cn(
        "absolute inset-x-0 -bottom-1.5 h-0.5 origin-left rounded-full transition-transform duration-300",
        current || pending ? "scale-x-100 bg-highlight" : "scale-x-0 bg-white/50 group-hover:scale-x-100",
        pending ? "animate-pulse" : "max-sm:hidden",
      )}
    />
  );
}
