import { SESSAO_NOME } from "../exercicios";
import { getStatusPrograma } from "../program";
import { sessaoEfetiva } from "../sessaoDoDia";
import { getDataInicio, getSessaoEscolhida } from "../storage";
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

/** Sessão do dia e posição no programa, lidos do storage local. */
export function montarContextoBase(hojeISO: string): ContextoTreinoIA {
  const dataInicio = getDataInicio() ?? hojeISO;
  const sessao = sessaoEfetiva(dataInicio, hojeISO, getSessaoEscolhida(hojeISO));
  const { meso, rodada, isDeload } = getStatusPrograma(dataInicio, hojeISO, sessao);
  return {
    sessao,
    sessaoNome: sessao ? SESSAO_NOME[sessao] : "Descanso",
    statusPrograma: { meso, rodada, isDeload },
  };
}
