import {
  SESSOES_TREINO,
  type EscolhaDoDia,
  type PalpiteCalibracao,
  type RegistroBikeIndoor,
  type RegistroCorpo,
  type RegistroPostura,
  type RegistroSessao,
  type SerieRegistrada,
  type SerieRegistradaDe,
  type SessaoTreino,
} from "./tipos";
import { arred, media } from "./numeros";

// Tudo que as contas do app precisam, já lido. No navegador vem do localStorage
// (`lerDadosLocais` em storage.ts); no servidor, do backup sincronizado (`dadosDoBackup`).
// As funções puras abaixo recebem isto em vez de ler o storage, para o MCP chegar nos
// mesmos números que as telas.
export interface DadosTreino {
  log: SerieRegistrada[];
  sessoes: Record<string, RegistroSessao[]>;
  bike: Record<string, RegistroBikeIndoor>;
  palpites: PalpiteCalibracao[];
  escolhas: Record<string, EscolhaDoDia>;
  corpo: Record<string, RegistroCorpo>; // por `chave`
  postura: Record<string, RegistroPostura>; // por `chave`
  dataInicio: string | null;
}

// Chaves do localStorage deste app (as KEY_* abaixo) e quem é dono de cada prefixo:
//   treino:      dados do app principal; entram no backup e no sync (CHAVES_BACKUP).
//   biofit:      configuração do aparelho (token de sync, chave do Coach, bioimpedância); nunca sincronizadas.
//   biofit-ui:   preferências de interface do aparelho; nunca sincronizadas.
//   isabela:     área /isabela, com storage e backup próprios (lib/isabela/storage.ts), sem sync.
// Quem precisa de uma chave "treino:" (storage, merge, sync, servidor, painel) importa daqui.

export const BACKUP_FORMATO = "biofit-treino-backup";
export const PREFIXO_TREINO = "treino:";
export const KEY_LOG = "treino:log";
export const KEY_INICIO = "treino:dataInicio";
export const KEY_SESSOES = "treino:sessoesPorDia";
export const KEY_ESCOLHAS = "treino:escolhaPorDia";
export const KEY_BIKE = "treino:bikeIndoor";
export const KEY_CALIBRACAO = "treino:calibracaoRIR";
export const KEY_VERSAO = "treino:versaoPrograma";
export const KEY_ARQUIVO_PPL = "treino:arquivo:ppl-v4";
export const KEY_CORPO = "treino:corpo";
export const KEY_POSTURA = "treino:postura";
// Lápides das remoções, para o sync com merge não ressuscitar o que foi apagado.
export const KEY_REMOVIDOS = "treino:removidos";
// Quem gravou por último no servidor ("app" ou "mcp"). Só existe no backup do servidor.
export const KEY_ORIGEM = "treino:meta:origem";

// Rascunho local de uma sessão em andamento: uma chave por tipo de sessão, fora do prefixo
// "treino:" e fora do backup.
export const PREFIXO_RASCUNHO = "draft_session_";
export const chaveRascunho = (sessaoTipo: string) => `${PREFIXO_RASCUNHO}${sessaoTipo}`;

type CampoJson = Exclude<keyof DadosTreino, "dataInicio">;

// Chaves em JSON que viram um campo de DadosTreino, com o valor quando ausente/corrompida.
const CAMPOS_JSON: { [K in CampoJson]: { chave: string; padrao: () => DadosTreino[K] } } = {
  log: { chave: KEY_LOG, padrao: () => [] },
  sessoes: { chave: KEY_SESSOES, padrao: () => ({}) },
  bike: { chave: KEY_BIKE, padrao: () => ({}) },
  palpites: { chave: KEY_CALIBRACAO, padrao: () => [] },
  escolhas: { chave: KEY_ESCOLHAS, padrao: () => ({}) },
  corpo: { chave: KEY_CORPO, padrao: () => ({}) },
  postura: { chave: KEY_POSTURA, padrao: () => ({}) },
};

// Chaves lidas por `dadosDoBackup` (o que as contas do app consomem).
const CHAVES_DADOS = [...Object.values(CAMPOS_JSON).map((c) => c.chave), KEY_INICIO];
// Chaves que o backup e o sync levam (valor bruto do localStorage). KEY_ORIGEM fica de fora.
export const CHAVES_BACKUP = [...CHAVES_DADOS, KEY_VERSAO, KEY_ARQUIVO_PPL, KEY_REMOVIDOS];
// Chaves que guardam texto puro (não JSON).
export const CHAVES_TEXTO = [KEY_INICIO, KEY_VERSAO];

export function analisar<T>(bruto: string | null | undefined, padrao: T): T {
  if (!bruto) return padrao;
  try {
    return JSON.parse(bruto) as T;
  } catch {
    return padrao;
  }
}

