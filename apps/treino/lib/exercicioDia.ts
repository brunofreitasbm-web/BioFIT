import { alvoDeEsforco } from "./descanso";
import { EXERCICIOS_ASSISTIDOS, partidaKg } from "./exercicios";
import { GRUPOS_INFERIORES } from "./grupos";
import { seriesDaRodada, type StatusPrograma } from "./program";
import { deslocarRir, type Prontidao } from "./prontidao";
import { REDUCAO_DELOAD, sugerirProximaCarga } from "./progressao";
import { e1rm, estimar1RM } from "./rm";
import type { ExercicioEfetivo, SerieRegistrada } from "./tipos";

const TOLERANCIA_PR = 1e-9;

const registrada = (s: SerieRegistrada) => s.cargaKg !== null || s.reps !== null;

function melhorE1rm(series: SerieRegistrada[]): number | null {
  let melhor: number | null = null;
  for (const s of series) {
    if (s.cargaKg == null || s.reps == null || s.cargaKg <= 0) continue;
    const v = e1rm(s.cargaKg, s.reps);
    if (melhor === null || v > melhor) melhor = v;
  }
  return melhor;
}

function arredondarMeioKg(kg: number): number {
  return Math.round(kg * 2) / 2;
}

// PR de hoje: alguma série confirmada hoje supera o melhor 1RM estimado de antes de hoje.
// No Graviton o número é assistência, então "mais kg" não é recorde.
function bateuPR(series: SerieRegistrada[], recorde1RMAnterior: number | null, assistencia: boolean): boolean {
  return (
    !assistencia &&
    recorde1RMAnterior !== null &&
    series.some(
      (s) => s.cargaKg != null && s.reps != null && s.cargaKg > 0 && s.reps > 0 && estimar1RM(s.cargaKg, s.reps) > recorde1RMAnterior + TOLERANCIA_PR,
    )
  );
}

function resumoUltimaVez(ultima: SerieRegistrada[]): string | null {
  if (ultima.length === 0) return null;
  const partes = ultima
    .map((s) => (s.cargaKg != null ? `${s.cargaKg}kg${s.reps != null ? `×${s.reps}` : ""}` : s.reps != null ? `${s.reps}` : null))
    .filter(Boolean)
    .join(", ");
  const e1rmUltima = melhorE1rm(ultima);
  return `Última vez: ${partes}${e1rmUltima ? ` · e1RM ${e1rmUltima}` : ""}`;
}

function textoPartida(partida: ExercicioEfetivo["partida"]): string {
  if (partida === "calibrar") return "Partida: calibrar — na 1ª exposição, ache a carga que dá o topo da faixa com ~2 reps sobrando";
  if (partida === "peso corporal") return "Partida: peso corporal";
  return `Partida: ${partida} kg`;
}

interface EntradaExercicio {
  exercicio: ExercicioEfetivo;
  status: StatusPrograma;
  series: SerieRegistrada[];
  ultima: SerieRegistrada[];
  anterior: SerieRegistrada[];
  recorde1RMAnterior: number | null;
  palpite: string;
  // Ajuste vindo da prontidão Garmin: muda só o alvo de RIR e a sugestão de carga; o total de
  // séries e a contagem de "completo" continuam os do programa.
  ajusteRecuperacao: Prontidao["ajuste"];
}

export function derivarExercicio({ exercicio, status, series, ultima, anterior, recorde1RMAnterior, palpite, ajusteRecuperacao }: EntradaExercicio) {
  const totalSeries = seriesDaRodada(exercicio.series, status.isDeload);
  const feitas = series.filter(registrada).length;
  const alvo = alvoDeEsforco(exercicio, status);
  const ultimaSerieHoje = series.find((s) => s.serieNumero === totalSeries);

  // Carga pré-preenchida: última carga usada; no deload, ela −10%; sem histórico, a "Partida (kg)".
  const ultimaCarga = ultima.find((s) => s.serieNumero === 1)?.cargaKg ?? null;
  const cargaDeload = status.isDeload && ultimaCarga ? arredondarMeioKg(ultimaCarga * (1 - REDUCAO_DELOAD)) : null;
  const cargaInicial = cargaDeload ?? ultimaCarga ?? partidaKg(exercicio.partida);

  const assistencia = EXERCICIOS_ASSISTIDOS.has(exercicio.id);
  const sugestaoBase = sugerirProximaCarga(
    exercicio.reps,
    ultima,
    anterior,
    { inferior: GRUPOS_INFERIORES.has(exercicio.grupoMuscular), assistencia, semSubirCarga: !!exercicio.protecao },
    status.isDeload,
  );
  // Recuperação ruim: não subir carga hoje. Reduções da própria progressão (falhou o piso) ficam.
  const subiria =
    sugestaoBase !== null && ultimaCarga !== null && (assistencia ? sugestaoBase.cargaKg < ultimaCarga : sugestaoBase.cargaKg > ultimaCarga);
  const sugestao =
    ajusteRecuperacao?.naoProgredirCarga && sugestaoBase && subiria && ultimaCarga !== null
      ? { ...sugestaoBase, cargaKg: ultimaCarga, motivo: "recuperação baixa: sem subir carga hoje (a progressão fica para o próximo treino)" }
      : sugestaoBase;

  const realCalibracao = ultimaSerieHoje?.reps ?? null;
  const palpiteNum = palpite === "" ? null : Number(palpite);

  return {
    totalSeries,
    feitas,
    completo: feitas >= totalSeries,
    alvo,
    ultimaSerieHoje,
    repsEmSegundos: exercicio.reps.includes(" s"),
    cargaInicial,
    sugestao,
    rirAlvoHoje: ajusteRecuperacao ? deslocarRir(alvo.rirAlvo, ajusteRecuperacao.rirExtra) : alvo.rirAlvo,
    bateuPR: bateuPR(series, recorde1RMAnterior, assistencia),
    e1rmHoje: melhorE1rm(series),
    ultimaResumo: resumoUltimaVez(ultima),
    partidaTexto: textoPartida(exercicio.partida),
    realCalibracao,
    erroCalibracao: realCalibracao !== null && palpiteNum !== null ? realCalibracao - palpiteNum : null,
  };
}
