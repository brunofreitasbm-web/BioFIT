import { META_SERIES_SEMANA } from "../relatorio";
import { RODADA_DELOAD, RODADAS_TREINO, SESSOES_POR_RODADA, type StatusPrograma } from "../program";
import { REDUCAO_DELOAD_PCT } from "../progressao";
import type { GrupoMuscular } from "../tipos";

// Projeções e simulações do painel (Roadmap). Tudo é estimativa a partir do que o app já registrou:
// linear, sem modelo fisiológico. As telas dizem isso.

export interface PontoE1rm { data: string; e1rm: number }
export interface ExercicioE1rm { id: string; nome: string; grupo: GrupoMuscular; pontos: PontoE1rm[] }
export interface MetaGrupo { grupo: GrupoMuscular; seriesPorSemana: number; situacao: "abaixo" | "dentro" | "acima" | "sem_meta" }

const MS_DIA = 86_400_000;
const dia = (iso: string) => Date.parse(`${iso}T00:00:00Z`) / MS_DIA;

// Sessões de treino que faltam até o deload (rodada 5) e a data estimada, no ritmo informado.
export function ateODeload(s: StatusPrograma, hojeISO: string, sessoesPorSemana = 5): { sessoes: number; dataISO: string | null; textoDeload: string } {
  const textoDeload = `Deload: −${REDUCAO_DELOAD_PCT}% de carga, metade das séries, RIR 3–4.`;
  if (s.isDeload) return { sessoes: 0, dataISO: null, textoDeload };
  const sessoes = SESSOES_POR_RODADA - s.concluidasNaRodada + SESSOES_POR_RODADA * (RODADAS_TREINO - s.rodada);
  const dias = Math.ceil((sessoes / sessoesPorSemana) * 7);
  return { sessoes, dataISO: new Date((dia(hojeISO) + dias) * MS_DIA).toISOString().slice(0, 10), textoDeload };
}

// Volume por grupo nos últimos 28 dias, em séries diretas por semana, contra a meta de hipertrofia.
export function metasPorGrupo(diretas28: Map<GrupoMuscular, number>, semMeta: GrupoMuscular[]): MetaGrupo[] {
  return [...diretas28.entries()].map(([grupo, n]) => {
    const seriesPorSemana = n / 4;
    const situacao = semMeta.includes(grupo) ? "sem_meta" : seriesPorSemana < META_SERIES_SEMANA.min ? "abaixo" : seriesPorSemana > META_SERIES_SEMANA.max ? "acima" : "dentro";
    return { grupo, seriesPorSemana, situacao } as MetaGrupo;
  });
}

export interface Projecao { atual: number; porSemana: number; futuro: number; semanas: number; n: number; r2: number }

// Reta de mínimos quadrados sobre o 1RM estimado. Pede 4+ sessões em 14+ dias; senão não projeta.
export function projetar1RM(pontos: PontoE1rm[], semanas = 4): Projecao | null {
  if (pontos.length < 4) return null;
  const xs = pontos.map((p) => dia(p.data)), ys = pontos.map((p) => p.e1rm), n = pontos.length;
  if (Math.max(...xs) - Math.min(...xs) < 14) return null;
  const mx = xs.reduce((a, b) => a + b, 0) / n, my = ys.reduce((a, b) => a + b, 0) / n;
  let sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < n; i++) { sxy += (xs[i] - mx) * (ys[i] - my); sxx += (xs[i] - mx) ** 2; syy += (ys[i] - my) ** 2; }
  if (sxx === 0) return null;
  const b = sxy / sxx, a = my - b * mx, hoje = Math.max(...xs);
  return { atual: a + b * hoje, porSemana: b * 7, futuro: a + b * (hoje + semanas * 7), semanas, n, r2: syy === 0 ? 0 : (sxy * sxy) / (sxx * syy) };
}

// "E se": séries extras por semana em um grupo e/ou ganho semanal de carga em um exercício.
export function simularVolume(atualPorSemana: number, extra: number): { depois: number; situacao: MetaGrupo["situacao"] } {
  const depois = atualPorSemana + extra;
  return { depois, situacao: depois < META_SERIES_SEMANA.min ? "abaixo" : depois > META_SERIES_SEMANA.max ? "acima" : "dentro" };
}
export function simularCarga(e1rmAtual: number, kgPorSemana: number, semanas: number): number {
  return e1rmAtual + kgPorSemana * semanas;
}
