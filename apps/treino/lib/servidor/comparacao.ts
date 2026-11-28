// Comparação em tempo constante (no comprimento comum). Sem node:crypto de propósito: o
// middleware roda no edge runtime, que não tem `timingSafeEqual`.
export function iguaisEmTempoConstante(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
