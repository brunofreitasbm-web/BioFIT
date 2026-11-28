import { celulasDoMeso } from "@/lib/mapaMeso";
import { SESSOES_POR_RODADA, type StatusPrograma } from "@/lib/program";

// Grade rodadas × sessões do mesociclo corrente, com o estado de cada sessão
// (feita / a da vez / pendente). `dias` são os dias do mês das sessões feitas, na ordem.
export function gradeDoMeso(status: StatusPrograma, dias: string[] = []) {
  const concluidasNoMeso = (status.rodada - 1) * SESSOES_POR_RODADA + status.concluidasNaRodada;
  return celulasDoMeso(concluidasNoMeso, dias);
}
