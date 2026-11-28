export type Num = number | null | undefined;

export const ehNum = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x);

export const num = (x: unknown): number | null => (ehNum(x) ? x : null);

export const arred = (x: number, casas = 1) => Math.round(x * 10 ** casas) / 10 ** casas;

export function media(xs: Num[]): number | null {
  const v = xs.filter(ehNum);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
}
