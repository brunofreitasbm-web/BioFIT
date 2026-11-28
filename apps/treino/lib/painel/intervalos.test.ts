import { describe, expect, it } from "vitest";
import { cruzarIntervalos } from "./intervalos";
import type { DiaRecuperacao } from "./tipos";

describe("cruzarIntervalos", () => {
  const medicoes = [
    { data: "2026-09-01", pesoKg: 92, gorduraPct: 24.5, massaMagraKg: 64.2 },
    { data: "2026-09-15", pesoKg: 91, gorduraPct: 23.5, massaMagraKg: 65.2 },
  ];

  it("calcula variação do corpo e treino por semana", () => {
    const forca = [{ data: "2026-09-03", series: 20 }, { data: "2026-09-10", series: 10 }, { data: "2026-08-30", series: 99 }];
    const [i] = cruzarIntervalos(medicoes, forca, []);
    expect(i.dias).toBe(14);
    expect(i.delta).toEqual({ pesoKg: -1, gorduraPp: -1, massaMagraKg: 1 });
    expect(i.treino).toEqual({ treinosPorSemana: 1, seriesPorSemana: 15 });
    expect(i.garmin).toBeNull();
  });

  it("devolve vazio com uma só medição", () => {
    expect(cruzarIntervalos([medicoes[0]], [], [])).toEqual([]);
  });

  it("pula pares de medições na mesma data e mantém os demais", () => {
    const r = cruzarIntervalos([medicoes[0], { ...medicoes[0], pesoKg: 90 }, medicoes[1]], [], []);
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ de: "2026-09-01", ate: "2026-09-15" });
    expect(r[0].delta.pesoKg).toBe(1); // 91 - 90: parte da segunda medição do dia, não da primeira
  });

  it("conta o treino depois da primeira data até a segunda inclusive, e ignora dias sem série", () => {
    const forca = [
      { data: "2026-09-01", series: 50 }, // dia da primeira medição: fora
      { data: "2026-09-15", series: 14 }, // dia da segunda: dentro
      { data: "2026-09-08", series: 0 }, // sem séries: não é treino
    ];
    expect(cruzarIntervalos(medicoes, forca, [])[0].treino).toEqual({ treinosPorSemana: 0.5, seriesPorSemana: 7 });
  });

  it("resume a recuperação do Garmin só dos dias do intervalo", () => {
    const dia = (data: string, sonoMin: number | null, fcRepouso: number | null, hrvMs: number | null) => ({ data, sonoMin, fcRepouso, hrvMs }) as DiaRecuperacao;
    const dias = [dia("2026-09-01", 600, 40, 99), dia("2026-09-05", 420, 50, 40), dia("2026-09-06", 480, null, 60), dia("2026-09-16", 60, 90, 10)];
    expect(cruzarIntervalos(medicoes, [], dias)[0].garmin).toEqual({ diasComDados: 2, sonoHoras: 7.5, fcRepouso: 50, hrvMs: 50 });
  });
});
