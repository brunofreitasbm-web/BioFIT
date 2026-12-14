import { describe, expect, it } from "vitest";
import { FAIXAS_REPS, recordesPorFaixa } from "./recordes";
import type { SerieRegistrada } from "./tipos";

let n = 0;
const s = (id: string, data: string, cargaKg: number | null, reps: number | null): SerieRegistrada =>
  ({ exercicioId: id, data, serieNumero: ++n, cargaKg, reps, registradoEm: `${data}T10:00:00.000Z` }) as SerieRegistrada;

describe("recordesPorFaixa", () => {
  const log = [
    s("supino", "2026-10-01", 40, 12),
    s("supino", "2026-10-08", 45, 11),
    s("supino", "2026-10-08", 60, 5),
    s("supino", "2026-10-15", 62.5, 5),
    s("supino", "2026-10-15", 80, 1),
    s("supino", "2026-10-15", 30, null), // sem reps: fora
    s("remada", "2026-10-15", 99, 9), // outro exercício
  ];

  it("guarda a maior carga de cada faixa de reps, com data e reps", () => {
    const r = recordesPorFaixa("supino", log);
    expect(r.find((f) => f.faixa.id === "1")?.recorde).toEqual({ cargaKg: 80, reps: 1, data: "2026-10-15" });
    expect(r.find((f) => f.faixa.id === "4-6")?.recorde).toEqual({ cargaKg: 62.5, reps: 5, data: "2026-10-15" });
    expect(r.find((f) => f.faixa.id === "11-15")?.recorde).toEqual({ cargaKg: 45, reps: 11, data: "2026-10-08" });
  });

  it("faixa sem nenhuma série fica sem recorde, na ordem das faixas", () => {
    const r = recordesPorFaixa("supino", log);
    expect(r.map((f) => f.faixa.id)).toEqual(FAIXAS_REPS.map((f) => f.id));
    expect(r.find((f) => f.faixa.id === "2-3")?.recorde).toBeNull();
    expect(r.find((f) => f.faixa.id === "16+")?.recorde).toBeNull();
  });

  it("na carga igual vence quem fez mais reps; na mesma carga e reps, a primeira data", () => {
    const l = [s("x", "2026-10-02", 50, 5), s("x", "2026-10-09", 50, 6), s("x", "2026-10-20", 50, 6)];
    expect(recordesPorFaixa("x", l).find((f) => f.faixa.id === "4-6")?.recorde).toEqual({ cargaKg: 50, reps: 6, data: "2026-10-09" });
  });

  it("antesDe ignora o dia de corte e os seguintes (para detectar recorde novo)", () => {
    const r = recordesPorFaixa("supino", log, "2026-10-15");
    expect(r.find((f) => f.faixa.id === "4-6")?.recorde).toEqual({ cargaKg: 60, reps: 5, data: "2026-10-08" });
    expect(r.find((f) => f.faixa.id === "1")?.recorde).toBeNull();
  });
});
