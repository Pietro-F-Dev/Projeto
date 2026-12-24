export type Toast = { id: number; message: string };

let toasts: Toast[] = [];
let nextId = 0;
const listeners = new Set<() => void>();
const none: Toast[] = [];

function change(next: Toast[]) {
  toasts = next;
  listeners.forEach((listener) => listener());
}

/** Aviso curto de que algo deu certo. Erros ficam ao lado do campo, não aqui. */
export function toast(message: string) {
  const id = ++nextId;
  change([...toasts.slice(-2), { id, message }]);
  setTimeout(() => change(toasts.filter((item) => item.id !== id)), 5000);
}

export const toastStore = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => void listeners.delete(listener);
  },
  get: () => toasts,
  getOnServer: () => none,
};
