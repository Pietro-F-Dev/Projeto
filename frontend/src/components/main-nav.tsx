"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export function MainNav({ links }: { links: { href: string; label: string }[] }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Principal" className={cn("flex flex-wrap gap-x-1", links.length > 5 && "max-sm:grid max-sm:grid-cols-3")}>
      {links.map(({ href, label }) => {
        const current = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-current={current ? "page" : undefined}
            className="group rounded-md px-3 py-2.5 whitespace-nowrap text-white/75 outline-none sm:first:pl-0! max-sm:pl-0! hover:text-white focus-visible:ring-3 focus-visible:ring-highlight aria-[current=page]:font-semibold aria-[current=page]:text-white max-sm:px-1.5 max-sm:text-sm"
          >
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
        pending && "animate-pulse",
      )}
    />
  );
}
