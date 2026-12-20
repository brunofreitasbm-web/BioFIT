import { describe, expect, it } from "vitest";
import { getStatusAderencia, getStatusPrograma, indicesNoPrograma, seriesDaRodada, sessaoSugerida } from "./program";
import type { RegistroSessao } from "./tipos";

const sessao = (data: string, sessaoTipo: RegistroSessao["sessaoTipo"]): RegistroSessao => ({
  data,
  sessaoTipo,
  inicioISO: `${data}T10:00:00.000Z`,
  fimISO: `${data}T11:00:00.000Z`,
  atualizadoEm: `${data}T11:00:00.000Z`,
});

describe("getStatusPrograma — meso 1 encerrado sem deload", () => {
  const antigas = { "2026-10-26": [sessao("2026-10-26", "E")] };

  it("com só o histórico do meso 1, já está no meso 2, rodada 1", () => {
    const s = getStatusPrograma("2026-10-04", "2026-10-27", "A", { log: [], sessoes: antigas });
    expect(s).toMatchObject({ meso: 2, rodada: 1, isDeload: false, concluidasNaRodada: 0 });
  });

  it("sessões novas avançam a rodada do meso 2", () => {
    const sessoes = { ...antigas, "2026-10-27": [sessao("2026-10-27", "A")], "2026-10-28": [sessao("2026-10-28", "B")] };
    const s = getStatusPrograma("2026-10-04", "2026-10-29", "C", { log: [], sessoes });
    expect(s).toMatchObject({ meso: 2, rodada: 1, concluidasNaRodada: 2 });
  });
});

// n sessões concluídas, uma por dia a partir de `inicio`, seguindo a fila A→E a partir de `primeira`.
const FILA = ["A", "B", "C", "D", "E"] as const;
function historico(n: number, inicio: string, primeira = 0) {
  const sessoes: Record<string, RegistroSessao[]> = {};
  for (let i = 0; i < n; i++) {
    const data = new Date(Date.parse(`${inicio}T12:00:00Z`) + i * 86_400_000).toISOString().slice(0, 10);
    sessoes[data] = [sessao(data, FILA[(primeira + i) % 5])];
  }
  return { log: [], sessoes };
}

describe("getStatusPrograma — rodadas e deload do meso 2", () => {
  // "Hoje" antes do corte do meso 3 (FINS_ANTECIPADOS), para a contagem seguir só as 25 por meso.
  const status = (n: number) => getStatusPrograma("2026-10-04", "2026-12-01", null, historico(n, "2026-10-27"));

  it("depois de 4 rodadas completas a próxima é o deload", () => {
    expect(status(19)).toMatchObject({ meso: 2, rodada: 4, isDeload: false, concluidasNaRodada: 4 });
    expect(status(20)).toMatchObject({ meso: 2, rodada: 5, isDeload: true, concluidasNaRodada: 0 });
    expect(status(24)).toMatchObject({ meso: 2, rodada: 5, isDeload: true, concluidasNaRodada: 4 });
  });

  it("depois do deload começa o meso 3 na rodada 1", () => {
    expect(status(25)).toMatchObject({ meso: 3, rodada: 1, isDeload: false, concluidasNaRodada: 0 });
  });

  it("a sessão de hoje já registrada não conta (não pula de rodada ao terminar a 5ª)", () => {
    const h = historico(5, "2026-10-27"); // A..E, a última (E) em 2026-10-31
    const s = getStatusPrograma("2026-10-04", "2026-10-31", "E", h);
    expect(s).toMatchObject({ rodada: 1, concluidasNaRodada: 4, totalConcluidas: 4 });
  });
});

describe("seriesDaRodada", () => {
  it("no deload corta pela metade, arredondando para cima e com mínimo de 1", () => {
    expect(seriesDaRodada(4, true)).toBe(2);
    expect(seriesDaRodada(3, true)).toBe(2);
    expect(seriesDaRodada(1, true)).toBe(1);
    expect(seriesDaRodada(0, true)).toBe(1);
  });
  it("fora do deload não altera", () => {
    expect(seriesDaRodada(3, false)).toBe(3);
  });
});

