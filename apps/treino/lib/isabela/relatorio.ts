import {
  calcularFrequenciaPorGrupo as calcularFrequenciaPorGrupoBase,
  calcularVolumePorGrupo as calcularVolumePorGrupoBase,
  evolucaoRecente as evolucaoRecenteBase,
  frequenciaPorTipo,
  resumoExercicios as resumoExerciciosBase,
  type FrequenciaSessaoDe,
} from "@/lib/relatorio";
import { SESSOES, getExercicio } from "./exercicios";
import type { RegistroSessao, SerieRegistrada, SessaoTreino } from "./tipos";

// Os cálculos são os de lib/relatorio.ts (puros); aqui só entram o catálogo e as sessões do
// programa da Isabela. O que não depende disso (histórico por exercício, recordes, formatação,
// metas) vem direto de "@/lib/relatorio".

export type FrequenciaSessao = FrequenciaSessaoDe<SessaoTreino>;

export const calcularVolumePorGrupo = (periodoDias: number | "tudo", hoje: Date, log: SerieRegistrada[]) =>
  calcularVolumePorGrupoBase(periodoDias, hoje, log, getExercicio);

export const calcularFrequenciaPorGrupo = (periodoDias: number | "tudo", hoje: Date, log: SerieRegistrada[]) =>
  calcularFrequenciaPorGrupoBase(periodoDias, hoje, log, getExercicio);

export const resumoExercicios = (log: SerieRegistrada[]) => resumoExerciciosBase(log, getExercicio);

export const evolucaoRecente = (limite: number, log: SerieRegistrada[]) => evolucaoRecenteBase(limite, log, getExercicio);

export const calcularFrequenciaPorSessao = (periodoDias: number | "tudo", hoje: Date, sessoes: Record<string, RegistroSessao[]>): FrequenciaSessao[] =>
  frequenciaPorTipo(periodoDias, hoje, sessoes, SESSOES, (tipo) => (SESSOES as string[]).includes(tipo) ? (tipo as SessaoTreino) : null);
