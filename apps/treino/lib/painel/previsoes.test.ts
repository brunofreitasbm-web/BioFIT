import { describe, expect, it } from "vitest";
import type { StatusPrograma } from "../program";
import { ateODeload, metasPorGrupo, projetar1RM, simularCarga, simularVolume } from "./previsoes";

const st = (rodada: number, concluidasNaRodada: number): StatusPrograma => ({ totalConcluidas: 0, meso: 3, rodada, isDeload: rodada === 5, concluidasNaRodada });

describe("ateODeload", () => {
  it("rodada 3 com 0 feitas: 5 da rodada 3 + 5 da rodada 4", () => {
    expect(ateODeload(st(3, 0), "2026-12-19").sessoes).toBe(10);
    expect(ateODeload(st(3, 0), "2026-12-19").dataISO).toBe("2027-01-02");
  });
  it("rodada 4 com 4 feitas: falta 1; deload: 0 e sem data", () => {
    expect(ateODeload(st(4, 4), "2026-12-19").sessoes).toBe(1);
    expect(ateODeload(st(5, 0), "2026-12-19")).toMatchObject({ sessoes: 0, dataISO: null });
  });
});

describe("projetar1RM", () => {
  const pts = (v: number[]) => v.map((e1rm, i) => ({ data: new Date(Date.UTC(2026, 10, 1 + i * 7)).toISOString().slice(0, 10), e1rm }));
  it("tendência linear de +2 kg por semana", () => {
    const p = projetar1RM(pts([100, 102, 104, 106, 108]), 4)!;
    expect(p.porSemana).toBeCloseTo(2, 5);
    expect(p.futuro).toBeCloseTo(116, 5);
    expect(p.r2).toBeCloseTo(1, 5);
  });
  it("sem dados suficientes não projeta", () => {
    expect(projetar1RM(pts([100, 101, 102]))).toBeNull();
    expect(projetar1RM([{ data: "2026-12-01", e1rm: 1 }, { data: "2026-12-02", e1rm: 1 }, { data: "2026-12-03", e1rm: 1 }, { data: "2026-12-04", e1rm: 1 }])).toBeNull();
  });
});

describe("metas e simulações", () => {
  it("28 dias → séries por semana contra a meta 10–20", () => {
    const m = metasPorGrupo(new Map([["Peito", 60], ["Tríceps", 31], ["Core", 0]]), ["Core"]);
    expect(m.map((x) => x.situacao)).toEqual(["dentro", "abaixo", "sem_meta"]);
    expect(m[1].seriesPorSemana).toBeCloseTo(7.75, 2);
  });
  it("simula séries extras e ganho de carga", () => {
    expect(simularVolume(7.75, 3)).toMatchObject({ depois: 10.75, situacao: "dentro" });
    expect(simularCarga(100, 1.25, 8)).toBe(110);
  });
});