describe("sessaoSugerida", () => {
  it("sem histórico começa na A", () => {
    expect(sessaoSugerida("2026-10-04", "2026-11-02", { log: [], sessoes: {} })).toBe("A");
  });

  it("depois da última concluída vem a seguinte da fila, e depois da E volta para A", () => {
    expect(sessaoSugerida("2026-10-04", "2026-11-02", historico(2, "2026-10-30"))).toBe("C"); // A, B feitas
    expect(sessaoSugerida("2026-10-04", "2026-11-05", historico(5, "2026-10-30"))).toBe("A"); // ... E feita
  });

  it("se hoje já tem sessão, mantém a de hoje mesmo concluída ou em andamento", () => {
    const h = historico(2, "2026-10-30"); // A em 30/10, B em 31/10
    h.sessoes["2026-11-01"] = [{ ...sessao("2026-11-01", "D"), fimISO: null }];
    expect(sessaoSugerida("2026-10-04", "2026-11-01", h)).toBe("D");
    expect(sessaoSugerida("2026-10-04", "2026-11-02", h)).toBe("C"); // D em andamento não conta como concluída
  });
});

describe("getStatusAderencia", () => {
  // Janela de 14 dias: 2026-11-01 a 2026-11-14.
  const status = (hoje: string, n: number, extra: string[] = []) => {
    const h = historico(n, "2026-11-01");
    for (const d of extra) h.sessoes[d] = [sessao(d, "A")];
    return getStatusAderencia("2026-11-01", hoje, h);
  };

  it("com a janela aberta ainda não decide, mesmo com poucas sessões", () => {
    expect(status("2026-11-10", 3)).toMatchObject({ fim: "2026-11-14", realizadas: 3, diasRestantes: 5, decisao: "EM_ANDAMENTO" });
  });

  it("o último dia da janela ainda conta como em andamento", () => {
    expect(status("2026-11-14", 3)).toMatchObject({ diasRestantes: 1, decisao: "EM_ANDAMENTO" });
  });

  it("fechada a janela, 8 ou mais sessões mantém o 5x; menos cai para upper/lower", () => {
    expect(status("2026-11-15", 8)).toMatchObject({ diasRestantes: 0, decisao: "MANTER_5X" });
    expect(status("2026-11-15", 7)).toMatchObject({ diasRestantes: 0, decisao: "CAIR_UPPER_LOWER" });
  });

  it("sessões depois do fim da janela não entram na contagem", () => {
    expect(status("2026-11-20", 7, ["2026-11-15", "2026-11-18"])).toMatchObject({ realizadas: 7, decisao: "CAIR_UPPER_LOWER" });
  });
});

describe("getStatusPrograma — meso 3 encerrado na rodada 3 (recomposição)", () => {
  // 38 sessões até 20/12/2026: o meso 3 parou na rodada 3; a próxima já é o meso 4, rodada 1.
  const h = historico(38, "2026-11-13");

  it("no dia do corte ainda é o meso 3", () => {
    expect(getStatusPrograma("2026-10-04", "2026-12-20", "B", h)).toMatchObject({ meso: 3, rodada: 3 });
  });

  it("no dia seguinte começa o meso 4 na rodada 1, e as novas sessões avançam a partir dele", () => {
    expect(getStatusPrograma("2026-10-04", "2026-12-21", null, h)).toMatchObject({ meso: 4, rodada: 1, concluidasNaRodada: 0, isDeload: false });
    const depois = historico(43, "2026-11-13"); // +5 sessões, 21–25/12
    expect(getStatusPrograma("2026-10-04", "2026-12-26", null, depois)).toMatchObject({ meso: 4, rodada: 2, concluidasNaRodada: 0 });
  });

  it("indicesNoPrograma recomeça no meso 4 depois do corte", () => {
    expect(indicesNoPrograma(["2026-10-26", "2026-10-27", "2026-12-20", "2026-12-21", "2026-12-22"])).toEqual([null, 25, 26, 75, 76]);
  });
});
