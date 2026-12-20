import type { SessaoTreino } from "./tipos";
import { diasEntre, somaDias } from "./datas";
import { SESSOES } from "./exercicios";
import { sessoesConcluidasEm, type DadosTreino } from "./dados";

export type Historico = Pick<DadosTreino, "log" | "sessoes">;

// Programa sequencial: 1 rodada = todas as sessões (A+B+C+D+E). Rodadas 1–4 = treino, rodada 5 =
// deload, depois troca de mesociclo (todos os exercícios mudam). A contagem é por sessões
// concluídas, não por calendário: semana fraca alonga o meso, mas cada exercício recebe as
// mesmas 4 exposições.
export const SESSOES_POR_RODADA = SESSOES.length;
export const RODADAS_TREINO = 4;
export const RODADA_DELOAD = 5;
export const SESSOES_POR_MESO = SESSOES_POR_RODADA * RODADA_DELOAD;

// Mesos encerrados antes da hora. Sessões até `ate` (inclusive) fecham o meso `meso`; a primeira
// sessão depois dessa data abre o meso seguinte, na rodada 1.
//  - meso 1: encerrado antes do deload para entrar direto no meso 2.
//  - meso 3: encerrado na rodada 3 para começar já o meso 4 (recomposição corporal) com o
//    cotovelo protegido (epicondilite com dor forte).
export const FINS_ANTECIPADOS: readonly { meso: number; ate: string }[] = [
  { meso: 1, ate: "2026-10-26" },
  { meso: 3, ate: "2026-12-20" },
];
export const DATA_FIM_MESO_1 = FINS_ANTECIPADOS[0].ate;

// Último encerramento antecipado antes de `data` (o do meso 1 se `data` vier antes de todos).
function corteAntes(data: string): { meso: number; ate: string } {
  let corte = FINS_ANTECIPADOS[0];
  for (const f of FINS_ANTECIPADOS) if (f.ate < data) corte = f;
  return corte;
}

// Posição de cada sessão concluída no programa contínuo (0 = 1ª sessão do meso 1), para datas em
// ordem crescente. Sessões até DATA_FIM_MESO_1 são do meso 1 e ficam null.
export function indicesNoPrograma(datas: string[]): (number | null)[] {
  let atual: { meso: number; ate: string } | null = null;
  let j = 0;
  return datas.map((d) => {
    if (d <= DATA_FIM_MESO_1) return null;
    const corte = corteAntes(d);
    if (corte !== atual) {
      atual = corte;
      j = 0;
    }
    return SESSOES_POR_MESO * corte.meso + j++;
  });
}

export function proximaDaFila(sessao: SessaoTreino): SessaoTreino {
  return SESSOES[(SESSOES.indexOf(sessao) + 1) % SESSOES.length];
}

// Sessão sugerida para hoje: se hoje já começou/terminou alguma sessão do programa, é ela
// (o app não pula para a próxima no meio do dia). Senão, a seguinte à última concluída.
export function sessaoSugerida(dataInicioISO: string, hojeISO: string, h: Historico): SessaoTreino {
  const deHoje = (h.sessoes[hojeISO] ?? []).filter((r) => (SESSOES as string[]).includes(r.sessaoTipo));
  if (deHoje.length > 0) return deHoje[deHoje.length - 1].sessaoTipo as SessaoTreino;
  const concluidas = sessoesConcluidasEm(h, dataInicioISO);
  const ultima = concluidas[concluidas.length - 1];
  return ultima ? proximaDaFila(ultima.tipo) : "A";
}

export interface StatusPrograma {
  totalConcluidas: number;
  meso: number; // 1, 2, 3...
  rodada: number; // 1–5 (5 = deload)
  isDeload: boolean;
  concluidasNaRodada: number; // 0–4, sem contar a sessão de hoje
}

// Status da sessão que está sendo feita hoje. A própria sessão de hoje não entra na conta —
// senão, ao terminar a 5ª sessão da rodada, a tela pularia para a rodada seguinte.
export function getStatusPrograma(
  dataInicioISO: string,
  hojeISO: string,
  sessaoHoje: SessaoTreino | null,
  h: Historico,
): StatusPrograma {
  const anteriores = sessoesConcluidasEm(h, dataInicioISO).filter((s) => !(s.data === hojeISO && s.tipo === sessaoHoje));
  const corte = corteAntes(hojeISO);
  const total = SESSOES_POR_MESO * corte.meso + anteriores.filter((s) => s.data > corte.ate).length;
  const posNoMeso = total % SESSOES_POR_MESO;
  const rodada = Math.floor(posNoMeso / SESSOES_POR_RODADA) + 1;
  return {
    totalConcluidas: anteriores.length,
    meso: Math.floor(total / SESSOES_POR_MESO) + 1,
    rodada,
    isDeload: rodada === RODADA_DELOAD,
    concluidasNaRodada: posNoMeso % SESSOES_POR_RODADA,
  };
}

export function seriesDaRodada(series: number, isDeload: boolean): number {
  return isDeload ? Math.max(1, Math.ceil(series / 2)) : series;
}

// Janela de 14 dias a partir do início. Meta 10 sessões; menos de 8 → o programa cai
// para Upper/Lower 4x, sem renegociação.
const ADERENCIA_JANELA_DIAS = 14;
export const ADERENCIA_META = 10;
export const ADERENCIA_MINIMO = 8;

type DecisaoAderencia = "EM_ANDAMENTO" | "MANTER_5X" | "CAIR_UPPER_LOWER";

export interface StatusAderencia {
  inicio: string;
  fim: string; // último dia da janela (inclusivo)
  realizadas: number;
  diasRestantes: number; // 0 quando a janela acabou
  decisao: DecisaoAderencia;
}

// Regra literal da planilha: a decisão só sai quando a janela de 14 dias fecha.
// `diasRestantes` conta hoje; 0 = janela encerrada.
function decidirAderencia(realizadas: number, diasRestantes: number): DecisaoAderencia {
  if (diasRestantes > 0) return "EM_ANDAMENTO";
  return realizadas >= ADERENCIA_MINIMO ? "MANTER_5X" : "CAIR_UPPER_LOWER";
}

export function getStatusAderencia(dataInicioISO: string, hojeISO: string, h: Historico): StatusAderencia {
  const fim = somaDias(dataInicioISO, ADERENCIA_JANELA_DIAS - 1);
  const realizadas = sessoesConcluidasEm(h, dataInicioISO).filter((s) => s.data <= fim).length;
  const diasAteFim = diasEntre(hojeISO, fim);
  const diasRestantes = Math.max(0, Math.min(ADERENCIA_JANELA_DIAS, diasAteFim + 1));
  return { inicio: dataInicioISO, fim, realizadas, diasRestantes, decisao: decidirAderencia(realizadas, diasRestantes) };
}
