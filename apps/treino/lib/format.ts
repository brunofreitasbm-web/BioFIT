// Formatadores de data e número (pt-BR) usados pelas telas.

/** dd/mm/aaaa a partir de aaaa-mm-dd; "—" quando não há data. */
export const formatarDataBR = (iso: string | null | undefined): string =>
  iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : "—";

/** dd/mm a partir de aaaa-mm-dd. */
export const formatarDataCurta = (iso: string): string => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

/** Número com exatamente `casas` decimais; "—" quando ausente. */
export const fmt = (n: number | null | undefined, casas = 1): string =>
  n == null ? "—" : n.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas });

/** Número com até `casas` decimais (sem zeros à direita). */
export const numeroBR = (n: number, casas = 1): string => n.toLocaleString("pt-BR", { maximumFractionDigits: casas });

export const formatarKg = (kg: number): string => numeroBR(kg);

/** Variação com sinal explícito para positivos: "+1,2", "-0,4", "—" quando ausente. */
export const sinal = (n: number | null | undefined): string => (n == null ? "—" : `${n > 0 ? "+" : ""}${fmt(n)}`);

/** Carga como o usuário digita: "42,5". */
export const kgComVirgula = (kg: number): string => String(kg).replace(".", ",");

/** hh:mm de um instante ISO. */
export const formatarHora = (iso: string): string => new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

/** "45 min", "1h", "1h20min" (no mínimo 1 min). */
export function formatarDuracaoMs(ms: number): string {
  const min = Math.max(1, Math.round(ms / 60_000));
  if (min >= 60) {
    const h = Math.floor(min / 60);
    const m = min % 60;
    return m > 0 ? `${h}h${m}min` : `${h}h`;
  }
  return `${min} min`;
}
