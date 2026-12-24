import type { Role } from "@vigente/backend/domain/permissions";
import { cn } from "@/lib/utils";

const colors: Record<Role, string> = { ADMIN: "bg-pine text-white", GESTOR: "bg-leaf text-pine", LEITOR: "bg-sky text-foreground" };

/** Iniciais do nome. A cor é a do papel, que aparece escrito ao lado. */
export function PersonBadge({ name, role }: { name: string; role: Role }) {
  const words = name.trim().split(/\s+/);
  const initials = [words[0], words.length > 1 ? words.at(-1)! : ""].map((word) => Array.from(word)[0] ?? "").join("");
  return (
    <span aria-hidden="true" className={cn("grid size-11 shrink-0 place-items-center rounded-full font-semibold uppercase", colors[role])}>
      {initials}
    </span>
  );
}
