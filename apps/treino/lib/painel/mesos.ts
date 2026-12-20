import { sessoesConcluidasEm } from "../dados";
import { getSessaoCompleta, SESSOES } from "../exercicios";
import { mapaMesoDe, type SessaoNoMeso } from "../mapaMeso";
import { DATA_FIM_MESO_1, indicesNoPrograma, SESSOES_POR_MESO, SESSOES_POR_RODADA, RODADAS_TREINO, type StatusPrograma } from "../program";
import { calcularFrequenciaPorSessao, calcularVolumePorGrupo } from "../relatorio";
import type { GrupoMuscular, SerieRegistrada, SessaoTreino } from "../tipos";
import type { DadosTreino } from "../dados";

// Visão da trilha para o painel: o que cada meso prescreve por semana e o que foi feito de fato,
// por grupo muscular. Função pura: o servidor calcula e manda só o resultado (o log inteiro não
// precisa chegar ao navegador).

export interface LinhaGrupoMeso {
  grupo: GrupoMuscular;
  planejado: number; // séries diretas por semana prescritas (soma de A a E)
  feito: number | null; // séries diretas por semana realmente registradas; null se o meso não começou
}

export interface ResumoMeso {
  meso: number;
  atual: boolean;
  seriesPlanejadasSemana: number;
  sessoesFeitas: number; // sessões de treino (sem o deload)
  semanas: number | null; // janela de datas do treino, em semanas
  grupos: LinhaGrupoMeso[];
}

export interface FrequenciaTipo {
  tipo: string;
  sessoes: number;
  ultimaData: string | null;
}

export interface DadosMesos {
  status: StatusPrograma;
  sessoesMeso: SessaoNoMeso[]; // dia e letra de cada sessão feita no meso atual (para o MapaMeso)
  daVez: SessaoTreino | null; // letra que a fila indica a seguir
  mesos: ResumoMeso[];
  frequencia: FrequenciaTipo[];
}

const GRUPOS: GrupoMuscular[] = ["Peito", "Costas", "Deltoides", "Bíceps", "Tríceps", "Quadríceps", "Posterior", "Glúteo", "Panturrilha", "Postura", "Core"];

// Séries diretas por semana que o meso prescreve: uma rodada (A a E) equivale a uma semana.
export function planejadoPorMeso(meso: number): Map<GrupoMuscular, number> {
  const por = new Map<GrupoMuscular, number>();
  for (const letra of SESSOES) {
    for (const ex of getSessaoCompleta(letra, meso)) por.set(ex.grupoMuscular, (por.get(ex.grupoMuscular) ?? 0) + ex.series);
  }
  return por;
}

// Em qual meso cai cada sessão concluída (chave "data:letra"), e se é de deload. Segue a mesma
// regra de `getStatusPrograma`: até DATA_FIM_MESO_1 é o meso 1; depois, 25 sessões por meso, com os
// encerramentos antecipados de FINS_ANTECIPADOS.
function mesoDeCadaSessao(h: Pick<DadosTreino, "log" | "sessoes">, dataInicio: string): Map<string, { meso: number; deload: boolean }> {
  const mapa = new Map<string, { meso: number; deload: boolean }>();
  for (const s of sessoesConcluidasEm(h, "").filter((x) => x.data <= DATA_FIM_MESO_1)) mapa.set(`${s.data}:${s.tipo}`, { meso: 1, deload: false });
  const depois = sessoesConcluidasEm(h, dataInicio).filter((x) => x.data > DATA_FIM_MESO_1);
  const indices = indicesNoPrograma(depois.map((s) => s.data));
  depois.forEach((s, j) => {
    const indice = indices[j] as number;
    const posNoMeso = indice % SESSOES_POR_MESO;
    mapa.set(`${s.data}:${s.tipo}`, { meso: Math.floor(indice / SESSOES_POR_MESO) + 1, deload: posNoMeso >= RODADAS_TREINO * SESSOES_POR_RODADA });
    });
  return mapa;
}

function semanasEntre(datas: string[]): number | null {
  if (datas.length === 0) return null;
  const ordenadas = [...datas].sort();
  const dias = (new Date(ordenadas[ordenadas.length - 1] + "T00:00:00").getTime() - new Date(ordenadas[0] + "T00:00:00").getTime()) / 864e5 + 1;
  return Math.max(1, dias / 7);
}

export function montarMesos(h: Pick<DadosTreino, "log" | "sessoes" | "dataInicio">, hojeISO: string): DadosMesos | null {
  if (!h.dataInicio) return null;
  const { status, sessoes: sessoesMeso, daVez } = mapaMesoDe(h, h.dataInicio, hojeISO);
  const mapa = mesoDeCadaSessao(h, h.dataInicio);

  const seriesPorMeso = new Map<number, SerieRegistrada[]>();
  const datasPorMeso = new Map<number, Set<string>>();
  const sessoesPorMeso = new Map<number, Set<string>>();
  for (const s of h.log) {
    if (!s.sessao || (s.cargaKg === null && s.reps === null)) continue;
    const alvo = mapa.get(`${s.data}:${s.sessao}`);
    if (!alvo || alvo.deload) continue; // deload tem metade das séries: contaria como semana fraca
    (seriesPorMeso.get(alvo.meso) ?? seriesPorMeso.set(alvo.meso, []).get(alvo.meso)!).push(s);
    (datasPorMeso.get(alvo.meso) ?? datasPorMeso.set(alvo.meso, new Set()).get(alvo.meso)!).add(s.data);
    (sessoesPorMeso.get(alvo.meso) ?? sessoesPorMeso.set(alvo.meso, new Set()).get(alvo.meso)!).add(`${s.data}:${s.sessao}`);
  }

  const ultimo = Math.max(3, status.meso);
  const hoje = new Date(hojeISO + "T12:00:00");
  const mesos: ResumoMeso[] = [];
  for (let meso = 1; meso <= ultimo; meso++) {
    const plano = planejadoPorMeso(meso);
    const series = seriesPorMeso.get(meso) ?? [];
    const semanas = semanasEntre([...(datasPorMeso.get(meso) ?? [])]);
    const volume = new Map(calcularVolumePorGrupo("tudo", hoje, series).map((v) => [v.grupo, v.seriesDiretas]));
    mesos.push({
      meso,
      atual: meso === status.meso,
      seriesPlanejadasSemana: [...plano.values()].reduce((a, b) => a + b, 0),
      sessoesFeitas: sessoesPorMeso.get(meso)?.size ?? 0,
      semanas,
      grupos: GRUPOS.map((grupo) => ({
        grupo,
        planejado: plano.get(grupo) ?? 0,
        feito: semanas === null ? null : Math.round(((volume.get(grupo) ?? 0) / semanas) * 10) / 10,
      })),
    });
  }

  const frequencia = calcularFrequenciaPorSessao("tudo", hoje, h.sessoes)
    .filter((f) => f.tipo !== "PPL")
    .map((f) => ({ tipo: f.tipo, sessoes: f.sessoesConcluidas, ultimaData: f.ultimaData }));
  return { status, sessoesMeso, daVez, mesos, frequencia };
}
