import { comSerie, criarArmazenamentoLocal, iniciarNoMapa, reabrirNoMapa, semSerie, seriesDoExercicioNaDataEm, terminarNoMapa } from "@/lib/armazenamentoLocal";
import { chaveRascunho } from "@/lib/dados";
import { SESSOES } from "./exercicios";
import type { RegistroSessao, SerieRegistrada, SessaoTreino } from "./tipos";
import {
  dadosDoBackup,
  diasTreinadosUnicosEm,
  KEY_CELEBRADO,
  KEY_LOG,
  KEY_SESSOES,
  KEY_TROCAS,
  sessoesConcluidasEm,
  ultimaExecucaoEm,
  type DadosTreino,
  type SessaoConcluida,
} from "./dados";

export type { SessaoConcluida };

const { gravarLocal, gravarJson, lerLocal } = criarArmazenamentoLocal();

export const getLog = (): SerieRegistrada[] => lerLocal(KEY_LOG, []);

const saveLog = (log: SerieRegistrada[]) => gravarJson(KEY_LOG, log);

export function upsertSerie(entry: SerieRegistrada): boolean {
  return saveLog(comSerie(getLog(), entry));
}

export function removerSerie(exercicioId: string, data: string, serieNumero: number): boolean {
  return saveLog(semSerie(getLog(), { exercicioId, data, serieNumero }));
}

export function seriesDoExercicioNaData(exercicioId: string, data: string): SerieRegistrada[] {
  return seriesDoExercicioNaDataEm(getLog(), exercicioId, data);
}

export function ultimaExecucao(exercicioId: string, antesDe?: string): SerieRegistrada[] {
  return ultimaExecucaoEm(getLog(), exercicioId, antesDe);
}

// Maior carga já usada num exercício antes de `antesDe` (base do selo "carga nova").
export function maiorCargaAntes(exercicioId: string, antesDe: string): number {
  return getLog()
    .filter((s) => s.exercicioId === exercicioId && s.data < antesDe && s.cargaKg != null && s.reps != null && s.reps > 0)
    .reduce((max, s) => Math.max(max, s.cargaKg as number), 0);
}

// ===== Sessões (iniciar/terminar treino) =====
// Um dia pode ter mais de um treino (ex.: A de manhã, B à noite), por isso é uma lista por dia.

export const getTodasSessoes = (): Record<string, RegistroSessao[]> => lerLocal(KEY_SESSOES, {});

const saveSessoesPorDia = (map: Record<string, RegistroSessao[]>) => gravarJson(KEY_SESSOES, map);

export function getSessoesDoDia(data: string): RegistroSessao[] {
  return getTodasSessoes()[data] ?? [];
}

export function getSessaoAtiva(data: string, sessaoTipo: SessaoTreino): RegistroSessao | null {
  return getSessoesDoDia(data).find((r) => r.sessaoTipo === sessaoTipo) ?? null;
}

export function iniciarSessao(data: string, sessaoTipo: SessaoTreino): boolean {
  const map = getTodasSessoes();
  iniciarNoMapa(map, data, sessaoTipo);
  return saveSessoesPorDia(map);
}

export function terminarSessao(data: string, sessaoTipo: SessaoTreino): boolean {
  const map = getTodasSessoes();
  if (!terminarNoMapa(map, data, sessaoTipo)) return false;
  try {
    window.localStorage.removeItem(chaveRascunho(sessaoTipo));
  } catch {
    // ignore
  }
  return saveSessoesPorDia(map);
}

export function reabrirSessao(data: string, sessaoTipo: SessaoTreino): boolean {
  const map = getTodasSessoes();
  if (!reabrirNoMapa(map, data, sessaoTipo)) return false;
  return saveSessoesPorDia(map);
}

// ===== Troca de exercício por posição (A1, B3...) =====

export const getTrocas = (): Record<string, string> => lerLocal(KEY_TROCAS, {});

// Treino que ela escolheu para hoje (em vez do próximo da fila). Vale só no dia: amanhã volta a
// sugestão. Fora do backup, é uma preferência passageira.
const KEY_SESSAO_ESCOLHIDA = "isabela:sessaoEscolhida";

export function getSessaoEscolhida(hojeISO: string): SessaoTreino | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(KEY_SESSAO_ESCOLHIDA);
    const v = raw ? (JSON.parse(raw) as { data?: string; sessao?: string }) : null;
    return v?.data === hojeISO && SESSOES.includes(v.sessao as SessaoTreino) ? (v.sessao as SessaoTreino) : null;
  } catch {
    return null;
  }
}

export function setSessaoEscolhida(hojeISO: string, sessao: SessaoTreino | null): void {
  try {
    if (sessao) window.localStorage.setItem(KEY_SESSAO_ESCOLHIDA, JSON.stringify({ data: hojeISO, sessao }));
    else window.localStorage.removeItem(KEY_SESSAO_ESCOLHIDA);
  } catch {
    // sem localStorage: a escolha vale só até recarregar
  }
}

