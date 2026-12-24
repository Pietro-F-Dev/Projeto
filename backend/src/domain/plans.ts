export const planIds = ["GRATIS", "PRO", "EMPRESA"] as const;
export type Plan = (typeof planIds)[number];

/** Sem limite é null. */
export const plans: Record<Plan, { name: string; price: number; people: number | null; contracts: number | null }> = {
  GRATIS: { name: "Grátis", price: 0, people: 2, contracts: 15 },
  PRO: { name: "Pro", price: 49, people: 10, contracts: 150 },
  EMPRESA: { name: "Empresa", price: 129, people: null, contracts: null },
};

export type Usage = { people: number; contracts: number };

export const fits = (plan: Plan, usage: Usage) =>
  (["people", "contracts"] as const).every((kind) => {
    const limit = plans[plan][kind];
    return limit === null || usage[kind] <= limit;
  });

export const limitTexts = (plan: Plan) => {
  const { people, contracts } = plans[plan];
  return [
    people === null ? "Pessoas sem limite" : `${people} pessoas`,
    contracts === null ? "Contratos sem limite" : `${contracts} contratos ativos`,
  ];
};
