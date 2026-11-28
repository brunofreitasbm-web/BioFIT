import { ehNum } from "@/lib/numeros";
import type { PontoSerie } from "./graficos/LinhaSerie";

// Pontos {data, valor} de um campo numérico de itens datados, descartando os sem valor.
export function serie<T extends { data: string }>(itens: T[], campo: (item: T) => number | null | undefined): PontoSerie[] {
  return itens.flatMap((item) => {
    const valor = campo(item);
    return ehNum(valor) ? [{ data: item.data, valor }] : [];
  });
}
