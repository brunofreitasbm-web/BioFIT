import { sessoesConcluidasEm } from "./dados";
import { SESSOES } from "./exercicios";
import type { SessaoTreino } from "./tipos";
import { DATA_FIM_MESO_1, getStatusPrograma, indicesNoPrograma, proximaDaFila, RODADA_DELOAD, SESSOES_POR_MESO, SESSOES_POR_RODADA, type Historico, type StatusPrograma } from "./program";

type EstadoCelula = "feita" | "daVez" | "pendente";

interface CelulaMapa {
  estado: EstadoCelula;
  dia: string | null; // dia do mês (DD) em que a sessão foi feita
}

export interface SessaoNoMeso {
  dia: string; // dia do mês (DD)
  tipo: SessaoTreino;
}

// Sessões (dia + letra) do meso `meso`, na ordem em que foram feitas. `sessoes` são as concluídas
// depois de DATA_FIM_MESO_1, em ordem; a posição de cada uma no programa vem de `indicesNoPrograma`
// (que respeita os mesos encerrados antes da hora) e o meso é floor(posição / 25) + 1.
// Antes do corte não há sessões do meso 1 aqui: o mapa de um meso 1 fica sem dias.
export function sessoesDoMeso(meso: number, sessoes: { data: string; tipo: SessaoTreino }[]): SessaoNoMeso[] {
  const doMeso: SessaoNoMeso[] = [];
  const indices = indicesNoPrograma(sessoes.map((s) => s.data));
  sessoes.forEach((s, j) => {
    const indice = indices[j];
    if (indice !== null && Math.floor(indice / SESSOES_POR_MESO) + 1 === meso) doMeso.push({ dia: s.data.slice(8, 10), tipo: s.tipo });
  });
  return doMeso;
}

// Grade rodadas × letras: cada sessão feita vai para a coluna da sua letra (A–E), na primeira
// rodada em que essa letra ainda está livre — treinar fora da fila (ex.: E antes de C) marca o E,
// não a próxima coluna. `daVez` é a letra que a fila indica a seguir.
export function celulasPorLetra(feitas: SessaoNoMeso[], daVez: SessaoTreino | null): CelulaMapa[][] {
  const grade: CelulaMapa[][] = Array.from({ length: RODADA_DELOAD }, () =>
    Array.from({ length: SESSOES_POR_RODADA }, () => ({ estado: "pendente" as EstadoCelula, dia: null as string | null })),
  );
  const livre = (col: number) => grade.findIndex((linha) => linha[col].estado === "pendente");
  for (const s of feitas) {
    const col = SESSOES.indexOf(s.tipo);
    const r = col < 0 ? -1 : livre(col);
    if (r >= 0) grade[r][col] = { estado: "feita", dia: s.dia };
  }
  const colVez = daVez ? SESSOES.indexOf(daVez) : -1;
  const rVez = colVez < 0 ? -1 : livre(colVez);
  if (rVez >= 0) grade[rVez][colVez] = { estado: "daVez", dia: null };
  return grade;
}

// Grade rodadas × sessões. `concluidasNoMeso` é a posição dentro do meso (0–24): as anteriores
// estão feitas e a da posição é a da vez.
export function celulasDoMeso(concluidasNoMeso: number, dias: string[]): CelulaMapa[][] {
  return Array.from({ length: RODADA_DELOAD }, (_, r) =>
    Array.from({ length: SESSOES_POR_RODADA }, (_, i) => {
      const posicao = r * SESSOES_POR_RODADA + i;
      const estado: EstadoCelula = posicao < concluidasNoMeso ? "feita" : posicao === concluidasNoMeso ? "daVez" : "pendente";
      return { estado, dia: estado === "feita" ? (dias[posicao] ?? null) : null };
    }),
  );
}

// Status do programa, sessões feitas no meso atual (dia + letra) e a letra da vez, para o MapaMeso.
export function mapaMesoDe(
  h: Historico,
  dataInicioISO: string,
  hojeISO: string,
): { status: StatusPrograma; sessoes: SessaoNoMeso[]; daVez: SessaoTreino | null } {
  const status = getStatusPrograma(dataInicioISO, hojeISO, null, h);
  const concluidas = sessoesConcluidasEm(h, dataInicioISO);
  const depoisDoCorte = concluidas.filter((s) => s.data > DATA_FIM_MESO_1).map((s) => ({ data: s.data, tipo: s.tipo as SessaoTreino }));
  const ultima = concluidas[concluidas.length - 1];
  return {
    status,
    sessoes: sessoesDoMeso(status.meso, depoisDoCorte),
    daVez: ultima ? proximaDaFila(ultima.tipo as SessaoTreino) : "A",
  };
}
