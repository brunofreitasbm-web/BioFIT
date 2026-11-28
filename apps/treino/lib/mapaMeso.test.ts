import { describe, expect, it } from "vitest";
import { SESSOES_POR_MESO } from "./program";
import { celulasDoMeso, diasDoMeso } from "./mapaMeso";

describe("diasDoMeso", () => {
  it("as sessões depois do corte entram no meso 2, na ordem", () => {
    expect(diasDoMeso(2, ["2026-10-27", "2026-10-28", "2026-11-02"])).toEqual(["27", "28", "02"]);
  });

  it("a 26ª sessão depois do corte já é do meso 3", () => {
    // 26 dias consecutivos a partir do corte: dia (DD) de cada um, na ordem.
    const datas = Array.from({ length: 26 }, (_, i) => new Date(Date.UTC(2026, 9, 27 + i)).toISOString().slice(0, 10));
    const dd = datas.map((d) => d.slice(8, 10));
    expect(diasDoMeso(2, datas)).toEqual(dd.slice(0, 25));
    expect(diasDoMeso(3, datas)).toEqual([dd[25]]);
  });

  it("meso 1 não tem sessões neste mapa", () => {
    expect(diasDoMeso(1, ["2026-10-27"])).toEqual([]);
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
