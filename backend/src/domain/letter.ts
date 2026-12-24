import { formatPlainDate, type PlainDate } from "./dates";

export const letterKinds = ["ENCERRAR", "RENEGOCIAR"] as const;
export type LetterKind = (typeof letterKinds)[number];

type Letter = {
  kind: LetterKind;
  company: string;
  supplier: string;
  title: string;
  startsOn: PlainDate;
  endsOn: PlainDate;
  decideBy: PlainDate;
  noticeDays: number;
  today: PlainDate;
  /** Reajuste combinado, por extenso. */
  rule?: string;
};

const longDate = new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeZone: "UTC" });

/** Ponto de partida para a pessoa editar. Só afirma o que o cadastro permite provar. */
export function noticeLetter({ kind, company, supplier, title, startsOn, endsOn, decideBy, noticeDays, today, rule }: Letter): string {
  const end = formatPlainDate(endsOn);
  const contract = `ao contrato "${title}", com período de ${formatPlainDate(startsOn)} a ${end}`;
  const inTime = noticeDays > 0 && today <= decideBy;
  const body =
    kind === "ENCERRAR"
      ? [
          `Em referência ${contract}, comunicamos que ${company} não renovará o contrato, que se encerra em ${end}.`,
          ...(inTime ? [`Este aviso respeita a antecedência de ${noticeDays} ${noticeDays === 1 ? "dia" : "dias"} prevista no contrato.`] : []),
          "Pedimos a confirmação do recebimento desta carta e a orientação sobre os procedimentos de encerramento, como devoluções, acertos e o último pagamento.",
          `Pedimos também que nenhuma cobrança seja emitida por períodos posteriores a ${end}.`,
        ]
      : [
          `Em referência ${contract}, ${company} tem interesse em continuar, mas gostaria de rever as condições de renovação.`,
          ...(rule ? [`Usamos como referência o reajuste combinado: ${rule}.`] : []),
          `Pedimos${inTime ? `, até ${formatPlainDate(decideBy)}, data limite para a nossa decisão,` : ""} uma proposta por escrito com valor, forma de pagamento e prazo.`,
          "Enquanto não houver acordo por escrito, esta carta não representa aceite de reajuste nem de renovação.",
        ];
  return [longDate.format(new Date(`${today}T00:00:00Z`)), `À empresa ${supplier}`, ...body, "Atenciosamente,", `\n______________________________\n${company}`].join("\n\n");
}
