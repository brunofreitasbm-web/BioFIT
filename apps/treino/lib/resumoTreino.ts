import { recordesPorFaixa } from "./recordes";
import type { SerieRegistrada } from "./tipos";

export interface RecordeDoTreino {
  exercicioId: string;
  faixa: string;
  cargaKg: number;
  reps: number;
}

export interface ResumoTreino {
  series: number;
  volumeKg: number;
  recordes: RecordeDoTreino[];
}

// Resumo do dia: séries, volume e recordes por faixa de reps batidos hoje. Exercício sem
// histórico anterior não gera recorde (a primeira vez é só a linha de base).
export function resumirTreino(log: SerieRegistrada[], data: string, exercicioIds: string[]): ResumoTreino {
  const ids = new Set(exercicioIds);
  const feitas = log.filter((x) => x.data === data && ids.has(x.exercicioId) && x.cargaKg && x.reps);
  const volumeKg = feitas.reduce((soma, x) => soma + (x.cargaKg ?? 0) * (x.reps ?? 0), 0);

  const recordes: RecordeDoTreino[] = [];
  for (const exercicioId of exercicioIds) {
    const antes = recordesPorFaixa(exercicioId, log, data);
    if (antes.every((f) => !f.recorde)) continue;
    const depois = recordesPorFaixa(exercicioId, log);
    depois.forEach((f, i) => {
      const r = f.recorde;
      if (r && r.data === data && (!antes[i].recorde || r.cargaKg > antes[i].recorde!.cargaKg || (r.cargaKg === antes[i].recorde!.cargaKg && r.reps > antes[i].recorde!.reps))) {
        recordes.push({ exercicioId, faixa: f.faixa.rotulo, cargaKg: r.cargaKg, reps: r.reps });
      }
    });
  }
  return { series: feitas.length, volumeKg, recordes };
}
