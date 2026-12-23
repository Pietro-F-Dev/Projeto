import "server-only";
import type { OrderStatus } from "../domain/order-status";

export const demoCustomers = [
  "Marina Lopes", "João Batista", "Carla Menezes", "Rafael Lima", "Dona Neide", "Pedro Azevedo",
  "Luciana Farias", "Tiago Moura", "Beatriz Couto", "Sérgio Amaral", "Aline Castro", "Otávio Reis",
];

type Row = {
  customer: number;
  type: string;
  brand: string;
  model: string;
  issue: string;
  status: OrderStatus;
  /** Dias desde a entrada e desde a última mudança de etapa. */
  opened: number;
  since: number;
  assigned?: boolean;
  diagnosis?: string;
  accessories?: string;
  note?: string;
  reason?: string;
};

const row = (
  customer: number, type: string, brand: string, model: string, issue: string,
  status: OrderStatus, opened: number, since: number, extra: Partial<Row> = {},
): Row => ({ customer, type, brand, model, issue, status, opened, since, ...extra });

/** Da mais antiga para a mais nova, como a numeração. */
export const demoOrders: Row[] = [
  row(4, "Celular", "Samsung", "Galaxy A14", "Não carrega", "ENTREGUE", 24, 20, { assigned: true, diagnosis: "Conector de carga oxidado. Trocado e testado com três cabos." }),
  row(1, "Notebook", "Lenovo", "IdeaPad 3", "Esquenta e desliga sozinho", "ENTREGUE", 22, 17, { assigned: true, diagnosis: "Cooler travado por poeira. Limpeza interna e troca da pasta térmica." }),
  row(7, "Videogame", "Sony", "PlayStation 4", "Não lê discos", "DEVOLVIDO", 21, 15, { assigned: true, diagnosis: "Leitor queimado, sem peça de reposição confiável.", reason: "Peça fora de linha" }),
  row(0, "Celular", "Apple", "iPhone 11", "Bateria dura poucas horas", "ENTREGUE", 19, 16, { assigned: true, diagnosis: "Bateria com 71% de capacidade. Substituída." }),
  row(8, "Tablet", "Samsung", "Galaxy Tab A8", "Tela quebrada", "ENTREGUE", 17, 12, { assigned: true, diagnosis: "Troca do conjunto de tela.", accessories: "Capa" }),
  row(10, "Celular", "Motorola", "Moto G54", "Alto-falante chiando", "ENTREGUE", 15, 11, { assigned: true, diagnosis: "Limpeza da grade e troca do alto-falante." }),
  row(5, "Notebook", "Dell", "Inspiron 15", "Caiu líquido no teclado", "DEVOLVIDO", 14, 9, { assigned: true, diagnosis: "Oxidação extensa na placa.", reason: "Cliente preferiu comprar outro" }),
  row(2, "Celular", "Xiaomi", "Redmi Note 12", "Tela trincada", "ENTREGUE", 12, 8, { assigned: true, diagnosis: "Troca da tela. Toque e brilho testados." }),
  row(11, "TV", "LG", "55UQ80", "Liga sem imagem", "PRONTO", 11, 1, { assigned: true, diagnosis: "Barras de LED trocadas.", accessories: "Controle remoto" }),
  row(3, "Notebook", "Acer", "Aspire 5", "Teclas falhando", "AGUARDANDO_APROVACAO", 9, 5, { assigned: true, diagnosis: "Teclado com trilhas rompidas. Precisa ser trocado inteiro.", note: "Cliente pediu para ligar depois das 14h." }),
  row(6, "Celular", "Apple", "iPhone 13", "Câmera embaçada", "DEVOLUCAO_PENDENTE", 9, 2, { assigned: true, diagnosis: "Módulo de câmera com umidade.", reason: "Cliente desistiu do conserto" }),
  row(9, "Computador", "Montado", "Ryzen 5", "Reinicia durante jogos", "EM_CONSERTO", 8, 2, { assigned: true, diagnosis: "Fonte instável sob carga. Peça nova já chegou." }),
  row(0, "Celular", "Apple", "iPhone 12", "Tela trincada no canto", "PRONTO", 7, 0, { assigned: true, diagnosis: "Troca da tela, com vedação nova.", accessories: "Capa e película" }),
  row(8, "Notebook", "Samsung", "Book X40", "Dobradiça solta", "AGUARDANDO_APROVACAO", 6, 4, { assigned: true, diagnosis: "Suporte da dobradiça quebrado na carcaça." }),
  row(2, "Fone", "JBL", "Tune 520", "Só um lado funciona", "EM_CONSERTO", 5, 1, { assigned: true, diagnosis: "Fio interno rompido na haste." }),
  row(7, "Celular", "Samsung", "Galaxy S22", "Tampa traseira quebrada", "PRONTO", 5, 1, { assigned: true, diagnosis: "Tampa trocada e aparelho vedado." }),
  row(1, "Tablet", "Apple", "iPad 9", "Botão início não responde", "AGUARDANDO_APROVACAO", 4, 1, { assigned: true, diagnosis: "Cabo flex do botão rompido." }),
  row(10, "Videogame", "Nintendo", "Switch", "Controle anda sozinho", "EM_CONSERTO", 4, 0, { assigned: true, diagnosis: "Analógico esquerdo gasto. Troca em andamento.", accessories: "Dois controles e base" }),
  row(4, "Celular", "Samsung", "Galaxy A34", "Não reconhece o chip", "EM_ANALISE", 3, 1, { assigned: true, note: "Testar com chip de outra operadora." }),
  row(5, "Notebook", "HP", "Pavilion 14", "Sem som", "EM_ANALISE", 2, 0, { assigned: true }),
  row(11, "Celular", "Motorola", "Edge 40", "Esquenta ao carregar", "EM_ANALISE", 2, 0),
  row(3, "Celular", "Xiaomi", "Poco X5", "Desliga com 40% de bateria", "RECEBIDO", 1, 1),
  row(6, "TV", "Philco", "PTV43", "Faixa escura na imagem", "RECEBIDO", 1, 1, { accessories: "Controle remoto" }),
  row(9, "Notebook", "Asus", "VivoBook 15", "Muito lento ao ligar", "RECEBIDO", 0, 0, { accessories: "Carregador" }),
  row(0, "Celular", "Apple", "iPhone 12", "Microfone baixo nas ligações", "RECEBIDO", 0, 0),
];

/** Caminho percorrido até cada etapa. */
export const demoPath: Record<OrderStatus, OrderStatus[]> = {
  RECEBIDO: ["RECEBIDO"],
  EM_ANALISE: ["RECEBIDO", "EM_ANALISE"],
  AGUARDANDO_APROVACAO: ["RECEBIDO", "EM_ANALISE", "AGUARDANDO_APROVACAO"],
  EM_CONSERTO: ["RECEBIDO", "EM_ANALISE", "AGUARDANDO_APROVACAO", "EM_CONSERTO"],
  PRONTO: ["RECEBIDO", "EM_ANALISE", "AGUARDANDO_APROVACAO", "EM_CONSERTO", "PRONTO"],
  ENTREGUE: ["RECEBIDO", "EM_ANALISE", "AGUARDANDO_APROVACAO", "EM_CONSERTO", "PRONTO", "ENTREGUE"],
  DEVOLUCAO_PENDENTE: ["RECEBIDO", "EM_ANALISE", "DEVOLUCAO_PENDENTE"],
  DEVOLVIDO: ["RECEBIDO", "EM_ANALISE", "DEVOLUCAO_PENDENTE", "DEVOLVIDO"],
};
