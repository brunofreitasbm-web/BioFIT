import { describe, expect, it } from "vitest";
import { EXPLICACOES, explicar, type MetricaExplicada } from "./explicacoes";

describe("explicacoes", () => {
  it("toda métrica explica o que é e o que cada nível significa", () => {
    for (const m of Object.keys(EXPLICACOES) as MetricaExplicada[]) {
      for (const n of ["bom", "atencao", "alerta", "sem_dado"] as const) {
        const e = explicar(m, n);
        expect(e.oque.length, m).toBeGreaterThan(30);
        expect(e.leitura.length, `${m}/${n}`).toBeGreaterThan(10);
      }
    }
  });
  it("a VFC sem base explica que isso é normal no começo", () => {
    expect(explicar("vfc", "sem_dado").leitura).toMatch(/normal/);
  });
});
