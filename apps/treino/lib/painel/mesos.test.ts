import { describe, expect, it } from "vitest";
import { SESSOES } from "../exercicios";
import type { RegistroSessao, SerieRegistrada, SessaoTreino } from "../tipos";
import { montarMesos, planejadoPorMeso } from "./mesos";

const total = (m: Map<string, number>) => [...m.values()].reduce((a, b) => a + b, 0);

describe("planejadoPorMeso", () => {
  it("soma as séries de A a E por grupo (uma rodada = uma semana)", () => {
    expect(total(planejadoPorMeso(2))).toBe(114);
    expect(total(planejadoPorMeso(3))).toBe(115);
    expect(planejadoPorMeso(2).get("Glúteo")).toBe(8);
    expect(planejadoPorMeso(1).get("Glúteo")).toBeLessThan(planejadoPorMeso(2).get("Glúteo")!);
  });
});

function dia(i: number): string {
  const d = new Date(Date.UTC(2026, 10, 1 + i)); // 1/11 em diante
  return d.toISOString().slice(0, 10);
}

function historico(sessoesMeso1: { data: string; tipo: SessaoTreino }[], quantasDepois: number) {
  const log: SerieRegistrada[] = [];
  const sessoes: Record<string, RegistroSessao[]> = {};
  const marcar = (data: string, tipo: SessaoTreino, n: number) => {
    sessoes[data] = [...(sessoes[data] ?? []), { data, sessaoTipo: tipo, inicioISO: `${data}T10:00:00Z`, fimISO: `${data}T11:00:00Z` }];
    for (let k = 1; k <= n; k++) log.push({ exercicioId: "supino-inclinado-maquina", data, serieNumero: k, cargaKg: 50, reps: 8, sessao: tipo, registradoEm: `${data}T10:0${k}:00Z` });
  };
  for (const s of sessoesMeso1) marcar(s.data, s.tipo, 3);
  for (let i = 0; i < quantasDepois; i++) marcar(dia(i), SESSOES[i % 5], 4);
  return { log, sessoes, dataInicio: "2026-10-28" };
}

describe("montarMesos", () => {
  it("sem data de início devolve null", () => {
    expect(montarMesos({ log: [], sessoes: {}, dataInicio: null }, "2026-11-29")).toBeNull();
  });

  it("separa as séries por meso e deixa o deload fora da média semanal", () => {
    const h = historico([{ data: "2026-10-20", tipo: "A" }, { data: "2026-10-22", tipo: "C" }], 22);
    const r = montarMesos(h, "2026-11-30")!;
    const [m1, m2] = r.mesos;
    expect(m1.sessoesFeitas).toBe(2);
    expect(m1.grupos.find((g) => g.grupo === "Peito")!.feito).toBeGreaterThan(0);
    // 22 sessões depois do corte: 20 de treino + 2 de deload; só as 20 contam
    expect(m2.sessoesFeitas).toBe(20);
    expect(m2.atual).toBe(true);
    expect(r.status.isDeload).toBe(true);
    // 20 sessões em 20 dias (1/11 a 20/11) com 4 séries de peito cada = 80 séries em 20/7 semanas
    expect(m2.semanas).toBeCloseTo(20 / 7, 5);
    expect(m2.grupos.find((g) => g.grupo === "Peito")!.feito).toBeCloseTo(28, 0);
  });

  it("meso que ainda não começou fica sem 'feito'", () => {
    const r = montarMesos(historico([], 3), "2026-11-04")!;
    const m3 = r.mesos.find((m) => m.meso === 3)!;
    expect(m3.semanas).toBeNull();
    expect(m3.grupos.every((g) => g.feito === null)).toBe(true);
    expect(m3.seriesPlanejadasSemana).toBe(115);
  });

  it("conta sessões por tipo", () => {
    const r = montarMesos(historico([], 7), "2026-11-08")!;
    expect(r.frequencia.find((f) => f.tipo === "A")!.sessoes).toBe(2);
    expect(r.frequencia.find((f) => f.tipo === "E")!.sessoes).toBe(1);
  });
});
