import { analisar } from "./dados";

// Leitura/gravação de chaves JSON no localStorage, comum ao app principal e ao /isabela.
// `aoGravar` roda depois de cada gravação (o principal agenda o sync com o servidor; o /isabela
// não tem sync e não passa nada).
export function criarArmazenamentoLocal(aoGravar?: () => void) {
  function gravarLocal(chave: string, valor: string): void {
    window.localStorage.setItem(chave, valor);
    aoGravar?.();
  }

  // Grava um valor como JSON; false se o storage recusar (cota cheia, aba privada).
  function gravarJson(chave: string, valor: unknown): boolean {
    try {
      gravarLocal(chave, JSON.stringify(valor));
      return true;
    } catch {
      return false;
    }
  }

  // Lê e interpreta uma chave JSON; sem storage (servidor, aba privada) ou com conteúdo
  // corrompido devolve `padrao`.
  function lerLocal<T>(chave: string, padrao: T): T {
    if (typeof window === "undefined") return padrao;
    try {
      return analisar(window.localStorage.getItem(chave), padrao);
    } catch {
      return padrao;
    }
  }

  return { gravarLocal, gravarJson, lerLocal };
}

// Lê uma chave crua; null se não existe ou se o storage recusa (aba privada, fora do navegador).
export function lerChave(chave: string): string | null {
  try {
    return window.localStorage.getItem(chave);
  } catch {
    return null;
  }
}

// Grava (ou remove, com `valor` null) uma chave fora do registro de dados do app, sem disparar
// o sync. false se o storage recusar (cota cheia, aba privada, fora do navegador).
export function tentarGravar(chave: string, valor: string | null): boolean {
  try {
    if (valor === null) window.localStorage.removeItem(chave);
    else window.localStorage.setItem(chave, valor);
    return true;
  } catch {
    return false;
  }
}

// `comSerie` e as funções `*NoMapa` alteram o log/mapa recebido no lugar.

interface ChaveSerie {
  exercicioId: string;
  data: string;
  serieNumero: number;
}

export function comSerie<S extends ChaveSerie>(log: S[], entry: S): S[] {
  const idx = log.findIndex((s) => s.exercicioId === entry.exercicioId && s.data === entry.data && s.serieNumero === entry.serieNumero);
  if (idx >= 0) log[idx] = entry;
  else log.push(entry);
  return log;
}

export function seriesDoExercicioNaDataEm<S extends ChaveSerie>(log: S[], exercicioId: string, data: string): S[] {
  return log.filter((s) => s.exercicioId === exercicioId && s.data === data).sort((a, b) => a.serieNumero - b.serieNumero);
}

interface SessaoDoDia<T extends string> {
  data: string;
  sessaoTipo: T;
  inicioISO: string;
  fimISO: string | null;
  atualizadoEm?: string;
}

export function iniciarNoMapa<T extends string>(map: Record<string, SessaoDoDia<T>[]>, data: string, sessaoTipo: T): void {
  const lista = map[data] ?? [];
  const idx = lista.findIndex((r) => r.sessaoTipo === sessaoTipo);
  const agora = new Date().toISOString();
  const novo = { data, sessaoTipo, inicioISO: agora, fimISO: null, atualizadoEm: agora };
  if (idx >= 0) lista[idx] = novo;
  else lista.push(novo);
  map[data] = lista;
}

// false quando não há sessão aberta daquele tipo no dia.
export function terminarNoMapa<T extends string>(map: Record<string, SessaoDoDia<T>[]>, data: string, sessaoTipo: T): boolean {
  const atual = (map[data] ?? []).find((r) => r.sessaoTipo === sessaoTipo);
  if (!atual) return false;
  atual.fimISO = new Date().toISOString();
  atual.atualizadoEm = atual.fimISO;
  return true;
}

export function reabrirNoMapa<T extends string>(map: Record<string, SessaoDoDia<T>[]>, data: string, sessaoTipo: T): boolean {
  const atual = (map[data] ?? []).find((r) => r.sessaoTipo === sessaoTipo);
  if (!atual) return false;
  atual.fimISO = null;
  atual.atualizadoEm = new Date().toISOString();
  return true;
}
