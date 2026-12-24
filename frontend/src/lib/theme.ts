export const THEME_KEY = "tema";

/** Roda antes da primeira pintura, para a página não piscar clara. */
export const themeScript = `try{if(localStorage.getItem("${THEME_KEY}")==="escuro")document.documentElement.classList.add("dark")}catch{}`;
