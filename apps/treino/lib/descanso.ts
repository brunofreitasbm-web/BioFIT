import { diasEntre } from "./datas";
import type { ExercicioEfetivo, GrupoMuscular, SerieRegistrada, SessaoTreino } from "./tipos";
import { getExercicio, gruposDaSessao } from "./exercicios";
import type { StatusPrograma } from "./program";

// Recomendação geral de hipertrofia: pelo menos 48h entre sessões que treinam o mesmo grupo muscular.
const MIN_DIAS_DESCANSO = 2;

interface StatusGrupo {
  grupo: GrupoMuscular;
  ultimaData: string | null;
  diasDesdeUltimo: number | null;
  emRecuperacao: boolean;
}

export function statusDescansoPorSessao(tipo: SessaoTreino, hojeISO: string, todoLog: SerieRegistrada[]): StatusGrupo[] {
  const grupos = gruposDaSessao(tipo);
  const log = todoLog.filter((s) => (s.cargaKg !== null || s.reps !== null) && s.data < hojeISO);

  return grupos.map((grupo) => {
    let ultimaData: string | null = null;
    for (const s of log) {
      if (getExercicio(s.exercicioId)?.grupoMuscular === grupo && (!ultimaData || s.data > ultimaData)) {
        ultimaData = s.data;
      }
    }
    const diasDesdeUltimo = ultimaData ? diasEntre(ultimaData, hojeISO) : null;
    return {
      grupo,
      ultimaData,
      diasDesdeUltimo,
      emRecuperacao: diasDesdeUltimo !== null && diasDesdeUltimo < MIN_DIAS_DESCANSO,
    };
  });
}

// Alvo de esforço por rodada (aba "Guia"):
//   rodada 1 + "Teste falha" = última série até a falha técnica (calibração do RIR)
//   rodadas 1–4 = compostos (exercícios 1–2) param com 1–2 reps sobrando; isolados com 0–1
//   rodada 5 (deload) = longe da falha
interface AlvoEsforco {
  rirAlvo: string;
  label: string;
  testeFalha: boolean;
}

export const RIR_COMPOSTO = "1-2";
export const RIR_ISOLADO = "0-1";
export const RIR_DELOAD = "3-4";

export const RIR_PROTECAO = "3";
export const DOR_MAXIMA_PROTECAO = 3; // dor tolerada durante a série, de 0 a 10

// Mesos com RIR próprio por rodada (1–4), iguais para compostos e isolados. Meso 4 = recomposição
// corporal: começa longe da falha e aproxima aos poucos, sem treinar até a falha em déficit.
export const RIR_POR_RODADA: Partial<Record<number, string[]>> = { 4: ["3", "2", "1-2", "1"] };

export function alvoDeEsforco(exercicio: ExercicioEfetivo, status: StatusPrograma): AlvoEsforco {
  if (status.isDeload) return { rirAlvo: RIR_DELOAD, label: "Deload: carga −10%, longe da falha", testeFalha: false };
  if (exercicio.protecao) {
    const regiao = exercicio.protecao.charAt(0).toUpperCase() + exercicio.protecao.slice(1);
    return { rirAlvo: RIR_PROTECAO, label: `${regiao} protegido: dor até ${DOR_MAXIMA_PROTECAO}/10, sem subir carga`, testeFalha: false };
  }
  if (status.rodada === 1 && exercicio.testeFalha) {
    return { rirAlvo: "0 na última", label: "Calibração: última série até a falha técnica", testeFalha: true };
  }
  const porRodada = RIR_POR_RODADA[status.meso]?.[status.rodada - 1];
  if (porRodada) return { rirAlvo: porRodada, label: exercicio.composto ? "Composto" : "Isolado", testeFalha: false };
  return exercicio.composto
    ? { rirAlvo: RIR_COMPOSTO, label: "Composto", testeFalha: false }
    : { rirAlvo: RIR_ISOLADO, label: "Isolado", testeFalha: false };
}
