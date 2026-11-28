import { analisar, diasTreinadosUnicosEm, sessoesConcluidasDe, ultimaExecucaoEm, type SessaoConcluida as SessaoConcluidaDe } from "@/lib/dados";
import type { RegistroSessao, SerieRegistrada, SessaoTreino } from "./tipos";

export { diasTreinadosUnicosEm, ultimaExecucaoEm };

// Tudo que as contas do app precisam, já lido do localStorage (`lerDadosLocais` em storage.ts).
// As funções puras abaixo recebem isto em vez de ler o storage, para serem testáveis.
export interface DadosTreino {
  log: SerieRegistrada[];
  sessoes: Record<string, RegistroSessao[]>;
  trocas: Record<string, string>; // posição ("A1") → id do exercício escolhido
}

export const KEY_LOG = "isabela:log";
export const KEY_SESSOES = "isabela:sessoesPorDia";
export const KEY_TROCAS = "isabela:trocas";
// O que já foi comemorado (conquistas, nível, treinos), para cada marco ser celebrado uma vez só.
export const KEY_CELEBRADO = "isabela:celebrado";

// Monta os dados a partir do mapa chave → texto bruto (formato do localStorage).
export function dadosDoBackup(dados: Record<string, string | null | undefined>): DadosTreino {
  return {
    log: analisar<SerieRegistrada[]>(dados[KEY_LOG], []),
    sessoes: analisar<Record<string, RegistroSessao[]>>(dados[KEY_SESSOES], {}),
    trocas: analisar<Record<string, string>>(dados[KEY_TROCAS], {}),
  };
}

// ===== Sessões concluídas do programa (fila A → D) =====

const SESSOES_PROGRAMA: SessaoTreino[] = ["A", "B", "C", "D"];

export function ehSessaoDoPrograma(tipo: string): tipo is SessaoTreino {
  return (SESSOES_PROGRAMA as string[]).includes(tipo);
}

export type SessaoConcluida = SessaoConcluidaDe<SessaoTreino>;

export function sessoesConcluidasEm(d: Pick<DadosTreino, "log" | "sessoes">): SessaoConcluida[] {
  return sessoesConcluidasDe(d, ehSessaoDoPrograma);
}