// `exercicioId` null volta ao exercício padrão da posição.
export function setTroca(slotKey: string, exercicioId: string | null): boolean {
  const trocas = getTrocas();
  if (exercicioId === null) delete trocas[slotKey];
  else trocas[slotKey] = exercicioId;
  return gravarJson(KEY_TROCAS, trocas);
}

// ===== Sessões concluídas do programa (fila A → D) =====

export function sessoesConcluidas(): SessaoConcluida[] {
  return sessoesConcluidasEm({ log: getLog(), sessoes: getTodasSessoes() });
}

export function diasTreinadosUnicos(): string[] {
  return diasTreinadosUnicosEm({ log: getLog(), sessoes: getTodasSessoes() });
}

// ===== Marcos já comemorados =====

export interface Celebrado {
  conquistas: string[];
  nivel: number;
  treinos: string[]; // "<data>:<sessão>" dos treinos já comemorados
}

export function getCelebrado(): Celebrado {
  if (typeof window === "undefined") return { conquistas: [], nivel: 1, treinos: [] };
  try {
    const raw = window.localStorage.getItem(KEY_CELEBRADO);
    const c = raw ? (JSON.parse(raw) as Partial<Celebrado>) : {};
    return {
      conquistas: Array.isArray(c.conquistas) ? c.conquistas : [],
      nivel: typeof c.nivel === "number" ? c.nivel : 1,
      treinos: Array.isArray(c.treinos) ? c.treinos : [],
    };
  } catch {
    return { conquistas: [], nivel: 1, treinos: [] };
  }
}

export const setCelebrado = (c: Celebrado): boolean => gravarJson(KEY_CELEBRADO, c);

// Tudo de uma vez, no formato das funções puras de lib/dados.ts.
export function lerDadosLocais(): DadosTreino {
  if (typeof window === "undefined") return dadosDoBackup({});
  const ls = window.localStorage;
  return dadosDoBackup({
    [KEY_LOG]: ls.getItem(KEY_LOG),
    [KEY_SESSOES]: ls.getItem(KEY_SESSOES),
    [KEY_TROCAS]: ls.getItem(KEY_TROCAS),
  });
}

// ===== Backup (export/import) =====
// Tudo que o app guarda vive em chaves "isabela:*" do localStorage deste navegador. O backup
// é um JSON com o valor bruto de cada chave, para restaurar em outro aparelho ou após limpar
// os dados do site.

const CHAVES_BACKUP = [KEY_LOG, KEY_SESSOES, KEY_TROCAS, KEY_CELEBRADO];
const BACKUP_FORMATO = "treino-clone-backup";

export interface BackupTreino {
  formato: typeof BACKUP_FORMATO;
  versao: 1;
  exportadoEm: string; // ISO timestamp
  dados: Record<string, string>;
}

export function exportarTudo(): BackupTreino {
  const dados: Record<string, string> = {};
  if (typeof window !== "undefined") {
    for (const chave of CHAVES_BACKUP) {
      const valor = window.localStorage.getItem(chave);
      if (valor !== null) dados[chave] = valor;
    }
  }
  return { formato: BACKUP_FORMATO, versao: 1, exportadoEm: new Date().toISOString(), dados };
}

// Valida o arquivo e SUBSTITUI os dados atuais (chaves ausentes no backup são apagadas).
// Retorna uma mensagem de erro, ou null se deu certo.
export function importarTudo(texto: string): string | null {
  if (typeof window === "undefined") return "Indisponível fora do navegador.";
  let backup: unknown;
  try {
    backup = JSON.parse(texto);
  } catch {
    return "Arquivo não é um JSON válido.";
  }
  const b = backup as Partial<BackupTreino>;
  if (!b || b.formato !== BACKUP_FORMATO || b.versao !== 1 || typeof b.dados !== "object" || b.dados === null) {
    return "Arquivo não é um backup deste app.";
  }
  const dados = b.dados as Record<string, unknown>;
  for (const [chave, valor] of Object.entries(dados)) {
    if (!CHAVES_BACKUP.includes(chave) || typeof valor !== "string") return `Chave inválida no backup: ${chave}`;
    try {
      JSON.parse(valor);
    } catch {
      return `Conteúdo corrompido em ${chave}.`;
    }
  }
  try {
    for (const chave of CHAVES_BACKUP) {
      const valor = dados[chave];
      if (typeof valor === "string") gravarLocal(chave, valor);
      else window.localStorage.removeItem(chave);
    }
  } catch {
    return "Não foi possível gravar no armazenamento do dispositivo.";
  }
  return null;
}
