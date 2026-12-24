import { z } from "zod";
import { accumulate, type IndexRate, type PriceIndex } from "./adjustment";

const ibgeSchema = z
  .array(z.object({ resultados: z.array(z.object({ series: z.array(z.object({ serie: z.record(z.string(), z.string()) })).min(1) })).min(1) }))
  .min(1);
const ipeaSchema = z.object({ value: z.array(z.object({ VALDATA: z.string(), VALVALOR: z.number().nullable() })) });

const hundredths = (value: number) => Math.round(value * 100);

/** O IBGE já publica o acumulado de 12 meses. Mês sem dado vem como "..." ou "-". */
export function readIbge(body: unknown): IndexRate | null {
  const parsed = ibgeSchema.safeParse(body);
  if (!parsed.success) return null;
  const { serie } = parsed.data[0].resultados[0].series[0];
  const [month, text] = Object.entries(serie).filter(([key]) => /^\d{6}$/.test(key)).sort().at(-1) ?? [];
  if (!month || !text || !/^-?\d+(\.\d+)?$/.test(text)) return null;
  return { month: `${month.slice(0, 4)}-${month.slice(4)}`, percent: hundredths(Number(text)) };
}

/** O Ipea publica mês a mês: os últimos 12 precisam ser seguidos para o acumulado valer. */
export function readIpea(body: unknown): IndexRate | null {
  const parsed = ipeaSchema.safeParse(body);
  if (!parsed.success) return null;
  const months = parsed.data.value
    .flatMap(({ VALDATA, VALVALOR }) => (VALVALOR === null ? [] : [{ month: VALDATA.slice(0, 7), percent: hundredths(VALVALOR) }]))
    .sort((a, b) => (a.month < b.month ? -1 : 1))
    .slice(-12);
  if (months.length < 12) return null;
  const position = (month: string) => Number(month.slice(0, 4)) * 12 + Number(month.slice(5));
  if (position(months[11].month) - position(months[0].month) !== 11) return null;
  return { month: months[11].month, percent: accumulate(months.map(({ percent }) => percent)) };
}

const ibge = (table: number, variable: number) =>
  `https://servicodados.ibge.gov.br/api/v3/agregados/${table}/periodos/-1/variaveis/${variable}?localidades=N1%5Ball%5D`;

/** Fontes públicas, sem cadastro nem chave. */
export const indexSources: Record<PriceIndex, { url: string; read: (body: unknown) => IndexRate | null }> = {
  IPCA: { url: ibge(1737, 2265), read: readIbge },
  INPC: { url: ibge(1736, 2292), read: readIbge },
  IGPM: { url: "https://www.ipeadata.gov.br/api/odata4/ValoresSerie(SERCODIGO='IGP12_IGPMG12')", read: readIpea },
};
