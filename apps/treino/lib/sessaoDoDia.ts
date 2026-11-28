import { sessaoSugerida, type Historico } from "./program";
import type { EscolhaDoDia, SessaoTreino } from "./tipos";

/** Escolha do usuário, ou a sugerida da fila quando ele não escolheu. Pode ser "DESCANSO". */
export const escolhaEfetiva = (escolha: EscolhaDoDia | null | undefined, sugerida: SessaoTreino): EscolhaDoDia =>
  escolha ?? sugerida;

/** Sessão que vale hoje; null em dia de descanso. */
export function sessaoEfetiva(
  dataInicio: string,
  hojeISO: string,
  escolha: EscolhaDoDia | null | undefined,
  historico: Historico,
): SessaoTreino | null {
  const e = escolhaEfetiva(escolha, sessaoSugerida(dataInicio, hojeISO, historico));
  return e === "DESCANSO" ? null : e;
}
