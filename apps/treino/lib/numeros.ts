export type Num = number | null | undefined;

export const ehNum = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x);

export const num = (x: unknown): number | null => (ehNum(x) ? x : null);

export function arred(x: number, casas?: number): number;
export function arred(x: number | null, casas?: number): number | null;
export function arred(x: number | null, casas = 1): number | null {
  return x === null ? null : Math.round(x * 10 ** casas) / 10 ** casas;
}

export function media(xs: Num[]): number | null {
  const v = xs.filter(ehNum);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
}

// Diferença arredondada; null se algum lado falta.
export const delta = (atual: Num, anterior: Num): number | null =>
  atual == null || anterior == null ? null : arred(atual - anterior);
