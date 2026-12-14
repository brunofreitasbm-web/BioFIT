import { describe, expect, it } from "vitest";
import { resumirTreino } from "./resumoTreino";
import type { SerieRegistrada } from "./tipos";

const s = (exercicioId: string, data: string, serieNumero: number, cargaKg: number | null, reps: number | null): SerieRegistrada => ({
  exercicioId, data, serieNumero, cargaKg, reps, registradoEm: `${data}T10:00:00Z`,
});

describe("resumirTreino", () => {
  const log = [
    s("a", "2026-12-07", 1, 40, 8),
    s("a", "2026-12-14", 1, 42.5, 8),
    s("a", "2026-12-14", 2, 40, 8),
    s("b", "2026-12-14", 1, 20, 12),
    s("c", "2026-12-14", 1, null, null),
  ];
  const r = resumirTreino(log, "2026-12-14", ["a", "b", "c"]);

  it("conta séries feitas e volume", () => {
    expect(r.series).toBe(3);
    expect(r.volumeKg).toBe(42.5 * 8 + 40 * 8 + 20 * 12);
  });
  it("lista recordes por faixa contra o histórico anterior", () => {
    expect(r.recordes).toEqual([
      { exercicioId: "a", faixa: "7–10 reps", cargaKg: 42.5, reps: 8 },
    ]);
  });
  it("não conta recorde na primeira vez do exercício", () => {
    expect(r.recordes.find((x) => x.exercicioId === "b")).toBeUndefined();
  });
});
