import { SESSAO_NOME } from "../exercicios";
import { getStatusPrograma, type StatusPrograma } from "../program";
import { sessaoEfetiva } from "../sessaoDoDia";
import { getDataInicio, getSessaoEscolhida } from "../storage";
import type { SessaoTreino } from "../tipos";
import type { ContextoTreinoIA } from "./prompts";

interface BiometriaGarminBruta {
  bodyBattery?: number | null;
  sonoHoras?: number | null;
  stress?: number | null;
  hrvStatus?: string | null;
}

export function biometriaParaContexto(b: BiometriaGarminBruta): NonNullable<ContextoTreinoIA["biometriaGarmin"]> {
  return {
    bodyBattery: b.bodyBattery ?? undefined,
    sonoHoras: b.sonoHoras ?? undefined,
    stress: b.stress ?? undefined,
    hrvStatus: b.hrvStatus ?? undefined,
  };
}

/** Sessão do dia e posição no programa. */
export function contextoBaseDe(sessao: SessaoTreino | null, status: Pick<StatusPrograma, "meso" | "rodada" | "isDeload">): ContextoTreinoIA {
  return {
    sessao,
    sessaoNome: sessao ? SESSAO_NOME[sessao] : "Descanso",
    statusPrograma: { meso: status.meso, rodada: status.rodada, isDeload: status.isDeload },
  };
}

/** O mesmo, lendo início do programa e escolha do dia do storage local. */
export function montarContextoBase(hojeISO: string): ContextoTreinoIA {
  const dataInicio = getDataInicio() ?? hojeISO;
  const sessao = sessaoEfetiva(dataInicio, hojeISO, getSessaoEscolhida(hojeISO));
  return contextoBaseDe(sessao, getStatusPrograma(dataInicio, hojeISO, sessao));
}
