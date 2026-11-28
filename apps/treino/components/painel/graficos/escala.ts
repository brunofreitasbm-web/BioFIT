// Utilitários de escala compartilhados pelos gráficos SVG do painel (sem biblioteca externa).

const SPAN_MINIMO = 1;

export function extremos(valores: number[], margemPct = 0.12): [number, number] {
  let min = Math.min(...valores);
  let max = Math.max(...valores);
  if (!Number.isFinite(min) || !Number.isFinite(max)) return [0, 1];
  if (max - min < SPAN_MINIMO) {
    const c = (max + min) / 2;
    min = c - SPAN_MINIMO / 2;
    max = c + SPAN_MINIMO / 2;
  }
  const m = (max - min) * margemPct;
  return [min - m, max + m];
}
