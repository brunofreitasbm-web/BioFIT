import { describe, expect, it } from "vitest";
import { ultimosDias } from "./serieGarmin";
import type { DiaGarmin } from "./prontidao";

const dia = (data: string, sonoHoras: number | null, bb: number | null = null): DiaGarmin => ({
  data,
  sonoHoras,
  sonoScore: null,
  bodyBatteryAcordar: bb,
});

describe("ultimosDias", () => {
  it("alinha por data e deixa buraco no dia sem leitura", () => {
    const dias = [dia("2026-11-27", 7), dia("2026-11-29", 6.8)];
    expect(ultimosDias(dias, "2026-11-29", "sonoHoras", 4)).toEqual([null, 7, null, 6.8]);
  });

  it("devolve n posições mesmo sem nenhum dado", () => {
    expect(ultimosDias([], "2026-11-29", "bodyBatteryAcordar")).toEqual(Array(7).fill(null));
  });

  it("ignora dias depois de hoje", () => {
    const dias = [dia("2026-11-30", 9, 90), dia("2026-11-29", 6, 61)];
    expect(ultimosDias(dias, "2026-11-29", "bodyBatteryAcordar", 2)).toEqual([null, 61]);
  });
});
