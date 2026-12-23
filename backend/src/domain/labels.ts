import type { Billing, Category, Situation } from "./contract";
import type { Role } from "./permissions";

export const roleLabels: Record<Role, string> = {
  ADMIN: "Administrador",
  GESTOR: "Gestor",
  LEITOR: "Leitor",
};

export const situationLabels: Record<Situation, string> = {
  DECIDIR: "Decidir em breve",
  PRAZO_PERDIDO: "Prazo perdido",
  VENCIDO: "Vencido",
  EM_DIA: "Em dia",
  ENCERRANDO: "A encerrar",
  ENCERRADO: "Encerrado",
};

export const categoryLabels: Record<Category, string> = {
  IMOVEL: "Imóvel",
  INTERNET_TELEFONE: "Internet e telefone",
  SISTEMAS: "Sistemas",
  SEGUROS: "Seguros",
  SERVICOS: "Serviços",
  EQUIPAMENTOS: "Equipamentos",
  OUTROS: "Outros",
};

export const billingLabels: Record<Billing, string> = { MENSAL: "por mês", ANUAL: "por ano" };
