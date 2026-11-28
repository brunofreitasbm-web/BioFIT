import { describe, expect, it } from "vitest";
import type { ExercicioCatalogo } from "./exercicios";
import {
  calcularFrequenciaPorGrupo,
  calcularFrequenciaPorSessao,
  calcularVolumePorGrupo,
  formatarSeries,
  historicoExercicio,
  recordesPessoais,
  semanasNoPeriodo,
  totalSeriesNoPeriodo,
} from "./relatorio";
import type { RegistroSessao, SerieRegistrada } from "./tipos";

const HOJE = new Date(2026, 9, 24, 12); // 24/10/2026, hora local
const CATALOGO: Record<string, ExercicioCatalogo> = {
  supino: { nome: "Supino", grupoMuscular: "Peito", secundarios: { Tríceps: 0.5 } },
  remada: { nome: "Remada", grupoMuscular: "Costas" },
};
const catalogo = (id: string) => CATALOGO[id];
const s = (exercicioId: string, data: string, cargaKg: number | null, reps: number | null, n = 1): SerieRegistrada => ({
  exercicioId, data, serieNumero: n, cargaKg, reps, registradoEm: `${data}T10:00:00Z`,
});

describe("calcularVolumePorGrupo", () => {
  const log = [
    s("supino", "2026-10-20", 50, 8, 1), s("supino", "2026-10-20", 50, 8, 2), s("supino", "2026-10-22", 50, 7),
    s("remada", "2026-10-22", 40, 10, 1), s("remada", "2026-10-18", 40, 10, 2), // 18/10 = primeiro dia da janela de 7 dias
    s("remada", "2026-10-17", 40, 10, 3), // fora da janela
    s("supino", "2026-10-21", null, null), // série vazia
    s("desconhecido", "2026-10-21", 10, 10), // fora do catálogo
  ];

  it("soma diretas e indiretas por grupo, só dentro da janela, ignorando vazias e ids desconhecidos", () => {
    const v = calcularVolumePorGrupo(7, HOJE, log, catalogo);
    const por = Object.fromEntries(v.map((g) => [g.grupo, g]));
    expect(por.Peito).toMatchObject({ seriesDiretas: 3, seriesIndiretas: 0, seriesFeitas: 3 });
    expect(por.Costas).toMatchObject({ seriesDiretas: 2, seriesFeitas: 2 });
    expect(por["Tríceps"]).toMatchObject({ seriesDiretas: 0, seriesIndiretas: 1.5, seriesFeitas: 1.5 });
    expect(totalSeriesNoPeriodo(v)).toBe(5);
  });

  it("ordena por volume efetivo e o % é a fatia do total efetivo", () => {
    const v = calcularVolumePorGrupo(7, HOJE, log, catalogo);
    expect(v.slice(0, 3).map((g) => g.grupo)).toEqual(["Peito", "Costas", "Tríceps"]);
    expect(v[0].pct).toBeCloseTo((3 / 6.5) * 100, 6);
    expect(v.reduce((a, g) => a + g.pct, 0)).toBeCloseTo(100, 6);
  });

  it("lista todos os grupos mesmo sem séries; sem dados, tudo zerado", () => {
    const vazio = calcularVolumePorGrupo(7, HOJE, [], catalogo);
    expect(new Set(vazio.map((g) => g.grupo))).toEqual(
      new Set(["Peito", "Costas", "Deltoides", "Bíceps", "Tríceps", "Quadríceps", "Posterior", "Glúteo", "Panturrilha", "Postura", "Core"]),
    );
    expect(vazio.every((g) => g.seriesFeitas === 0 && g.pct === 0)).toBe(true);
  });

  it("'tudo' não corta por data", () => {
    expect(totalSeriesNoPeriodo(calcularVolumePorGrupo("tudo", HOJE, log, catalogo))).toBe(6);
  });
});

describe("semanasNoPeriodo e formatarSeries", () => {
  it("período fixo vira semanas, com mínimo de uma", () => {
    expect(semanasNoPeriodo(14, HOJE, [])).toBe(2);
    expect(semanasNoPeriodo(3, HOJE, [])).toBe(1);
  });

  it("'tudo' conta desde a primeira série (inclusive)", () => {
    // 11/10 00:00 até 24/10 12:00 = 13,5 dias, +1 pelo dia inicial
    expect(semanasNoPeriodo("tudo", HOJE, [s("supino", "2026-10-20", 1, 1), s("supino", "2026-10-11", 1, 1)])).toBeCloseTo(14.5 / 7, 6);
    expect(semanasNoPeriodo("tudo", HOJE, [])).toBe(1);
  });

  it("formata inteiros sem casas e frações com vírgula", () => {
    expect(formatarSeries(4)).toBe("4");
    expect(formatarSeries(4.5)).toBe("4,5");
  });
});