// Monta os dados a partir do mapa chave → texto bruto (formato do backup / localStorage).
export function dadosDoBackup(dados: Record<string, string | null | undefined>): DadosTreino {
  const campo = <K extends CampoJson>(k: K): DadosTreino[K] => analisar(dados[CAMPOS_JSON[k].chave], CAMPOS_JSON[k].padrao());
  return {
    log: campo("log"),
    sessoes: campo("sessoes"),
    bike: campo("bike"),
    palpites: campo("palpites"),
    escolhas: campo("escolhas"),
    corpo: campo("corpo"),
    postura: campo("postura"),
    dataInicio: dados[KEY_INICIO] || null,
  };
}

export function ultimaExecucaoEm<S extends SerieRegistradaDe<string>>(log: S[], exercicioId: string, antesDe?: string): S[] {
  const registros = log.filter((s) => s.exercicioId === exercicioId && (!antesDe || s.data < antesDe));
  if (registros.length === 0) return [];
  const ultimaData = registros.reduce((max, r) => (r.data > max ? r.data : max), registros[0].data);
  return registros.filter((r) => r.data === ultimaData).sort((a, b) => a.serieNumero - b.serieNumero);
}


export interface SessaoConcluida<T extends string = SessaoTreino> {
  data: string;
  tipo: T;
  quando: string; // ISO — para ordenar sessões do mesmo dia
}

interface HistoricoDe {
  log: { data: string; sessao?: string; cargaKg: number | null; reps: number | null; registradoEm: string }[];
  sessoes: Record<string, { data: string; sessaoTipo: string; fimISO: string | null }[]>;
}

// Uma sessão conta como concluída se foi terminada no timer OU se tem série registrada
// (quem esquece de apertar "Terminar" não perde a sessão). `tipos` lista os tipos do
// programa da área (o app principal A–E; o /isabela A–D); `dataInicioISO` descarta o que veio antes.
export function sessoesConcluidasDe<T extends string>(
  d: HistoricoDe,
  tipos: readonly T[],
  dataInicioISO = "",
): SessaoConcluida<T>[] {
  const porChave = new Map<string, SessaoConcluida<T>>();
  for (const lista of Object.values(d.sessoes)) {
    for (const r of lista) {
      if (!r.fimISO || r.data < dataInicioISO || !(tipos as readonly string[]).includes(r.sessaoTipo)) continue;
      porChave.set(`${r.data}:${r.sessaoTipo}`, { data: r.data, tipo: r.sessaoTipo as T, quando: r.fimISO });
    }
  }
  for (const s of d.log) {
    if (!s.sessao || s.data < dataInicioISO || (s.cargaKg === null && s.reps === null)) continue;
    const chave = `${s.data}:${s.sessao}`;
    const atual = porChave.get(chave);
    if (!atual || s.registradoEm > atual.quando) porChave.set(chave, { data: s.data, tipo: s.sessao as T, quando: s.registradoEm });
  }
  return Array.from(porChave.values()).sort((a, b) => (a.quando < b.quando ? -1 : 1));
}

// Registros do PPL não entram: têm tipo PUSH/PULL/LEGS e séries sem `sessao`.
export function sessoesConcluidasEm(d: Pick<DadosTreino, "log" | "sessoes">, dataInicioISO: string): SessaoConcluida[] {
  return sessoesConcluidasDe(d, SESSOES_TREINO, dataInicioISO);
}

export function diasTreinadosUnicosEm(d: {
  log: { data: string }[];
  sessoes: Record<string, { data: string; fimISO: string | null }[]>;
}): string[] {
  const dias = new Set(d.log.map((s) => s.data));
  for (const lista of Object.values(d.sessoes)) {
    for (const sessao of lista) {
      if (sessao.fimISO) dias.add(sessao.data);
    }
  }
  return Array.from(dias).sort();
}

// Erro médio (real − palpite) da calibração. O "real" é a última série registrada do
// exercício naquele dia. Erro médio > 2 = você para cedo demais.
export function erroMedioCalibracaoEm(d: Pick<DadosTreino, "log" | "palpites">): { amostras: number; erroMedio: number | null } {
  const erros: number[] = [];
  for (const p of d.palpites) {
    const doDia = d.log.filter((s) => s.exercicioId === p.exercicioId && s.data === p.data && s.reps !== null);
    if (doDia.length === 0) continue;
    const ultima = doDia.reduce((a, b) => (b.serieNumero > a.serieNumero ? b : a));
    erros.push((ultima.reps as number) - p.palpite);
  }
  if (erros.length === 0) return { amostras: 0, erroMedio: null };
  return { amostras: erros.length, erroMedio: arred(media(erros)!) };
}
