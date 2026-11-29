import { somaDias } from "./datas";
import type { DiaGarmin } from "./prontidao";

type CampoSerie = "sonoHoras" | "bodyBatteryAcordar" | "hrvMs";

// Últimos `n` dias terminando em `hojeISO`, um valor por dia (null quando o relógio não mediu).
// Alinha por data, não por posição: um dia sem sincronização aparece como buraco, não como
// se o dia seguinte fosse o anterior.
export function ultimosDias(dias: DiaGarmin[], hojeISO: string, campo: CampoSerie, n = 7): (number | null)[] {
  const porData = new Map(dias.map((d) => [d.data, d[campo] ?? null]));
  return Array.from({ length: n }, (_, i) => porData.get(somaDias(hojeISO, i - (n - 1))) ?? null);
}
