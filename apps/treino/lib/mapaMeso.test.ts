import { describe, expect, it } from "vitest";
import { SESSOES_POR_MESO } from "./program";
import { celulasDoMeso, celulasPorLetra, mapaMesoDe, sessoesDoMeso } from "./mapaMeso";
import type { RegistroSessao } from "./tipos";

describe("sessoesDoMeso", () => {
  const dia = (data: string, tipo: "A" | "B" | "C" | "D" | "E" = "A") => ({ data, tipo });

  it("as sessões depois do corte entram no meso 2, na ordem", () => {
    const r = sessoesDoMeso(2, [dia("2026-10-27", "A"), dia("2026-10-28", "B"), dia("2026-11-02", "C")]);
    expect(r).toEqual([{ dia: "27", tipo: "A" }, { dia: "28", tipo: "B" }, { dia: "02", tipo: "C" }]);
  });

  it("a 26ª sessão depois do corte já é do meso 3", () => {
    const datas = Array.from({ length: 26 }, (_, i) => dia(new Date(Date.UTC(2026, 9, 27 + i)).toISOString().slice(0, 10)));
    expect(sessoesDoMeso(2, datas)).toHaveLength(25);
    expect(sessoesDoMeso(3, datas)).toEqual([{ dia: datas[25].data.slice(8, 10), tipo: "A" }]);
  });

  it("meso 1 não tem sessões neste mapa", () => {
    expect(sessoesDoMeso(1, [dia("2026-10-27")])).toEqual([]);
  });
});

describe("celulasPorLetra", () => {
  it("cada sessão cai na coluna da sua letra, mesmo fora da fila", () => {
    // A, B feitas; treinou E antes de C: o E marca a coluna E, e a da vez é o A.
    const g = celulasPorLetra([{ dia: "17", tipo: "A" }, { dia: "18", tipo: "B" }, { dia: "19", tipo: "E" }], "A");
    expect(g[0][0]).toEqual({ estado: "feita", dia: "17" });
    expect(g[0][1]).toEqual({ estado: "feita", dia: "18" });
    expect(g[0][2]).toEqual({ estado: "pendente", dia: null });
    expect(g[0][4]).toEqual({ estado: "feita", dia: "19" });
    expect(g[1][0].estado).toBe("daVez");
  });

  it("a mesma letra repetida vai para a rodada seguinte", () => {
    const g = celulasPorLetra([{ dia: "01", tipo: "C" }, { dia: "08", tipo: "C" }], "D");
    expect(g[0][2].dia).toBe("01");
    expect(g[1][2].dia).toBe("08");
    expect(g[0][3].estado).toBe("daVez");
  });
});

describe("celulasDoMeso", () => {
  it("meso recém-aberto: só a primeira é a da vez", () => {
    const g = celulasDoMeso(0, []);
    expect(g.flat()).toHaveLength(SESSOES_POR_MESO);
    expect(g.flat().filter((c) => c.estado === "daVez")).toHaveLength(1);
    expect(g[0][0]).toEqual({ estado: "daVez", dia: null });
    expect(g[0][1].estado).toBe("pendente");
  });

  it("marca como feitas as anteriores, com o dia", () => {
    const g = celulasDoMeso(7, ["27", "28", "29", "30", "31", "01", "02"]);
    expect(g[0].every((c) => c.estado === "feita")).toBe(true);
    expect(g[1][0]).toEqual({ estado: "feita", dia: "01" });
    expect(g[1][2]).toEqual({ estado: "daVez", dia: null });
    expect(g.flat().filter((c) => c.estado === "feita")).toHaveLength(7);
    expect(g.flat().filter((c) => c.estado === "pendente")).toHaveLength(SESSOES_POR_MESO - 8);
    expect(g.flat().at(-1)).toEqual({ estado: "pendente", dia: null });
  });
});

describe("mapaMesoDe", () => {
  const sessao = (data: string, sessaoTipo: RegistroSessao["sessaoTipo"]): RegistroSessao => ({
    data,
    sessaoTipo,
    inicioISO: `${data}T10:00:00.000Z`,
    fimISO: `${data}T11:00:00.000Z`,
  });

  it("junta o status do meso 2 com os dias das sessões feitas depois do corte", () => {
    const sessoes = {
      "2026-10-26": [sessao("2026-10-26", "E")], // dia do corte: não entra nos dias
      "2026-10-27": [sessao("2026-10-27", "A")],
      "2026-10-29": [sessao("2026-10-29", "B")],
    };
    const { status, sessoes: doMeso, daVez } = mapaMesoDe({ log: [], sessoes }, "2026-10-04", "2026-10-30");
    expect(status).toMatchObject({ meso: 2, rodada: 1, concluidasNaRodada: 2 });
    expect(doMeso).toEqual([{ dia: "27", tipo: "A" }, { dia: "29", tipo: "B" }]);
    expect(daVez).toBe("C");
  });

  it("sem sessões depois do corte, o mapa do meso 2 fica sem dias", () => {
    const { status, sessoes: doMeso } = mapaMesoDe({ log: [], sessoes: { "2026-10-26": [sessao("2026-10-26", "E")] } }, "2026-10-04", "2026-10-27");
    expect(status.meso).toBe(2);
    expect(doMeso).toEqual([]);
  });
});
