/** Avisos que atravessam um redirecionamento: a ação grava o código, a página seguinte mostra. */
export const FLASH_COOKIE = "aviso";
/** A pessoa dispensou os primeiros passos neste navegador. */
export const FIRST_STEPS_COOKIE = "sem-primeiros-passos";
export const flashes = {
  cadastrado: "Cadastro concluído.",
  alterado: "Alterações guardadas.",
} as const;
export type Flash = keyof typeof flashes;
