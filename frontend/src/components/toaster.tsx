"use client";

import { usePathname } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { FLASH_COOKIE, flashes } from "@/lib/flash";
import { toast, toastStore } from "@/lib/toast";

export function Toaster() {
  const toasts = useSyncExternalStore(toastStore.subscribe, toastStore.get, toastStore.getOnServer);
  const pathname = usePathname();

  useEffect(() => {
    const code = document.cookie.match(new RegExp(`(?:^|; )${FLASH_COOKIE}=(\\w+)`))?.[1];
    if (!code) return;
    document.cookie = `${FLASH_COOKIE}=; path=/; max-age=0`;
    if (Object.hasOwn(flashes, code)) toast(flashes[code as keyof typeof flashes]);
  }, [pathname]);

  return (
    <div role="status" className="pointer-events-none fixed inset-x-4 bottom-5 max-sm:bottom-20 z-50 grid justify-items-center gap-2 print:hidden">
      {toasts.map(({ id, message }) => (
        <p key={id} className="toast-in flex items-center gap-3 rounded-lg bg-pine py-3 pr-5 pl-4 font-medium text-white shadow-lg ring-1 ring-white/20">
          <svg viewBox="0 0 20 20" aria-hidden="true" className="size-5 shrink-0 text-highlight">
            <path className="toast-check" d="m4 10.5 4 4 8-9" fill="none" stroke="currentColor" strokeWidth="2.75" pathLength="1" strokeDasharray="1" />
          </svg>
          {message}
        </p>
      ))}
    </div>
  );
}
