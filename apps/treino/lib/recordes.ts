import type { SerieRegistrada } from "./tipos";

export interface FaixaReps {
  id: string;
  rotulo: string;
  min: number;
  max: number;
}

export const FAIXAS_REPS: FaixaReps[] = [
  { id: "1", rotulo: "1 rep", min: 1, max: 1 },
  { id: "2-3", rotulo: "2–3 reps", min: 2, max: 3 },
  { id: "4-6", rotulo: "4–6 reps", min: 4, max: 6 },
  { id: "7-10", rotulo: "7–10 reps", min: 7, max: 10 },
  { id: "11-15", rotulo: "11–15 reps", min: 11, max: 15 },
  { id: "16+", rotulo: "16+ reps", min: 16, max: Infinity },
];

export interface RecordeFaixa {
  cargaKg: number;
  reps: number;
  data: string;
}

export interface RecordesDaFaixa {
  faixa: FaixaReps;
  recorde: RecordeFaixa | null;
}

export const faixaDeReps = (reps: number): FaixaReps | undefined => FAIXAS_REPS.find((f) => reps >= f.min && reps <= f.max);

// Maior carga já levantada em cada faixa de repetições. Na mesma carga vale quem fez mais reps;
// em empate total fica a primeira data. `antesDe` ignora esse dia e os seguintes.
export function recordesPorFaixa(exercicioId: string, log: SerieRegistrada[], antesDe?: string): RecordesDaFaixa[] {
  const melhores = new Map<string, RecordeFaixa>();
  for (const s of log) {
    if (s.exercicioId !== exercicioId || !s.cargaKg || !s.reps || s.cargaKg <= 0 || s.reps <= 0) continue;
    if (antesDe && s.data >= antesDe) continue;
    const faixa = faixaDeReps(s.reps);
    if (!faixa) continue;
    const atual = melhores.get(faixa.id);
    const vence =
      !atual ||
      s.cargaKg > atual.cargaKg ||
      (s.cargaKg === atual.cargaKg && (s.reps > atual.reps || (s.reps === atual.reps && s.data < atual.data)));
    if (vence) melhores.set(faixa.id, { cargaKg: s.cargaKg, reps: s.reps, data: s.data });
  }
  return FAIXAS_REPS.map((faixa) => ({ faixa, recorde: melhores.get(faixa.id) ?? null }));
}
