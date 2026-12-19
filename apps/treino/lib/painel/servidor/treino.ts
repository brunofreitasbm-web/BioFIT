import { MEDICOES_HISTORICO } from "@/lib/bioimpedancia";
import { dadosDoBackup } from "@/lib/dados";
import { num } from "@/lib/numeros";
import { toISODate } from "@/lib/datas";
import { forcaPorDia } from "@/lib/painel/dados";
import { montarMesos, type DadosMesos } from "@/lib/painel/mesos";
import type { MedicaoCorpo } from "@/lib/painel/intervalos";
import type { DiaForca } from "@/lib/painel/tipos";
import { rpc } from "@/lib/supabase/rpc";
import { EXERCICIOS_ASSISTIDOS, getExercicio } from "@/lib/exercicios";
import { somaDias } from "@/lib/datas";
import { GRUPOS_SEM_META, historicoExercicio, resumoExercicios } from "@/lib/relatorio";
import { metasPorGrupo, type ExercicioE1rm, type MetaGrupo } from "@/lib/painel/previsoes";
import type { GrupoMuscular, SerieRegistrada } from "@/lib/tipos";

// Leitura (somente) do que o app de treino já guardou: séries de força e bioimpedância.
// Vem do backup que o app envia ao Supabase; o painel nunca grava de volta.

export interface DadosPainelTreino {
  forca: DiaForca[];
  corpo: MedicaoCorpo[];
  mesos: DadosMesos | null;
  metas: MetaGrupo[]; // séries diretas por semana nos últimos 28 dias
  e1rm: ExercicioE1rm[]; // 1RM estimado dos exercícios principais recentes
}

// Exercícios principais com histórico suficiente para projetar: 5+ sessões, treinados nos últimos 45 dias.
export function metasEE1rm(log: SerieRegistrada[], hojeISO: string): { metas: MetaGrupo[]; e1rm: ExercicioE1rm[] } {
  const diretas = new Map<GrupoMuscular, number>();
  const corte28 = somaDias(hojeISO, -27);
  for (const x of log) {
    if (x.data < corte28 || (x.cargaKg === null && x.reps === null)) continue;
    const g = getExercicio(x.exercicioId)?.grupoMuscular;
    if (g) diretas.set(g, (diretas.get(g) ?? 0) + 1);
  }
  const corte45 = somaDias(hojeISO, -45), corte60 = somaDias(hojeISO, -60);
  const e1rm = resumoExercicios(log)
    .filter((r) => r.sessoes >= 5 && r.ultimaData >= corte45 && !EXERCICIOS_ASSISTIDOS.has(r.exercicioId) && !/^b\d-/.test(r.exercicioId))
    .sort((a, b) => b.sessoes - a.sessoes)
    .slice(0, 8)
    .map((r) => ({ id: r.exercicioId, nome: r.nome, grupo: r.grupo, pontos: historicoExercicio(r.exercicioId, log).filter((p) => p.data >= corte60).map((p) => ({ data: p.data, e1rm: p.melhor1RM })) }));
  return { metas: metasPorGrupo(diretas, GRUPOS_SEM_META), e1rm };
}

export async function lerTreino(): Promise<DadosPainelTreino> {
  const r = (await rpc("biofit_backup_get", {})) as { dados?: Record<string, string> } | null;
  const dados = dadosDoBackup(r?.dados ?? {});
  const { log, corpo } = dados;

  const porData = new Map<string, MedicaoCorpo>(
    MEDICOES_HISTORICO.map((m) => [m.data, { data: m.data, pesoKg: m.pesoKg, gorduraPct: m.gorduraPct, massaMagraKg: m.massaMagraKg }]),
  );
  for (const c of Object.values(corpo)) {
    if (typeof c.data !== "string") continue;
    porData.set(c.data, { data: c.data, pesoKg: num(c.pesoKg), gorduraPct: num(c.gorduraPct), massaMagraKg: num(c.massaLivreKg) });
  }
  const logValido = Array.isArray(log) ? log : [];
  const hojeISO = toISODate(new Date());
  return {
    ...metasEE1rm(logValido, hojeISO),
    forca: forcaPorDia(logValido),
    mesos: montarMesos({ ...dados, log: logValido }, hojeISO),
    corpo: [...porData.values()].sort((a, b) => a.data.localeCompare(b.data)),
  };
}
