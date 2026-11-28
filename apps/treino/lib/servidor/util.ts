import { num } from "@/lib/numeros";

// Utilitários só do servidor (ingestão Garmin e rotas).

export type Obj = Record<string, unknown>;

export const ISO = /^\d{4}-\d{2}-\d{2}$/;

export const eObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);

export const inteiro = (v: unknown): number | null => {
  const n = num(v);
  return n === null ? null : Math.round(n);
};

export const dormir = (ms: number) => (ms > 0 ? new Promise<void>((r) => setTimeout(r, ms)) : Promise.resolve());

export const FUSO_BELEM_S = -3 * 3600;
export const FUSO_BELEM_MS = FUSO_BELEM_S * 1000;

// Data (AAAA-MM-DD) em Belém (UTC-3, sem horário de verão) de um instante em ms.
export const dataBelemDeMs = (ms: number): string => new Date(ms + FUSO_BELEM_MS).toISOString().slice(0, 10);

export interface LeituraBodyBattery {
  // Instante já deslocado para o fuso local (ms); null quando não dá para saber.
  localMs: number | null;
  // Hora do dia usada só quando `localMs` é null.
  horaSemInstante: number;
  valor: number;
}

// Maior Body Battery do dia e "acordar" = maior valor antes do meio-dia. Leitura negativa é
// inválida; com instante conhecido, só vale a que cai em `dia`. Não arredonda.
// As duas fontes diferem só na entrada: o webhook (Health API) traz deslocamentos em segundos e o
// fuso do próprio relógio; a Personal API traz pares [epoch_ms, valor] e sempre usa Belém.
export function bodyBatteryDoDia(leituras: LeituraBodyBattery[], dia: string): { max: number | null; acordar: number | null } {
  let max: number | null = null;
  let acordar: number | null = null;
  for (const { localMs, horaSemInstante, valor } of leituras) {
    if (valor < 0) continue;
    const local = localMs === null ? null : new Date(localMs);
    if (local && local.toISOString().slice(0, 10) !== dia) continue;
    max = max === null ? valor : Math.max(max, valor);
    const hora = local ? local.getUTCHours() : horaSemInstante;
    if (hora < 12) acordar = acordar === null ? valor : Math.max(acordar, valor);
  }
  return { max, acordar };
}
