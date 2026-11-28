// Montagem do contexto do Coach a partir do storage local (navegador). Fica separado de
// contextoBase/contextoIntegrado, que são puros e rodam também no servidor.
import { getStatusPrograma } from "../program";
import { sessaoEfetiva } from "../sessaoDoDia";
import { getDataInicio, getHistorico, getLog, getMedicoes, getSessaoEscolhida } from "../storage";
import type { ContextoTreinoIA, GarminJanela } from "./prompts";
import { contextoBaseDe } from "./contextoBase";
import { contextoIntegrado } from "./contextoIntegrado";

/** Sessão do dia e posição no programa, lendo início do programa e escolha do dia. */
export function montarContextoBase(hojeISO: string): ContextoTreinoIA {
  const dataInicio = getDataInicio() ?? hojeISO;
  const historico = getHistorico();
  const sessao = sessaoEfetiva(dataInicio, hojeISO, getSessaoEscolhida(hojeISO), historico);
  return contextoBaseDe(sessao, getStatusPrograma(dataInicio, hojeISO, sessao, historico));
}

export const contextoIntegradoLocal = (garmin: GarminJanela | null) => contextoIntegrado(garmin, getLog(), getMedicoes());