describe("calcularFrequenciaPorSessao", () => {
  const reg = (data: string, sessaoTipo: string, fim: boolean): RegistroSessao =>
    ({ data, sessaoTipo, inicioISO: `${data}T10:00:00Z`, fimISO: fim ? `${data}T11:00:00Z` : null, atualizadoEm: `${data}T11:00:00Z` }) as RegistroSessao;

  it("conta só sessões terminadas dentro da janela, por tipo, com a última data", () => {
    const sessoes = {
      "2026-10-20": [reg("2026-10-20", "A", true)],
      "2026-10-22": [reg("2026-10-22", "A", true), reg("2026-10-22", "B", false)],
      "2026-10-01": [reg("2026-10-01", "A", true)], // fora da janela
    };
    const f = calcularFrequenciaPorSessao(7, HOJE, sessoes);
    expect(f.find((x) => x.tipo === "A")).toEqual({ tipo: "A", sessoesConcluidas: 2, ultimaData: "2026-10-22" });
    expect(f.find((x) => x.tipo === "B")).toEqual({ tipo: "B", sessoesConcluidas: 0, ultimaData: null });
    expect(f.map((x) => x.tipo)).toEqual(["A", "B", "C", "D", "E"]); // sem balde PPL vazio
  });

  it("sessões do programa antigo caem no balde PPL, que só aparece se tiver alguma", () => {
    const f = calcularFrequenciaPorSessao("tudo", HOJE, { "2026-05-01": [reg("2026-05-01", "PUSH", true)] });
    expect(f.find((x) => x.tipo === "PPL")).toEqual({ tipo: "PPL", sessoesConcluidas: 1, ultimaData: "2026-05-01" });
  });
});

describe("calcularFrequenciaPorGrupo", () => {
  it("conta dias distintos por grupo (não séries), com a data mais recente", () => {
    const log = [s("supino", "2026-10-20", 50, 8, 1), s("supino", "2026-10-20", 50, 8, 2), s("supino", "2026-10-22", 50, 8), s("remada", "2026-10-19", 40, 10), s("supino", "2026-10-21", null, null)];
    const f = calcularFrequenciaPorGrupo(7, HOJE, log, catalogo);
    expect(f[0]).toEqual({ grupo: "Peito", diasTreinados: 2, ultimaData: "2026-10-22" });
    expect(f[1]).toEqual({ grupo: "Costas", diasTreinados: 1, ultimaData: "2026-10-19" });
    expect(f.find((x) => x.grupo === "Core")).toEqual({ grupo: "Core", diasTreinados: 0, ultimaData: null });
  });
});

describe("historicoExercicio e recordesPessoais", () => {
  const log = [
    s("supino", "2026-10-20", 50, 10, 1), s("supino", "2026-10-20", 60, 5, 2),
    s("supino", "2026-10-10", 40, 8, 1),
    s("supino", "2026-10-15", null, null, 1), // sem carga: fora
    s("remada", "2026-10-20", 99, 9, 1), // outro exercício
  ];

  it("uma entrada por dia, em ordem cronológica, com melhor 1RM, volume e carga máxima", () => {
    const h = historicoExercicio("supino", log);
    expect(h.map((p) => p.data)).toEqual(["2026-10-10", "2026-10-20"]);
    expect(h[1]).toMatchObject({ cargaMaxKg: 60, series: 2, volumeKg: 50 * 10 + 60 * 5 });
    expect(h[1].melhor1RM).toBeCloseTo(Math.max(50 * (1 + 10 / 30), 60 * (1 + 5 / 30)), 6);
    expect(h[1].melhorSerie).toEqual({ cargaKg: 60, reps: 5 }); // 1RM 70 contra 66,7 da de 50×10
  });

  it("recordes ignoram o dia de corte e os seguintes", () => {
    expect(recordesPessoais("supino", undefined, log).cargaMax).toEqual({ kg: 60, data: "2026-10-20" });
    expect(recordesPessoais("supino", "2026-10-20", log).cargaMax).toEqual({ kg: 40, data: "2026-10-10" });
    expect(recordesPessoais("supino", "2026-10-10", log)).toEqual({ cargaMax: null, melhor1RM: null });
  });
});
